import "server-only";

import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

export const inviteLifetimeSeconds = 30 * 60;
export const oauthCookie = "__Host-calengato-mp-oauth";
export const callbackPath = "/api/mercado-pago/callback";
export const randomToken = () => randomBytes(32).toString("base64url");
export const fingerprint = (value: string) => createHash("sha256").update(value).digest("base64url");
export const isToken = (value: string) => /^[A-Za-z0-9_-]{43}$/.test(value);

export function mercadoPagoConfig() {
    const { NEXT_PUBLIC_SITE_URL, MERCADO_PAGO_CLIENT_ID, MERCADO_PAGO_CLIENT_SECRET,
        MERCADO_PAGO_TOKEN_ENCRYPTION_KEY, NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;

    if (!NEXT_PUBLIC_SITE_URL || !MERCADO_PAGO_CLIENT_ID || !MERCADO_PAGO_CLIENT_SECRET ||
        !MERCADO_PAGO_TOKEN_ENCRYPTION_KEY || !NEXT_PUBLIC_SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) return null;

    const encryptionKey = Buffer.from(MERCADO_PAGO_TOKEN_ENCRYPTION_KEY, "base64");
    if (encryptionKey.length !== 32) return null;

    let origin: URL;
    try {
        origin = new URL(NEXT_PUBLIC_SITE_URL);
    } catch {
        return null;
    }
    if (origin.protocol !== "https:" || origin.username || origin.password) return null;

    const supabase = createClient(NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
        auth: { persistSession: false, autoRefreshToken: false },
    });
    return {
        origin: origin.origin,
        callback: new URL(callbackPath, origin).href,
        clientId: MERCADO_PAGO_CLIENT_ID,
        clientSecret: MERCADO_PAGO_CLIENT_SECRET,
        encryptionKey,
        supabase,
        db: supabase.from("mercado_pago_connection"),
    };
}

export async function redeemAuthorization(
    config: NonNullable<ReturnType<typeof mercadoPagoConfig>>,
    code: string,
    verifier: string,
) {
    const response = await fetch("https://api.mercadopago.com/oauth/token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            client_id: config.clientId,
            client_secret: config.clientSecret,
            grant_type: "authorization_code",
            redirect_uri: config.callback,
            code,
            code_verifier: verifier,
        }),
        cache: "no-store",
        signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new Error("OAuth recusado");

    const token = await response.json();
    if (!Number.isSafeInteger(token.user_id) || token.user_id <= 0 ||
        !Number.isSafeInteger(token.expires_in) || token.expires_in <= 0 ||
        [token.access_token, token.refresh_token, token.public_key].some(
            (value) => typeof value !== "string" || !value,
        )) throw new Error("Resposta OAuth inválida");

    const iv = randomBytes(12);
    const cipher = createCipheriv("aes-256-gcm", config.encryptionKey, iv);
    cipher.setAAD(Buffer.from(String(token.user_id)));
    const ciphertext = Buffer.concat([cipher.update(JSON.stringify({
        access_token: token.access_token,
        refresh_token: token.refresh_token,
        public_key: token.public_key,
    })), cipher.final()]);

    return {
        seller_id: String(token.user_id),
        credentials_encrypted: [iv, cipher.getAuthTag(), ciphertext].map((part) => part.toString("base64url")).join("."),
        token_expires_at: new Date(Date.now() + token.expires_in * 1000).toISOString(),
    };
}

export function oauthHeaders() {
    return { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" };
}

export async function sellerCredentials(config: NonNullable<ReturnType<typeof mercadoPagoConfig>>) {
    const { data, error } = await config.db.select("seller_id,credentials_encrypted,token_expires_at").eq("id", 1).single();
    if (error || !data?.seller_id || !data.credentials_encrypted || Date.parse(data.token_expires_at) <= Date.now()) return null;
    try {
        const [iv, tag, ciphertext] = data.credentials_encrypted.split(".").map((value: string) => Buffer.from(value, "base64url"));
        const decipher = createDecipheriv("aes-256-gcm", config.encryptionKey, iv);
        decipher.setAAD(Buffer.from(data.seller_id));
        decipher.setAuthTag(tag);
        const credentials = JSON.parse(Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString());
        if (!credentials.access_token?.startsWith("APP_USR-") || !credentials.public_key?.startsWith("APP_USR-")) return null;
        return { sellerId: String(data.seller_id), accessToken: String(credentials.access_token), publicKey: String(credentials.public_key) };
    } catch {
        return null;
    }
}
