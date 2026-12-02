import "server-only";

import { mercadoPagoConfig, sellerCredentials } from "./connection";

export const liveTestPriceCents = 100;
export const orderUuid = /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i;

export function liveStock() {
    const stock = Number(process.env.CALENGATO_CONFIRMED_STOCK);
    return Number.isSafeInteger(stock) && stock > 0 && stock <= 100000 ? stock : 0;
}

export function liveActivationIssues() {
    return [
        process.env.MERCADO_PAGO_LIVE_ENABLED !== "true" && "Configure MERCADO_PAGO_LIVE_ENABLED=true.",
        process.env.VERCEL_ENV === "preview" && "Cobranças de produção são desativadas no ambiente Preview.",
        !process.env.MERCADO_PAGO_WEBHOOK_SECRET && "Configure MERCADO_PAGO_WEBHOOK_SECRET.",
        !liveStock() && "Configure CALENGATO_CONFIRMED_STOCK com a tiragem confirmada.",
    ].filter((issue): issue is string => typeof issue === "string");
}

export function liveConfig() {
    return liveActivationIssues().length ? null : mercadoPagoConfig();
}

export type MercadoPagoSession = NonNullable<Awaited<ReturnType<typeof paymentSession>>>;

export async function liveSession() {
    return liveConfig() ? paymentSession() : null;
}

export async function paymentSession() {
    const config = mercadoPagoConfig();
    if (!config) return null;
    const seller = await sellerCredentials(config);
    return seller ? { config, seller } : null;
}

export async function mercadoPagoPayment(session: MercadoPagoSession, path: string, options?: RequestInit) {
    const response = await fetch(`https://api.mercadopago.com/v1/payments${path}`, {
        ...options,
        headers: { Authorization: `Bearer ${session.seller.accessToken}`, ...options?.headers },
        cache: "no-store",
        signal: AbortSignal.timeout(10000),
        redirect: "error",
    });
    if (!response.ok) {
        const rejection = await response.json().catch(() => null);
        const cause = rejection?.cause?.[0]?.code;
        const code = /^[0-9]{2,6}$/.test(String(cause)) ? String(cause) : undefined;
        // Do not log the provider body. It can contain buyer data.
        console.warn("Mercado Pago recusou a requisição", { status: response.status, code });
        return null;
    }
    return response.json();
}

export async function reconcilePayment(session: MercadoPagoSession, payment: Record<string, unknown>, reference?: string) {
    const external = payment.external_reference;
    const amount = payment.transaction_amount;
    const status = payment.status;
    if (payment.live_mode !== true || payment.currency_id !== "BRL" ||
        String(payment.collector_id) !== session.seller.sellerId || !Number.isSafeInteger(payment.id) ||
        typeof external !== "string" || !orderUuid.test(external) || (reference && reference !== external) ||
        typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0 ||
        typeof status !== "string" || !["approved","pending","in_process","authorized","rejected","cancelled","refunded","charged_back","in_mediation"].includes(status)) return false;

    const cents = Math.round(amount * 100);
    if (Math.abs(amount * 100 - cents) > 0.00001) return false;
    const approved = typeof payment.date_approved === "string" && Number.isFinite(Date.parse(payment.date_approved))
        ? payment.date_approved : null;
    const { data, error } = await session.config.supabase.rpc("apply_calendar_payment", {
        order_id: external, payment_id: payment.id, amount: cents, status, approved_at: approved,
    });
    if (error) throw new Error("Falha ao conciliar pagamento");
    return data === true;
}

export async function reconcilePaymentById(session: MercadoPagoSession, paymentId: unknown, reference: string) {
    const id = String(paymentId);
    if (!/^\d{1,16}$/.test(id)) return false;
    const payment = await mercadoPagoPayment(session, `/${id}`);
    return Boolean(payment && String(payment.id) === id && await reconcilePayment(session, payment, reference));
}
