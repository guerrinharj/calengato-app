"use server";

import { createClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { getAdminUser } from "@/lib/supabase/admin";
import { orderUuid } from "@/lib/mercado-pago/live";

export async function updateOrderDelivery(_previous: string, form: FormData): Promise<string> {
    const user = await getAdminUser();
    if (!user || user.app_metadata.calengato_orders_admin !== true) {
        return "Entre com uma conta autorizada a gerenciar pedidos.";
    }

    const id = form.get("orderId");
    const intent = form.get("delivery");
    if (typeof id !== "string" || !orderUuid.test(id) || (intent !== "mark" && intent !== "undo")) {
        return "Pedido ou ação inválida.";
    }

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) return "A atualização de entregas está indisponível.";

    try {
        const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
        const { data, error } = await supabase.rpc("set_calendar_order_delivery", {
            order_id: id, administrator_id: user.id, delivered: intent === "mark",
        });
        if (error) return "Não foi possível atualizar a entrega. Tente novamente.";
        revalidatePath("/admin");
        return data ? "" : "O pedido já foi atualizado ou não está elegível para essa ação.";
    } catch {
        return "Não foi possível atualizar a entrega. Tente novamente.";
    }
}
