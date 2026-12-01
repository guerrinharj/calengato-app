"use client";

import Script from "next/script";
import { useEffect, useState } from "react";
import { money } from "@/lib/campaign";

type PaymentResult = { status: string; qrCode?: string; qrImage?: string };
type BrickController = { unmount: () => void };
type BrickOptions = {
    initialization: { amount: number };
    customization: { paymentMethods: { creditCard?: "all"; bankTransfer?: ["pix"]; maxInstallments: 1 } };
    callbacks: {
        onReady: () => void;
        onError: () => void;
        onSubmit: (data: { formData: unknown }) => Promise<void>;
    };
};

declare global {
    interface Window {
        MercadoPago?: new (key: string, options: { locale: "pt-BR" }) => {
            bricks: () => {
                create: (type: "payment", id: string, options: BrickOptions) => Promise<BrickController>;
            };
        };
    }
}

const brickId = "calengato-test-payment";

export default function TestPayment({
    publicKey, amount, orderId, preferredMethod, onBack,
}: {
    publicKey: string;
    amount: number;
    orderId?: string;
    preferredMethod?: "pix" | "card";
    onBack?: () => void;
}) {
    const [sdkReady, setSdkReady] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [result, setResult] = useState<PaymentResult | null>(null);
    const [run, setRun] = useState(0);

    useEffect(() => {
        if (!sdkReady || !window.MercadoPago) return;
        let active = true;
        let controller: BrickController | undefined;
        let attempt = "";
        let previousData = "";
        const sdk = new window.MercadoPago(publicKey, { locale: "pt-BR" });

        void sdk.bricks().create("payment", brickId, {
            initialization: { amount },
            customization: { paymentMethods: {
                ...(preferredMethod !== "pix" && { creditCard: "all" }),
                ...(preferredMethod !== "card" && { bankTransfer: ["pix"] }),
                maxInstallments: 1,
            } },
            callbacks: {
                onReady: () => { if (active) setLoading(false); },
                onError: () => { if (active) setError("Não foi possível carregar o formulário do Mercado Pago."); },
                async onSubmit({ formData }) {
                    if (!active) return;
                    const data = JSON.stringify(formData);
                    if (data !== previousData) attempt = crypto.randomUUID();
                    previousData = data;
                    setError("");
                    try {
                        const response = await fetch(orderId ? "/api/mercado-pago/checkout" : "/api/mercado-pago/test-payment", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify(orderId ? { action: "pay", id: orderId, data: formData } : { attempt, formData }),
                        });
                        const payload = await response.json();
                        if (!response.ok) throw new Error(payload.error);
                        if (active) setResult(payload);
                    } catch (cause) {
                        if (active) setError(cause instanceof Error ? cause.message : "O pagamento falhou.");
                        throw new Error("Falha no pagamento");
                    }
                },
            },
        }).then((brick) => {
            if (active) controller = brick;
            else brick.unmount();
        }).catch(() => {
            if (active) {
                setLoading(false);
                setError("Não foi possível abrir o formulário.");
            }
        });

        return () => {
            active = false;
            controller?.unmount();
        };
    }, [amount, publicKey, sdkReady, run, orderId, preferredMethod]);

    const waiting = result && ["pending", "in_process", "authorized", "in_mediation"].includes(result.status);

    useEffect(() => {
        if (!orderId || !waiting) return;
        const controller = new AbortController();
        let timeout: number;
        async function poll() {
            try {
                const response = await fetch("/api/mercado-pago/checkout", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ action: "status", id: orderId, data: {} }),
                    signal: controller.signal,
                });
                if (response.ok) {
                    const { status } = await response.json();
                    if (!controller.signal.aborted && status !== "pending") {
                        setResult({ status });
                        return;
                    }
                }
            } catch {
                if (controller.signal.aborted) return;
            }
            if (!controller.signal.aborted) timeout = window.setTimeout(poll, 5000);
        }
        timeout = window.setTimeout(poll, 5000);
        return () => { controller.abort(); window.clearTimeout(timeout); };
    }, [orderId, waiting]);

    return (
        <div className="form purchase-form">
            <Script src="https://sdk.mercadopago.com/js/v2"
                onReady={() => setSdkReady(true)}
                onError={() => { setLoading(false); setError("SDK do Mercado Pago indisponível."); }} />
            <div className="total"><span>{orderId ? "Total do pedido" : "1 calendário · teste"}</span><strong>{money(amount)}</strong></div>
            {!orderId && <p className="note">Ambiente de teste. Use os dados de teste do Mercado Pago.</p>}
            {onBack && !result && <button className="outline" type="button" onClick={onBack}>Voltar ao formulário</button>}
            {loading && !error && <p role="status">Carregando pagamento…</p>}
            {error && <p role="alert">{error}</p>}
            <div id={brickId} hidden={!!result} />
            {result && (
                <div className="payment-details">
                    <p role="status">
                        {result.status === "approved" ? "Pagamento aprovado." :
                            result.status === "rejected" || result.status === "cancelled" ? "Pagamento recusado ou cancelado." :
                            result.status === "review" ? "Pagamento em análise pela organização." :
                            result.status === "expired" ? "Prazo de pagamento encerrado." :
                            result.status === "refunded" || result.status === "charged_back" ? "Pagamento estornado." : "Pagamento pendente."}
                    </p>
                    {result.qrImage && result.qrCode && (
                        <>
                            <img src={`data:image/png;base64,${result.qrImage}`} alt={orderId ? "QR Code Pix" : "QR Code Pix de teste"} width={180} height={180} />
                            <label htmlFor="test-pix-code">{orderId ? "Pix copia e cola" : "Pix de teste copia e cola"}</label>
                            <input id="test-pix-code" value={result.qrCode} readOnly onFocus={(event) => event.target.select()} />
                        </>
                    )}
                    {orderId && onBack && ["rejected", "cancelled", "expired"].includes(result.status) && (
                        <button className="outline" type="button" onClick={onBack}>Fazer novo pedido</button>
                    )}
                    {!orderId && <button className="outline" type="button" onClick={() => {
                        setResult(null);
                        setError("");
                        setLoading(true);
                        setRun((value) => value + 1);
                    }}>Novo teste</button>}
                </div>
            )}
        </div>
    );
}
