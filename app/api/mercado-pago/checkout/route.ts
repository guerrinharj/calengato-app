import { NextRequest, NextResponse } from "next/server";
import { getAdminUser } from "@/lib/supabase/admin";
import { campaign } from "@/lib/campaign";
import { GET as shippingQuote } from "../../frete/route";
import { liveSession, liveStock, liveTestPriceCents, mercadoPagoPayment, orderUuid, paymentSession, reconcilePayment, type MercadoPagoSession } from "@/lib/mercado-pago/live";

function fail(error: string, status: number) {
    return NextResponse.json({ error }, { status });
}

function clean(value: unknown, max: number) {
    return typeof value === "string" && value.trim().length <= max ? value.trim() : "";
}

async function reserve(request: NextRequest, session: MercadoPagoSession, input: Record<string, unknown>, id: string) {
    const productionTest = input.productionTest === true;
    if (productionTest && !(await getAdminUser())) return fail("Teste exclusivo para administradores.", 403);

    const name = clean(input.name, 120);
    const email = clean(input.email, 254).toLowerCase();
    const phone = clean(input.phone, 30).replace(/\D/g, "");
    const quantity = input.quantity;
    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !/^\d{10,13}$/.test(phone) ||
        typeof quantity !== "number" || !Number.isSafeInteger(quantity) || quantity < 1 || quantity > (productionTest ? 1 : liveStock())) {
        return fail("Confira nome, e-mail, WhatsApp e quantidade.", 400);
    }

    if (input.fulfillment !== undefined && input.fulfillment !== "delivery") {
        return fail("Os pedidos são enviados por entrega.", 400);
    }

    const street = clean(input.address, 150);
    const number = clean(input.number, 30);
    const complement = clean(input.complement, 100);
    const postalCode = clean(input.postalCode, 9).replace("-", "");
    if (!street || !number || !/^\d{8}$/.test(postalCode)) return fail("Confira o endereço de entrega.", 400);

    const url = new URL("/api/frete", request.url);
    url.searchParams.set("cep", postalCode);
    url.searchParams.set("quantidade", String(quantity));
    const quote = await (await shippingQuote(new NextRequest(url))).json();
    if (!Number.isSafeInteger(quote.shippingCents) || quote.shippingCents < 0) {
        return fail("Não foi possível confirmar o frete. Confira o CEP e tente novamente.", 422);
    }

    const freight = quote.shippingCents;
    if (productionTest && freight !== 0) return fail("Use um CEP do município do Rio de Janeiro para o teste de R$ 1,00.", 422);
    const price = productionTest ? liveTestPriceCents : Math.round(campaign.price * 100);
    const address = { postalCode, street, number, complement, city: quote.city, state: quote.state };

    const { data: order, error } = await session.config.supabase.rpc("reserve_calendar_order", {
        order_id: id, buyer: name, email, whatsapp: phone, units: quantity,
        price, freight, pickup: null, address, stock: liveStock(),
    });
    if (error) throw new Error("Falha na reserva");
    if (!order?.id) return fail("Estoque insuficiente para esta compra.", 409);
    if (order.buyer_email !== email || order.quantity !== quantity || order.unit_price_cents !== price ||
        order.payment_status !== "pending" ||
        Date.parse(order.reservation_expires_at) <= Date.now()) {
        return fail("A reserva anterior expirou. Volte e refaça o pedido.", 409);
    }
    return NextResponse.json({ id: order.id, amount: order.total_cents / 100, publicKey: session.seller.publicKey });
}

async function pay(session: MercadoPagoSession, input: Record<string, unknown>, id: string) {
    const { data: order, error } = await session.config.supabase.from("orders")
        .select("total_cents,unit_price_cents,buyer_name,buyer_email,payment_status,reservation_expires_at,mercado_pago_id")
        .eq("id", id).maybeSingle();
    if (error) throw new Error("Falha na consulta de pedido");
    const productionTest = order?.unit_price_cents === liveTestPriceCents;
    if (productionTest && !(await getAdminUser())) return fail("Teste exclusivo para administradores.", 403);
    if (order?.payment_status === "paid") return NextResponse.json({ status: "approved" });
    if (!order?.reservation_expires_at || order.payment_status !== "pending" ||
        Date.parse(order.reservation_expires_at) <= Date.now() + 60_000) {
        return fail("A reserva está indisponível. Volte para iniciar outro pedido.", 409);
    }

    const payer = input.payer as { identification?: { type?: unknown; number?: unknown } } | undefined;
    const identifier = payer?.identification;
    const method = clean(input.payment_method_id, 40);
    const document = clean(identifier?.number, 20).replace(/\D/g, "");
    const pix = method === "pix";
    const pixExpiration = Date.parse(order.reservation_expires_at) - 5 * 60_000;
    if (pix && !order.mercado_pago_id && pixExpiration <= Date.now() + 31 * 60_000) {
        return fail("A reserva está perto de expirar. Volte para iniciar outro pedido.", 409);
    }
    const token = clean(input.token, 256);
    const issuer = String(input.issuer_id ?? "");
    if (!/^[a-z0-9_-]+$/.test(method)) return fail("Selecione um meio de pagamento.", 400);
    if (!["CPF", "CNPJ"].includes(String(identifier?.type)) ||
        document.length !== (identifier?.type === "CPF" ? 11 : 14)) {
        return fail("Informe um CPF de 11 dígitos ou um CNPJ de 14 dígitos para o pagamento.", 400);
    }
    if (!pix && (!token || Number(input.installments) !== 1)) {
        return fail("Confira os dados do cartão e selecione pagamento à vista.", 400);
    }

    const [firstName, ...otherNames] = order.buyer_name.trim().split(/\s+/);
    const payment = order.mercado_pago_id
        ? await mercadoPagoPayment(session, `/${order.mercado_pago_id}`)
        : await mercadoPagoPayment(session, "", {
            method: "POST",
            headers: { "Content-Type": "application/json", "X-Idempotency-Key": id },
            body: JSON.stringify({
                transaction_amount: order.total_cents / 100,
                description: productionTest ? "Calengato 2027 — teste administrativo" : "Calengato 2027",
                payment_method_id: method,
                external_reference: id,
                payer: {
                    email: order.buyer_email,
                    ...(pix && { first_name: firstName, last_name: otherNames.join(" ") || undefined }),
                    identification: { type: identifier?.type, number: document },
                },
                ...(pix ? { date_of_expiration: new Date(pixExpiration).toISOString() }
                    : { token, installments: 1, issuer_id: /^\d{1,16}$/.test(issuer) ? issuer : undefined }),
            }),
        });

    if (!payment || !(await reconcilePayment(session, payment, id))) {
        return fail("Não foi possível confirmar o retorno do Mercado Pago. Tente novamente neste pedido.", 502);
    }

    if (payment.status === "approved") {
        const verified = await session.config.supabase.from("orders").select("payment_status").eq("id", id).single();
        if (verified.error) throw new Error("Falha ao consultar o estado do pagamento");
        return NextResponse.json({ status: verified.data.payment_status === "paid" ? "approved" : "review" });
    }

    const transaction = payment.point_of_interaction?.transaction_data;
    const qr = payment.payment_method_id === "pix" && payment.status === "pending" &&
        typeof transaction?.qr_code === "string" &&
        typeof transaction?.qr_code_base64 === "string" && /^iVBORw0KGgo[A-Za-z0-9+/=]+$/.test(transaction.qr_code_base64);
    if (pix && payment.status === "pending" && !qr) {
        return fail("O Mercado Pago ainda não retornou o QR Code. Tente gerar novamente neste pedido.", 502);
    }
    return NextResponse.json({
        status: payment.status,
        ...(qr && { qrCode: transaction.qr_code, qrImage: transaction.qr_code_base64 }),
    });
}

async function statusFor(session: MercadoPagoSession, id: string) {
    const { data, error } = await session.config.supabase.from("orders")
        .select("payment_status,payment_review,reservation_expires_at").eq("id", id).maybeSingle();
    if (error) throw new Error("Falha na consulta da situação");
    if (!data?.reservation_expires_at) return fail("Pedido indisponível.", 404);
    const status = data.payment_review ? "review"
        : data.payment_status === "paid" ? "approved"
        : data.payment_status === "failed" ? "rejected"
        : data.payment_status === "pending" && Date.parse(data.reservation_expires_at) <= Date.now() ? "expired"
        : data.payment_status;
    return NextResponse.json({ status });
}

export async function POST(request: NextRequest) {
    if (request.headers.get("sec-fetch-site") !== "same-origin") return fail("Origem inválida.", 403);
    const input = await request.json().catch(() => null);
    if (typeof input?.id !== "string" || !orderUuid.test(input.id) ||
        !input.data || typeof input.data !== "object" || Array.isArray(input.data)) return fail("Pedido inválido.", 400);

    try {
        const session = input.action === "status" ? await paymentSession() : await liveSession();
        if (!session) return fail("Pagamento online temporariamente indisponível.", 503);
        if (input.action === "reserve") return await reserve(request, session, input.data, input.id);
        if (input.action === "pay") return await pay(session, input.data, input.id);
        if (input.action === "status") return await statusFor(session, input.id);
        return fail("Operação inválida.", 400);
    } catch {
        return fail("Não foi possível concluir a operação. Tente novamente.", 502);
    }
}
