import "server-only";

import { unstable_cache } from "next/cache";
import { campaign } from "@/lib/campaign";
import { getPackage } from "./correios";

const formUrl = "https://www2.correios.com.br/sistemas/precosprazos/default.cfm";
const resultUrl = "https://www2.correios.com.br/sistemas/precosPrazos/prazos.cfm";
const decoder = new TextDecoder("windows-1252");

async function readPage(response: Response) {
    if (!response.ok) throw new Error("Simulador dos Correios indisponível");
    return decoder.decode(await response.arrayBuffer());
}

function field(tag: string, name: string) {
    const match = tag.match(new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, "i"));
    return match?.[1] ?? match?.[2] ?? match?.[3];
}

const quotePac = unstable_cache(
    async (postalCode: string, weight: string, length: number, width: number, height: number, date: string) => {
        const formPage = await readPage(await fetch(formUrl, {
            signal: AbortSignal.timeout(4000),
            next: { revalidate: 3600 },
        }));
        const formStart = [...formPage.matchAll(/<form\b[^>]*>/gi)]
            .find(([tag]) => field(tag, "name") === "formulario");
        if (!formStart) throw new Error("Formulário de frete indisponível");

        const form = formPage.slice(formStart.index + formStart[0].length)
            .split(/<\/?form\b/i, 1)[0];
        const body = new URLSearchParams();
        for (const [input] of form.matchAll(/<input\b[^>]*>/gi)) {
            const name = field(input, "name");
            if (name && field(input, "type")?.toLowerCase() === "hidden") {
                body.append(name, field(input, "value") ?? "");
            }
        }
        if (!body.has("proCod_in_1")) throw new Error("Formulário de frete incompleto");

        for (const [name, value] of Object.entries({
            data: date,
            dataAtual: date,
            cepOrigem: campaign.shippingOriginPostalCode,
            cepDestino: postalCode.replace(/^(\d{5})(\d{3})$/, "$1-$2"),
            servico: "04510",
            Formato: "1",
            embalagem1: "outraEmbalagem1",
            embalagem2: "",
            Comprimento: String(length),
            Largura: String(width),
            Altura: String(height),
            peso: weight,
            Calcular: "Calcular",
        })) body.set(name, value);

        const result = await readPage(await fetch(resultUrl, {
            method: "POST",
            body,
            headers: { Referer: formUrl },
            signal: AbortSignal.timeout(6000),
            redirect: "error",
        }));
        const price = result.match(/<th\b[^>]*>\s*Pre(?:ç|&ccedil;)o do servi(?:ç|&ccedil;)o:\s*<\/th>\s*<td\b[^>]*>\s*R\$\s*([\d.]+,\d{2})\s*<\/td>/i)?.[1];
        const cents = price ? Number(price.replace(/[.,]/g, "")) : 0;
        if (!Number.isSafeInteger(cents) || cents <= 0) throw new Error("O simulador não retornou uma tarifa PAC");
        return cents;
    },
    ["public-correios-pac"],
    { revalidate: 3600 },
);

export async function getPublicCorreiosPrice(postalCode: string, quantity: number): Promise<number | null> {
    const parcel = getPackage(quantity);
    if (!parcel || parcel.weightGrams > 30000) return null;
    // O formulário público usa faixas de peso: 300 g e depois quilos inteiros.
    const weight = parcel.weightGrams <= 300 ? "0.3" : String(Math.ceil(parcel.weightGrams / 1000));
    const date = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo" }).format(new Date());
    return quotePac(postalCode, weight, parcel.lengthCm, parcel.widthCm, parcel.heightCm, date);
}
