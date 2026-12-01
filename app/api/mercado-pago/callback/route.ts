import { NextRequest, NextResponse } from "next/server";
import { isToken, mercadoPagoConfig, oauthCookie, oauthHeaders, redeemAuthorization } from "@/lib/mercado-pago/connection";

function result(message: string, status: number) {
    const response = new NextResponse(message, { status, headers: oauthHeaders() });
    response.cookies.set(oauthCookie, "", { path: "/", secure: true, httpOnly: true, sameSite: "lax", maxAge: 0 });
    return response;
}

export async function GET(request: NextRequest) {
    const config = mercadoPagoConfig();
    const code = request.nextUrl.searchParams.get("code");
    const state = request.nextUrl.searchParams.get("state");
    const [expectedState = "", verifier = "", inviteHash = ""] =
        (request.cookies.get(oauthCookie)?.value ?? "").split(".");

    if (!config || !code || code.length > 2048 || !isToken(expectedState) ||
        state !== expectedState || !isToken(verifier) || !isToken(inviteHash)) {
        return result("Autorização incompleta. Abra o convite novamente ou peça um novo à organização.", 400);
    }

    try {
        const { data, error } = await config.db.update({ invite_consumed: true })
            .eq("id", 1).eq("invite_hash", inviteHash).eq("invite_consumed", false)
            .is("seller_id", null).gt("invite_expires_at", new Date().toISOString()).select("id").maybeSingle();
        if (error || !data) return result("Convite indisponível. Peça um novo link à organização.", 409);

        const credentials = await redeemAuthorization(config, code, verifier);
        const saved = await config.db.update({
            ...credentials, invite_hash: null, invite_expires_at: null,
        }).eq("id", 1).eq("invite_hash", inviteHash).eq("invite_consumed", true)
            .is("seller_id", null).select("id").maybeSingle();

        if (saved.error || !saved.data) {
            return result("Não foi possível concluir a conexão. Peça um novo link à organização.", 409);
        }
        return result("Conta autorizada. Você já pode fechar esta aba.", 200);
    } catch {
        return result("Não foi possível concluir a conexão. Peça um novo link à organização.", 502);
    }
}
