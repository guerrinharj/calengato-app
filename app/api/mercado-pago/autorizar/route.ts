import { NextRequest, NextResponse } from "next/server";
import { fingerprint, isToken, mercadoPagoConfig, oauthCookie, oauthHeaders, randomToken } from "@/lib/mercado-pago/connection";

export async function GET(request: NextRequest) {
    const config = mercadoPagoConfig();
    const invite = request.nextUrl.searchParams.get("convite") ?? "";
    if (!config || !isToken(invite)) {
        return new NextResponse("Convite indisponível.", { status: 404, headers: oauthHeaders() });
    }

    const hash = fingerprint(invite);
    const { data, error } = await config.db.select("id").eq("id", 1).eq("invite_hash", hash)
        .eq("invite_consumed", false).is("seller_id", null)
        .gt("invite_expires_at", new Date().toISOString()).maybeSingle();

    if (error || !data) {
        return new NextResponse("Convite indisponível. Peça um novo link à organização.", {
            status: 404, headers: oauthHeaders(),
        });
    }

    const state = randomToken();
    const verifier = randomToken();
    const target = new URL("https://auth.mercadopago.com/authorization");
    target.search = new URLSearchParams({
        client_id: config.clientId,
        response_type: "code",
        platform_id: "mp",
        state,
        redirect_uri: config.callback,
        code_challenge: fingerprint(verifier),
        code_challenge_method: "S256",
    }).toString();

    const response = NextResponse.redirect(target, { headers: oauthHeaders() });
    response.cookies.set(oauthCookie, [state, verifier, hash].join("."), {
        path: "/", secure: true, httpOnly: true, sameSite: "lax", maxAge: 600,
    });
    return response;
}
