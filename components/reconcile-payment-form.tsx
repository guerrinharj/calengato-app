"use client";

import { useActionState } from "react";
import { reconcileOldPayment } from "@/app/admin/reconcile-payment";

export default function ReconcilePaymentForm() {
    const [message, action, pending] = useActionState(reconcileOldPayment, "");

    return (
        <form action={action}>
            <label htmlFor="reconcile-order-id">ID do pedido antigo</label>
            <input id="reconcile-order-id" name="orderId" required maxLength={36} />
            <button className="backoffice-button" type="submit" disabled={pending}>
                {pending ? "Consultando…" : "Consultar pagamento no Mercado Pago"}
            </button>
            {message && <p role="status">{message}</p>}
        </form>
    );
}
