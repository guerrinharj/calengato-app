"use server";

import { getAdminUser } from "@/lib/supabase/admin";
import { orderUuid, paymentSession, reconcilePaymentById } from "@/lib/mercado-pago/live";
import { revalidatePath } from "next/cache";

export async function reconcileOldPayment(_previous: string, form: FormData): Promise<string> {
    const user = await getAdminUser();
    if (!user) return "Entre novamente como administrador.";
    if (user.app_metadata.calengato_orders_admin !== true) {
        return "Esta conta não tem permissão para consultar pedidos.";
    }
    const id = String(form.get("orderId") ?? "").trim();
    if (!orderUuid.test(id)) return "Informe o UUID do pedido.";

    try {
        const session = await paymentSession();
        if (!session) return "A conta recebedora está indisponível.";
        const orders = session.config.supabase.from("orders");
        const { data, error } = await orders.select("mercado_pago_id").eq("id", id).maybeSingle();
        if (error) return "Falha ao consultar o pedido.";
        if (!data?.mercado_pago_id) return "Pedido sem transação vinculada no Mercado Pago.";

        if (!(await reconcilePaymentById(session, data.mercado_pago_id, id))) {
            return "Não foi possível validar a transação vinculada.";
        }
        const result = await orders.select("payment_status,payment_review").eq("id", id).single();
        revalidatePath("/admin");
        if (result.error) return "Transação consultada. Atualize o painel para ver o resultado.";
        if (result.data.payment_review) return "Pagamento encaminhado para revisão.";
        if (result.data.payment_status === "paid") return "Pagamento confirmado.";
        if (result.data.payment_status === "pending") return "Pagamento ainda pendente.";
        return "Consulta concluída. O pedido está sem pagamento confirmado.";
    } catch {
        return "Não foi possível consultar o Mercado Pago agora.";
    }
}
