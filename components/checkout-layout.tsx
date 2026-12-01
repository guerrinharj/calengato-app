import type { ReactNode } from "react";
import PurchaseForm, { type LiveCheckout } from "./purchase-form";
import TestPayment from "./test-payment";

export default function CheckoutLayout({
    children,
    entryRef,
    onBack,
    testPayment,
    liveCheckout,
}: {
    children: ReactNode;
    entryRef: (element: HTMLHeadingElement | null) => void;
    onBack: () => void;
    liveCheckout?: LiveCheckout;
    testPayment?: { publicKey: string; amount: number };
}) {
    return (
        <div className="checkout">
            <section className="checkout-form" aria-labelledby="checkout-title">
                <div className="checkout-heading">
                    <h1 id="checkout-title" ref={entryRef} tabIndex={-1}>Compra</h1>
                    <button type="button" onClick={onBack}>Voltar</button>
                </div>
                {testPayment ? <TestPayment {...testPayment} /> : <PurchaseForm live={liveCheckout} />}
            </section>
            <section className="checkout-preview" aria-label="Prévia do calendário">
                {children}
            </section>
        </div>
    );
}
