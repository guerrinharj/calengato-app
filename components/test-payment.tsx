"use client";

import Script from "next/script";
import { useEffect, useState } from "react";
import { money } from "@/lib/campaign";

type PaymentResult = { status: string; qrCode?: string; qrImage?: string };
type BrickController = { unmount: () => void };
type BrickOptions = {
    initialization: { amount: number };
    customization: { paymentMethods: { creditCard: "all"; bankTransfer: ["pix"]; maxInstallments: 1 } };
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

export default function TestPayment({ publicKey, amount }: { publicKey: string; amount: number }) {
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
            customization: { paymentMethods: { creditCard: "all", bankTransfer: ["pix"], maxInstallments: 1 } },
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
                        const response = await fetch("/api/mercado-pago/test-payment", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ attempt, formData }),
                        });
                        const payload = await response.json();
                        if (!response.ok) throw new Error(payload.error);
                        if (active) setResult(payload);
                    } catch (cause) {
                        if (active) setError(cause instanceof Error ? cause.message : "O teste falhou.");
                        throw new Error("Falha no pagamento de teste");
                    }
                },
            },
        }).then((brick) => {
            if (active) controller = brick;
            else brick.unmount();
        }).catch(() => {
            if (active) {
                setLoading(false);
                setError("Não foi possível abrir o formulário de teste.");
            }
        });

        return () => {
            active = false;
            controller?.unmount();
        };
    }, [amount, publicKey, sdkReady, run]);

    return (
        <div className="form purchase-form">
            <Script src="https://sdk.mercadopago.com/js/v2"
                onReady={() => setSdkReady(true)}
                onError={() => { setLoading(false); setError("SDK do Mercado Pago indisponível."); }} />
            <div className="total"><span>1 calendário · teste</span><strong>{money(amount)}</strong></div>
            <p className="note">Ambiente de teste. Use os dados de teste do Mercado Pago.</p>
            {loading && !error && <p role="status">Carregando pagamento de teste…</p>}
            {error && <p role="alert">{error}</p>}
            <div id={brickId} hidden={!!result} />
            {result && (
                <div className="payment-details">
                    <p role="status">
                        {result.status === "approved" ? "Pagamento de teste aprovado." :
                            result.status === "rejected" ? "Pagamento de teste recusado." : "Pagamento de teste pendente."}
                    </p>
                    {result.qrImage && result.qrCode && (
                        <>
                            <img src={`data:image/png;base64,${result.qrImage}`} alt="QR Code Pix de teste" width={180} height={180} />
                            <label htmlFor="test-pix-code">Pix de teste copia e cola</label>
                            <input id="test-pix-code" value={result.qrCode} readOnly onFocus={(event) => event.target.select()} />
                        </>
                    )}
                    <button className="outline" type="button" onClick={() => {
                        setResult(null);
                        setError("");
                        setLoading(true);
                        setRun((value) => value + 1);
                    }}>Novo teste</button>
                </div>
            )}
        </div>
    );
}
