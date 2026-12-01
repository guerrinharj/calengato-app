"use client";

import { useEffect, useState, type FormEvent } from "react";
import { campaign, money, pickupPoints } from "@/lib/campaign";

type ShippingQuote = { city: string; state: string; shippingCents: number | null };
type ShippingResult = { cep: string; attempt: number; quantity: number } &
    ((ShippingQuote & { error?: string }) | { error: string });

export default function PurchaseForm() {
    const [quantity, setQuantity] = useState(1);
    const [fulfillment, setFulfillment] = useState("pickup");
    const [payment, setPayment] = useState<"pix" | "card">("pix");
    const [message, setMessage] = useState("");

    const [postalCode, setPostalCode] = useState("");
    const [shippingResult, setShippingResult] = useState<ShippingResult | null>(null);
    const [attempt, setAttempt] = useState(0);
    const cep = postalCode.replace("-", "");
    const isDelivery = fulfillment === "delivery";
    const shouldQuote = isDelivery && /^\d{8}$/.test(cep);
    const result = shouldQuote && shippingResult?.cep === cep && shippingResult.attempt === attempt && shippingResult.quantity === quantity
        ? shippingResult : null;
    const quote = result && "city" in result ? result : null;
    const shippingError = result && "error" in result ? result.error : null;
    const calendarTotal = quantity * campaign.price;
    const shippingCents = isDelivery ? quote?.shippingCents ?? null : 0;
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

    function submit(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setMessage(
            "Formulário validado. A integração do Mercado Pago ainda precisa ser configurada. Nenhum pedido foi registrado ou cobrado.",
        );
    }

    return (
        <form className="form purchase-form" onSubmit={submit}>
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
                    <button type="button" aria-label="Aumentar quantidade" disabled={quantity === campaign.stock} onClick={() => setQuantity((n) => n + 1)}>
                        +
                    </button>
                </div>
            </fieldset>
            <fieldset>
                <legend>Entrega ou retirada</legend>
                <label htmlFor="fulfillment">Como receber</label>
                <select id="fulfillment" name="fulfillment" value={fulfillment} onChange={(e) => setFulfillment(e.target.value)}>
                    <option value="pickup">Retirada em ponto de coleta</option>
                    <option value="delivery">Entrega</option>
                </select>
                {fulfillment === "pickup" ? (
                    <div className="purchase-destination">
                        <label htmlFor="pickup">Ponto de retirada</label>
                        <select id="pickup" name="pickup" required defaultValue="" aria-describedby="pickup-note">
                            <option value="">Escolha um ponto</option>
                            {pickupPoints.map((point) => <option key={point}>{point}</option>)}
                        </select>
                        <p className="note" id="pickup-note">Locais e horários serão definidos pela organização.</p>
                    </div>
                ) : (
                    <div className="purchase-destination">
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
                    </div>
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
                    {payment === "card" ? (
                        <p>Os campos seguros de cartão estarão disponíveis após a configuração do Mercado Pago.</p>
                    ) : (
                        <p>O Pix estará disponível após a configuração da conta recebedora.</p>
                    )}
                </div>
            </fieldset>
            <div>
                <div className="total">
                    <span>{shippingCents === null ? "Subtotal dos calendários" : "Total"}</span>
                    <strong>{money(total)}</strong>
                </div>
                {isDelivery && (
                    <p className="note">Frete: {shippingCents === null ? "indisponível" : money(shippingCents / 100)}</p>
                )}
                <p className="note">A compra ainda está em modo demonstrativo. Nenhuma cobrança será realizada.</p>
                <button className="purchase-submit" type="submit" disabled={shippingCents === null}>Finalizar compra</button>
            </div>
            <div className="notice" role="status" hidden={!message}>{message}</div>
        </form>
    );
}
