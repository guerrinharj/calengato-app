"use client";

import { useState, type FormEvent } from "react";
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
                    <option value="delivery">Entrega (a confirmar)</option>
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
                        <label htmlFor="address">Endereço de entrega</label>
                        <textarea id="address" name="address" autoComplete="street-address" required
                            placeholder="Rua, número, complemento, bairro, cidade e CEP" aria-describedby="delivery-note" />
                        <p className="note" id="delivery-note">
                            Entrega e frete ainda não definidos. O total abaixo não inclui frete.
                        </p>
                    </div>
                )}
            </fieldset>
            <fieldset className="methods">
                <legend>Pagamento</legend>
                <p className="note">O pagamento será feito no ambiente seguro do Mercado Pago.</p>
                <div className="purchase-fields">
                    <label><input type="radio" name="pay" value="PIX" defaultChecked /> Pix</label>
                    <label><input type="radio" name="pay" value="Cartão" /> Cartão</label>
                </div>
            </fieldset>
            <div>
                <div className="total">
                    <span>Total dos calendários</span>
                    <strong>{money(quantity * campaign.price)}</strong>
                </div>
                <p className="note">Preço demonstrativo. Nenhuma cobrança será realizada nesta versão.</p>
                <button className="purchase-submit" type="submit">Finalizar compra</button>
            </div>
            <div className="notice" role="status" hidden={!message}>{message}</div>
        </form>
    );
}
