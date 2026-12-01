import "server-only";

import { campaign } from "@/lib/campaign";

const api = "https://api.correios.com.br";
const singleCalendarPackage = { weightGrams: 300, lengthCm: 15, widthCm: 11, heightCm: 8 };

export function getPackage(quantity: number) {
    const packages = JSON.parse(process.env.CORREIOS_PACKAGES_JSON || "{}");
    const parcel = packages?.[String(quantity)] ?? (quantity === 1 ? singleCalendarPackage : null);
    if (!parcel || ![parcel.weightGrams, parcel.lengthCm, parcel.widthCm, parcel.heightCm]
        .every((value) => Number.isSafeInteger(value) && value > 0)) return null;
    return parcel;
}

export async function getCorreiosPrice(postalCode: string, quantity: number): Promise<number | null> {
    const { CORREIOS_USER, CORREIOS_API_CODE, CORREIOS_POSTING_CARD, CORREIOS_SERVICE_CODE } = process.env;
    if (!CORREIOS_USER || !CORREIOS_API_CODE || !CORREIOS_POSTING_CARD ||
        !CORREIOS_SERVICE_CODE || !/^\d{5}$/.test(CORREIOS_SERVICE_CODE)) return null;

    const parcel = getPackage(quantity);
    if (!parcel) return null;

    const auth = Buffer.from(`${CORREIOS_USER}:${CORREIOS_API_CODE}`).toString("base64");
    const tokenResponse = await fetch(`${api}/token/v1/autentica/cartaopostagem`, {
        method: "POST",
        headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ numero: CORREIOS_POSTING_CARD }),
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(5000),
    });
    if (!tokenResponse.ok) throw new Error("Falha na autenticação dos Correios");
    const { token } = await tokenResponse.json();
    if (typeof token !== "string" || !token) throw new Error("Token dos Correios inválido");

    const url = new URL(`${api}/preco/v1/nacional/${CORREIOS_SERVICE_CODE}`);
    url.search = new URLSearchParams({
        cepOrigem: campaign.shippingOriginPostalCode.replace("-", ""),
        cepDestino: postalCode,
        psObjeto: String(parcel.weightGrams),
        tpObjeto: "2",
        comprimento: String(parcel.lengthCm),
        largura: String(parcel.widthCm),
        altura: String(parcel.heightCm),
    }).toString();

    const quoteResponse = await fetch(url, {
        headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(5000),
    });
    if (!quoteResponse.ok) throw new Error("Cotação dos Correios indisponível");
    const price = await quoteResponse.json();
    if (price?.txErro || typeof price?.pcFinal !== "string" ||
        !/^\d+(?:\.\d{3})*,\d{2}$/.test(price.pcFinal)) {
        throw new Error("Preço dos Correios inválido");
    }

    const cents = Number(price.pcFinal.replace(/[.,]/g, ""));
    if (!Number.isSafeInteger(cents) || cents <= 0) throw new Error("Preço dos Correios inválido");
    return cents;
}
