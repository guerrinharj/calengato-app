import { createHmac, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { paymentSession, mercadoPagoPayment, reconcilePayment } from "@/lib/mercado-pago/live";

function validSignature(request: NextRequest, id: string, secret: string) {
    const signature = request.headers.get("x-signature") ?? "";
    const requestId = request.headers.get("x-request-id");
    const parts = new URLSearchParams(signature.replaceAll(",", "&").replaceAll(" ", ""));
    const timestamp = parts.get("ts") ?? "";
    const hash = parts.get("v1") ?? "";
    if (!requestId || !/^\d{10,13}$/.test(timestamp) || !/^[a-f0-9]{64}$/i.test(hash)) return false;
    const expected = createHmac("sha256", secret).update(`id:${id};request-id:${requestId};ts:${timestamp};`).digest();
    return timingSafeEqual(expected, Buffer.from(hash, "hex"));
}

export async function POST(request: NextRequest) {
    const secret = process.env.MERCADO_PAGO_WEBHOOK_SECRET;
    const id = request.nextUrl.searchParams.get("data.id") ?? "";
    if (!secret) return new NextResponse(null, { status: 503 });
    if (!/^\d{1,16}$/.test(id) || !validSignature(request, id, secret)) {
        return new NextResponse(null, { status: 401 });
    }

    const notice = await request.json().catch(() => null);
    if (notice?.type !== "payment") return new NextResponse(null, { status: 204 });
    try {
        const session = await paymentSession();
        if (!session) return new NextResponse(null, { status: 503 });
        const payment = await mercadoPagoPayment(session, `/${id}`);
        if (!payment) return new NextResponse(null, { status: 502 });
        if (String(payment.id) !== id) return new NextResponse(null, { status: 502 });
        await reconcilePayment(session, payment);
        return new NextResponse(null, { status: 204 });
    } catch {
        return new NextResponse(null, { status: 502 });
    }
}
