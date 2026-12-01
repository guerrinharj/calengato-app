"use server";

import { getAdminUser } from "@/lib/supabase/admin";
import { fingerprint, inviteLifetimeSeconds, mercadoPagoConfig, randomToken } from "@/lib/mercado-pago/connection";

export async function createSellerInvite(): Promise<{ link?: string; error?: string }> {
    if (!(await getAdminUser())) return { error: "Acesso restrito à administração." };
    const config = mercadoPagoConfig();
    if (!config) return { error: "Configure a integração no servidor." };

    const invite = randomToken();
    const { data, error } = await config.db.update({
        invite_hash: fingerprint(invite),
        invite_expires_at: new Date(Date.now() + inviteLifetimeSeconds * 1000).toISOString(),
        invite_consumed: false,
    }).eq("id", 1).is("seller_id", null).select("id").maybeSingle();

    if (error || !data) return { error: "Não foi possível gerar o convite. Confira o estado da conexão." };
    const url = new URL("/api/mercado-pago/autorizar", config.origin);
    url.searchParams.set("convite", invite);
    return { link: url.href };
}
