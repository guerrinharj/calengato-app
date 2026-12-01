import { NextRequest, NextResponse } from "next/server";

import { liveStock } from "@/lib/mercado-pago/live";
import { campaign } from "@/lib/campaign";
import { getCorreiosPrice } from "@/lib/shipping/correios";
import { getPublicCorreiosPrice } from "@/lib/shipping/public-correios";
import { getTablePrice } from "@/lib/shipping/rates";

const rioDeJaneiroMunicipality = "3304557";

export async function GET(request: NextRequest) {
    const postalCode = request.nextUrl.searchParams.get("cep") ?? "";
    if (!/^\d{8}$/.test(postalCode)) {
        return NextResponse.json({ error: "Digite os oito dígitos do CEP." }, { status: 400 });
    }

    const quantity = Number(request.nextUrl.searchParams.get("quantidade") ?? "1");
    if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > (liveStock() || campaign.stock)) {
        return NextResponse.json({ error: "Quantidade inválida." }, { status: 400 });
    }

    try {
        const response = await fetch(`https://viacep.com.br/ws/${postalCode}/json/`, {
            signal: AbortSignal.timeout(5000),
            next: { revalidate: 86400 },
            redirect: "error",
        });
        if (!response.ok) throw new Error("Consulta de CEP indisponível");

        const address = await response.json();
        if (address?.erro === true || address?.erro === "true") {
            return NextResponse.json({ error: "CEP não encontrado. Confira os dígitos." }, { status: 404 });
        }
        if (typeof address?.ibge !== "string" || !/^\d{7}$/.test(address.ibge) ||
            typeof address.localidade !== "string" || !address.localidade ||
            typeof address.uf !== "string" || !/^[A-Z]{2}$/.test(address.uf)) {
            throw new Error("Resposta de CEP incompleta");
        }

        const destination = { city: address.localidade, state: address.uf };
        if (address.ibge === rioDeJaneiroMunicipality && address.uf === "RJ") {
            return NextResponse.json({ ...destination, shippingCents: 0 });
        }

        try {
            const shippingCents = getTablePrice(postalCode, quantity) ??
                await getCorreiosPrice(postalCode, quantity) ??
                await getPublicCorreiosPrice(postalCode, quantity);
            return NextResponse.json({ ...destination, shippingCents });
        } catch {
            return NextResponse.json({
                ...destination,
                shippingCents: null,
                error: "Não foi possível cotar o frete. Tente novamente.",
            }, { status: 503 });
        }
    } catch {
        return NextResponse.json({ error: "Não foi possível consultar o CEP. Tente novamente." }, { status: 503 });
    }
}
