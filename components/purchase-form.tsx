"use client";
import { useState, type FormEvent } from "react";
import { CalendarDiamond } from "@/components/calendar-corners";
import { campaign, money, pickupPoints } from "@/lib/campaign";
export default function PurchaseForm() {
    const [quantity, setQuantity] = useState(1);
    const [fulfillment, setFulfillment] = useState("pickup");
    const [message, setMessage] = useState("");
    function submit(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setMessage(
            "Formulário validado. A integração do Mercado Pago ainda precisa ser configurada. Nenhum pedido foi registrado ou cobrado.",
        );
    }
    return (
        <form className="form purchase-form" onSubmit={submit}>
            <div>
                <label>
                    <CalendarDiamond className="field-diamond" />
                    QUANTIDADE
                </label>
                <div className="qty">
                    <button
                        type="button"
                        aria-label="Diminuir quantidade"
                        disabled={quantity === 1}
                        onClick={() => setQuantity((n) => n - 1)}
                    >
                        −
                    </button>
                    <output>{quantity}</output>
                    <button
                        type="button"
                        aria-label="Aumentar quantidade"
                        disabled={quantity === campaign.stock}
                        onClick={() => setQuantity((n) => n + 1)}
                    >
                        +
                    </button>
                </div>
            </div>
            <div>
                <label htmlFor="name">
                    <CalendarDiamond className="field-diamond" />
                    NOME COMPLETO
                </label>
                <input
                    name="name"
                    id="name"
                    autoComplete="name"
                    placeholder="Seu nome"
                    required
                />
            </div>
            <div>
                <label htmlFor="email">
                    <CalendarDiamond className="field-diamond" />
                    E-MAIL
                </label>
                <input
                    name="email"
                    id="email"
                    type="email"
                    autoComplete="email"
                    placeholder="voce@email.com"
                    required
                />
            </div>
            <div>
                <label htmlFor="phone">
                    <CalendarDiamond className="field-diamond" />
                    WHATSAPP
                </label>
                <input
                    name="phone"
                    id="phone"
                    type="tel"
                    autoComplete="tel"
                    placeholder="(21) 99999-9999"
                    required
                />
            </div>
            <div>
                <label htmlFor="fulfillment">
                    <CalendarDiamond className="field-diamond" />
                    COMO RECEBER
                </label>
                <select
                    id="fulfillment"
                    name="fulfillment"
                    value={fulfillment}
                    onChange={(e) => setFulfillment(e.target.value)}
                >
                    <option value="pickup">Retirada em ponto de coleta</option>
                    <option value="delivery">Entrega (a confirmar)</option>
                </select>
            </div>
            {fulfillment === "pickup" ? (
                <div>
                    <label htmlFor="pickup">
                        <CalendarDiamond className="field-diamond" />
                        PONTO DE RETIRADA
                    </label>
                    <select id="pickup" name="pickup" required defaultValue="">
                        <option value="">Escolha um ponto</option>
                        {pickupPoints.map((p) => (
                            <option key={p}>{p}</option>
                        ))}
                    </select>
                    <p className="note">
                        Locais e horários serão definidos pela organização.
                    </p>
                </div>
            ) : (
                <div className="purchase-address">
                    <label htmlFor="address">
                        <CalendarDiamond className="field-diamond" />
                        ENDEREÇO DE ENTREGA
                    </label>
                    <textarea
                        id="address"
                        name="address"
                        autoComplete="street-address"
                        required
                        placeholder="Rua, número, complemento, bairro, cidade e CEP"
                    />
                    <p className="note">
                        Entrega e frete ainda não definidos. O total abaixo não
                        inclui frete.
                    </p>
                </div>
            )}
            <fieldset className="methods">
                <legend>
                    <CalendarDiamond className="field-diamond" />
                    FORMA DE PAGAMENTO
                </legend>
                <div>
                    <label>
                        <input
                            type="radio"
                            name="pay"
                            value="PIX"
                            defaultChecked
                        />{" "}
                        PIX
                    </label>
                    <label>
                        <input type="radio" name="pay" value="Cartão" /> Cartão
                    </label>
                </div>
            </fieldset>
            <div className="total">
                <span>Total dos calendários</span>
                <strong>{money(quantity * campaign.price)}</strong>
            </div>
            <button className="pill" type="submit">
                Comprar com Mercado Pago ↗
            </button>
            <div className="note">
                Ambiente de desenvolvimento. Nenhuma cobrança será realizada
                nesta versão.
            </div>
            {message && (
                <div className="notice" role="status">
                    {message}
                </div>
            )}
        </form>
    );
}
