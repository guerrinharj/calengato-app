"use client";

import { useActionState } from "react";
import { updateOrderDelivery } from "@/app/admin/order-delivery";

export default function OrderDeliveryForm({ orderId, delivered }: { orderId: string; delivered: boolean }) {
    const [message, action, pending] = useActionState(updateOrderDelivery, "");

    return (
        <form className="backoffice-order-action" action={action}>
            <input type="hidden" name="orderId" value={orderId} />
            <input type="hidden" name="delivery" value={delivered ? "undo" : "mark"} />
            <button type="submit" className="backoffice-button" disabled={pending}>
                {pending ? "Salvando…" : delivered ? "Marcar como não entregue" : "Marcar como entregue"}
            </button>
            {message && <p role="status">{message}</p>}
        </form>
    );
}
