"use client";

import { useActionState } from "react";
import { createSellerInvite } from "@/app/admin/mercado-pago-actions";

export default function MercadoPagoConnection() {
    const [state, action, pending] = useActionState(createSellerInvite, {});

    return (
        <form className="form" action={action}>
            <button className="backoffice-button" type="submit" disabled={pending}>
                {pending ? "Gerando convite…" : "Gerar link de autorização"}
            </button>
            <div role="status">
                {state.error && <p>{state.error}</p>}
                {state.link && (
                    <>
                        <label htmlFor="mp-invite">Envie este link à titular. Expira em 30 minutos.</label>
                        <input id="mp-invite" value={state.link} readOnly onFocus={(event) => event.target.select()} />
                    </>
                )}
            </div>
        </form>
    );
}
