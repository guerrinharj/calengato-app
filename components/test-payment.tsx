"use client";

import Script from "next/script";
import { useEffect, useState, type FormEvent } from "react";
import { money } from "@/lib/campaign";

type PaymentResult = { status: string; qrCode?: string; qrImage?: string; expiresAt?: string };
const pixDeadline = new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "America/Sao_Paulo",
});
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
    const directPix = !!orderId && preferredMethod === "pix";
    const [pixSubmitting, setPixSubmitting] = useState(false);
    const [sdkReady, setSdkReady] = useState(false);
    const [loading, setLoading] = useState(!directPix);
    const [error, setError] = useState("");
    const [result, setResult] = useState<PaymentResult | null>(null);
    const [run, setRun] = useState(0);

    useEffect(() => {
        if (directPix || !sdkReady || !window.MercadoPago) return;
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
                onError: () => { if (active) setError((message) => message || "O Mercado Pago encontrou um problema no formulário."); },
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
                        if (!response.ok) throw new Error(payload.error || "Não foi possível enviar o pagamento.");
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
    }, [amount, publicKey, sdkReady, run, orderId, preferredMethod, directPix]);

    async function submitPix(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!orderId || pixSubmitting) return;
        const document = String(new FormData(event.currentTarget).get("document") ?? "").replace(/\D/g, "");
        if (document.length !== 11 && document.length !== 14) {
            setError("Informe um CPF de 11 dígitos ou um CNPJ de 14 dígitos.");
            return;
        }
        setError("");
        setPixSubmitting(true);
        try {
            const response = await fetch("/api/mercado-pago/checkout", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    action: "pay", id: orderId, data: {
                        payment_method_id: "pix",
                        payer: { identification: { type: document.length === 11 ? "CPF" : "CNPJ", number: document } },
                    },
                }),
            });
            const payload = await response.json();
            if (!response.ok) throw new Error(payload.error || "Não foi possível gerar o Pix.");
            setResult(payload);
        } catch (cause) {
            setError(cause instanceof Error ? cause.message : "Não foi possível gerar o Pix.");
        } finally {
            setPixSubmitting(false);
        }
    }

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
            if (!controller.signal.aborted) timeout = window.setTimeout(poll, 15000);
        }
        timeout = window.setTimeout(poll, 15000);
        return () => { controller.abort(); window.clearTimeout(timeout); };
    }, [orderId, waiting]);

    return (
        <div className="form purchase-form">
            {!directPix && <Script src="https://sdk.mercadopago.com/js/v2"
                onReady={() => setSdkReady(true)}
                onError={() => { setLoading(false); setError("SDK do Mercado Pago indisponível."); }} />}
            <div className="total"><span>{orderId ? "Total da compra" : "1 calendário · teste"}</span><strong>{money(amount)}</strong></div>
            {!orderId && <p className="note">Ambiente de teste. Use os dados de teste do Mercado Pago.</p>}
            {onBack && !result && <button className="outline" type="button" onClick={onBack}>Voltar ao formulário</button>}
            {loading && !error && <p role="status">Carregando pagamento…</p>}
            {error && <p role="alert">{error}</p>}
            {!directPix && <div id={brickId} hidden={!!result} />}
            {directPix && !result && (
                <form className="form" onSubmit={submitPix}>
                    <div>
                        <label htmlFor="pix-document">CPF ou CNPJ do pagador</label>
                        <input id="pix-document" name="document" inputMode="numeric" maxLength={18} required />
                    </div>
                    <button className="purchase-submit" type="submit" disabled={pixSubmitting}>
                        {pixSubmitting ? "Gerando Pix…" : "Gerar QR Code Pix"}
                    </button>
                </form>
            )}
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
                            {result.expiresAt && (
                                <p>Pix válido até <time dateTime={result.expiresAt}>
                                    {pixDeadline.format(new Date(result.expiresAt))}
                                </time> (horário de Brasília).</p>
                            )}
                            <img src={`data:image/png;base64,${result.qrImage}`} alt={orderId ? "QR Code Pix" : "QR Code Pix de teste"} width={180} height={180} />
                            <label htmlFor="test-pix-code">{orderId ? "Pix copia e cola" : "Pix de teste copia e cola"}</label>
                            <input id="test-pix-code" value={result.qrCode} readOnly onFocus={(event) => event.target.select()} />
                        </>
                    )}
                    {orderId && onBack && ["rejected", "cancelled", "expired"].includes(result.status) && (
                        <button className="outline" type="button" onClick={onBack}>Tentar novo pagamento</button>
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
