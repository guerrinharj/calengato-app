import "server-only";

type Rate = { fromCep: string; toCep: string; pricesCents: Record<string, number> };

// Cotações PAC de 01/12/2026 para um pacote de 15 × 11 × 8 cm e 300 g.
const singleCalendarRates: ReadonlyMap<string, number> = new Map([
    ["24020007", 2330], // Niterói
    ["01001000", 2750], // São Paulo
    ["30130010", 2750], // Belo Horizonte
    ["70040010", 2750], // Brasília
    ["50030230", 4100], // Recife
]);

function isRate(value: unknown): value is Rate {
    if (!value || typeof value !== "object" || !("fromCep" in value) ||
        !("toCep" in value) || !("pricesCents" in value)) return false;
    const { fromCep, toCep, pricesCents } = value;
    return typeof fromCep === "string" && /^\d{8}$/.test(fromCep) &&
        typeof toCep === "string" && /^\d{8}$/.test(toCep) && fromCep <= toCep &&
        !!pricesCents && typeof pricesCents === "object" && !Array.isArray(pricesCents) &&
        Object.entries(pricesCents).every(([quantity, cents]) =>
            /^[1-9]\d*$/.test(quantity) && typeof cents === "number" && Number.isSafeInteger(cents) && cents > 0);
}

export function getTablePrice(postalCode: string, quantity: number): number | null {
    const rates: unknown = JSON.parse(process.env.SHIPPING_RATES_JSON || "[]");
    if (!Array.isArray(rates) || !rates.every(isRate)) throw new Error("Tabela de frete inválida");
    const matches = rates.filter((rate) =>
        postalCode >= rate.fromCep && postalCode <= rate.toCep &&
        Object.hasOwn(rate.pricesCents, String(quantity)));
    if (matches.length > 1) throw new Error("Faixas de frete sobrepostas");
    return matches[0]?.pricesCents[String(quantity)] ??
        (quantity === 1 ? singleCalendarRates.get(postalCode) ?? null : null);
}
