import { NextRequest, NextResponse } from "next/server";
import { sandboxConfig, sandboxPrice } from "@/lib/mercado-pago/sandbox";

const uuid = /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i;

function failure(error: string, status: number) {
    return NextResponse.json({ error }, { status });
}

function text(value: unknown, maxLength: number) {
    return typeof value === "string" && value.length > 0 && value.length <= maxLength;
}

export async function POST(request: NextRequest) {
    const config = sandboxConfig();
    if (!config) return failure("Pagamentos de teste indisponíveis.", 404);

    if (request.headers.get("sec-fetch-site") !== "same-origin") {
        return failure("Origem inválida.", 403);
    }

    const submission = await request.json().catch(() => null);
    const input = submission?.formData;
    const method = input?.payment_method_id;
    const email = input?.payer?.email;
    const identification = input?.payer?.identification;
    const isPix = method === "pix";
    const documentLength = identification?.type === "CPF" ? 11 : 14;
    const issuer = typeof input?.issuer_id === "number" ? String(input.issuer_id) : input?.issuer_id;
    const issuerId = typeof issuer === "string" && /^\d{1,16}$/.test(issuer) ? issuer : undefined;

    if (!uuid.test(submission?.attempt ?? "") || typeof method !== "string" ||
        !/^[a-z0-9_-]{1,40}$/.test(method) || typeof email !== "string" ||
        email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
        !["CPF", "CNPJ"].includes(identification?.type) ||
        typeof identification?.number !== "string" || !/^\d+$/.test(identification.number) || identification.number.length !== documentLength ||
        (!isPix && (!text(input?.token, 256) || input.installments !== 1))) {
        return failure("Confira os dados do pagamento de teste.", 400);
    }

    const cardPayment = isPix ? {} : { token: input.token, installments: 1, issuer_id: issuerId };

    try {
        const response = await fetch("https://api.mercadopago.com/v1/payments", {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${config.accessToken}`,
                "Content-Type": "application/json",
                "X-Idempotency-Key": submission.attempt,
            },
            body: JSON.stringify({
                transaction_amount: sandboxPrice,
                description: "Calengato 2027 — teste",
                payment_method_id: method,
                payer: { email, identification: { type: identification.type, number: identification.number } },
                ...cardPayment,
            }),
            cache: "no-store",
            redirect: "error",
            signal: AbortSignal.timeout(10000),
        });

        const payment = await response.json();
        if (!response.ok || payment?.live_mode !== false || !Number.isSafeInteger(payment?.id)) {
            return failure("O Mercado Pago não concluiu o teste. Confira as credenciais e os dados de teste.", 502);
        }

        if (isPix) {
            const pix = payment.point_of_interaction?.transaction_data;
            if (typeof pix?.qr_code_base64 !== "string" ||
                !/^iVBORw0KGgo[A-Za-z0-9+/=]+$/.test(pix.qr_code_base64) ||
                typeof pix?.qr_code !== "string") {
                return failure("O Mercado Pago não retornou o QR Code Pix neste teste.", 502);
            }
            return NextResponse.json({ status: payment.status, qrCode: pix.qr_code, qrImage: pix.qr_code_base64 });
        }

        return NextResponse.json({ status: payment.status });
    } catch {
        return failure("Não foi possível consultar o Mercado Pago. Tente novamente.", 502);
    }
}
