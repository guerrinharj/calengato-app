"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import TestPayment from "./test-payment";
import { campaign, money } from "@/lib/campaign";

type ShippingQuote = { city: string; state: string; shippingCents: number | null };
type ShippingResult = { cep: string; attempt: number; quantity: number } &
    ((ShippingQuote & { error?: string }) | { error: string });

export type LiveCheckout = { stock: number; productionTest: boolean; testPrice?: number };

export default function PurchaseForm({ live }: { live?: LiveCheckout }) {
    const [quantity, setQuantity] = useState(1);
    const [order, setOrder] = useState<{ id: string; amount: number; publicKey: string } | null>(null);
    const requestId = useRef<string | null>(null);
    const [submitting, setSubmitting] = useState(false);
    const [payment, setPayment] = useState<"pix" | "card">("pix");
    const [message, setMessage] = useState("");

    const [postalCode, setPostalCode] = useState("");
    const [shippingResult, setShippingResult] = useState<ShippingResult | null>(null);
    const [attempt, setAttempt] = useState(0);
    const cep = postalCode.replace("-", "");
    const shouldQuote = /^\d{8}$/.test(cep);
    const result = shouldQuote && shippingResult?.cep === cep && shippingResult.attempt === attempt && shippingResult.quantity === quantity
        ? shippingResult : null;
    const quote = result && "city" in result ? result : null;
    const shippingError = result && "error" in result ? result.error : null;
    const calendarTotal = quantity * (live?.testPrice ?? campaign.price);
    const shippingCents = quote?.shippingCents ?? null;
    const canPay = shippingCents !== null && (!live?.productionTest || shippingCents === 0);
    const total = shippingCents === null ? calendarTotal : calendarTotal + shippingCents / 100;

    useEffect(() => {
        if (!shouldQuote) return;
        const controller = new AbortController();
        const timer = window.setTimeout(async () => {
            try {
                const response = await fetch(`/api/frete?cep=${cep}&quantidade=${quantity}`, { signal: controller.signal });
                const data = await response.json();
                if (!controller.signal.aborted) setShippingResult({ ...data, cep, attempt, quantity });
            } catch {
                if (!controller.signal.aborted) {
                    setShippingResult({ cep, attempt, quantity, error: "Não foi possível consultar o CEP. Tente novamente." });
                }
            }
        }, 300);
        return () => {
            window.clearTimeout(timer);
            controller.abort();
        };
    }, [shouldQuote, cep, attempt, quantity]);

    async function submit(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        if (!live) {
            setMessage("O pagamento online está indisponível. Nenhuma cobrança foi realizada.");
            return;
        }
        if (submitting || !canPay) return;
        setSubmitting(true);
        setMessage("");
        const data = Object.fromEntries(new FormData(e.currentTarget));
        const id = requestId.current ??= crypto.randomUUID();
        try {
            const response = await fetch("/api/mercado-pago/checkout", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action: "reserve", id, data: { ...data, quantity, productionTest: live.productionTest } }),
            });
            const result = await response.json();
            if (!response.ok) {
                if (response.status < 500) requestId.current = null;
                throw new Error(result.error);
            }
            setOrder(result);
        } catch (error) {
            setMessage(error instanceof Error ? error.message : "Não foi possível iniciar o pagamento.");
        } finally {
            setSubmitting(false);
        }
    }

    if (order) return (
        <TestPayment publicKey={order.publicKey} amount={order.amount} orderId={order.id}
            preferredMethod={payment} onBack={() => { requestId.current = null; setOrder(null); }} />
    );

    return (
        <form className="form purchase-form" onSubmit={submit}>
            {live?.productionTest && (
                <p className="notice">Teste administrativo com cobrança real de {money(live.testPrice ?? 1)}.
                    Use um endereço de entrega no município do Rio de Janeiro para aplicar o frete cortesia.</p>
            )}
            <fieldset>
                <legend>Contato</legend>
                <label htmlFor="name">Nome completo</label>
                <input name="name" id="name" autoComplete="name" placeholder="Seu nome" required />
                <div className="purchase-fields">
                    <div>
                        <label htmlFor="email">E-mail</label>
                        <input name="email" id="email" type="email" autoComplete="email" placeholder="voce@email.com" required />
                    </div>
                    <div>
                        <label htmlFor="phone">WhatsApp</label>
                        <input name="phone" id="phone" type="tel" autoComplete="tel" placeholder="(21) 99999-9999" required />
                    </div>
                </div>
            </fieldset>
            <fieldset>
                <legend>Quantidade</legend>
                <div className="qty">
                    <button type="button" aria-label="Diminuir quantidade" disabled={quantity === 1} onClick={() => setQuantity((n) => n - 1)}>
                        −
                    </button>
                    <output aria-label="Quantidade de calendários">{quantity}</output>
                    <button type="button" aria-label="Aumentar quantidade" disabled={quantity >= (live?.stock ?? campaign.stock)} onClick={() => setQuantity((n) => n + 1)}>
                        +
                    </button>
                </div>
            </fieldset>
            <fieldset>
                <legend>Endereço de entrega</legend>
                <div className="purchase-fields">
                    <div>
                        <label htmlFor="postal-code">CEP</label>
                        <input id="postal-code" name="postalCode" autoComplete="shipping postal-code"
                            inputMode="numeric" placeholder="00000-000" pattern="[0-9]{5}-?[0-9]{3}"
                            maxLength={9} title="Digite os oito dígitos do CEP." required
                            value={postalCode} onChange={(event) => setPostalCode(event.target.value)}
                            aria-describedby="shipping-status" />
                    </div>
                    <div>
                        <label htmlFor="state">Estado</label>
                        <input id="state" name="state" autoComplete="shipping address-level1"
                            value={quote?.state ?? ""} readOnly />
                    </div>
                    <div className="purchase-field-wide">
                        <label htmlFor="city">Cidade</label>
                        <input id="city" name="city" autoComplete="shipping address-level2"
                            value={quote?.city ?? ""} readOnly />
                    </div>
                    <div>
                        <label htmlFor="address">Endereço</label>
                        <input id="address" name="address" autoComplete="shipping address-line1"
                            placeholder="Rua ou avenida" required />
                    </div>
                    <div>
                        <label htmlFor="number">Número</label>
                        <input id="number" name="number" placeholder="123 ou s/n" required />
                    </div>
                    <div className="purchase-field-wide">
                        <label htmlFor="complement">Complemento (opcional)</label>
                        <input id="complement" name="complement" autoComplete="shipping address-line2" />
                    </div>
                </div>
                <p className="note" id="shipping-status" role="status">
                    {!shouldQuote && "Informe o CEP para consultar o frete."}
                    {shouldQuote && !result && "Consultando frete…"}
                    {shippingError}
                    {quote?.shippingCents === 0 && "Frete cortesia para o município do Rio de Janeiro."}
                    {quote?.shippingCents === null && !shippingError && "Ainda não temos tarifa configurada para este destino."}
                </p>
                {shippingError && (
                    <button className="outline" type="button" onClick={() => setAttempt((value) => value + 1)}>
                        Consultar novamente
                    </button>
                )}
            </fieldset>
            <fieldset className="methods">
                <legend>Pagamento</legend>
                <div className="purchase-fields">
                    <label>
                        <input type="radio" name="pay" value="pix" checked={payment === "pix"}
                            onChange={() => setPayment("pix")} aria-describedby="payment-details" />
                        Pix
                    </label>
                    <label>
                        <input type="radio" name="pay" value="card" checked={payment === "card"}
                            onChange={() => setPayment("card")} aria-describedby="payment-details" />
                        Cartão
                    </label>
                </div>
                <div className="payment-details" id="payment-details" role="status">
                    <p>{!live ? "Pagamento online temporariamente indisponível." :
                        payment === "card" ? "O formulário seguro abre após validar os dados da compra." :
                        "O QR Code é gerado após validar os dados da compra."}</p>
                </div>
            </fieldset>
            <div>
                <div className="total">
                    <span>{shippingCents === null ? "Subtotal dos calendários" : "Total"}</span>
                    <strong>{money(total)}</strong>
                </div>
                <p className="note">Frete: {shippingCents === null ? "indisponível" : money(shippingCents / 100)}</p>
                {live?.productionTest && shippingCents !== null && shippingCents > 0 &&
                    <p className="note">Para o teste de R$ 1,00, informe um CEP com frete cortesia.</p>}
                <button className="purchase-submit" type="submit" disabled={!live || submitting || !canPay}>
                    {submitting ? "Reservando…" : "Continuar para pagamento"}
                </button>
            </div>
            <div className="notice" role="status" hidden={!message}>{message}</div>
        </form>
    );
}
