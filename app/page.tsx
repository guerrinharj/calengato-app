import { Header } from "@/components/header";
import CalendarViewer from "@/components/calendar-viewer";
import PurchaseForm from "@/components/purchase-form";
import { art, campaign, groups, money } from "@/lib/campaign";
import Link from "next/link";
export default function Home() {
    return (
        <>
            <Header />
            <main>
                <section className="hero">
                    <div className="herohead">
                        <div>
                            <div className="eyebrow">
                                Edição solidária · calendário de parede
                            </div>
                            <h1>Calengato.</h1>
                        </div>
                        <div className="edition">2027</div>
                    </div>
                    <CalendarViewer />
                </section>
                <section className="section" id="projeto">
                    <div>
                        <div className="eyebrow">01 / O projeto</div>
                        <h2>
                            Um ano inteiro
                            <br />
                            pelos gatos.
                        </h2>
                        <div className="stars">✧✧✧</div>
                    </div>
                    <div>
                        <p>
                            Calengato é uma iniciativa independente. O valor
                            arrecadado será integralmente doado às protetoras
                            que administram colônias de gatos.
                        </p>
                        <p className="muted" style={{ fontSize: 13 }}>
                            Conheça as iniciativas beneficiadas:
                        </p>
                        <div className="groups">
                            {groups.map((g) => (
                                <a
                                    key={g}
                                    href={`https://www.instagram.com/${g}/`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                >
                                    @{g} ↗
                                </a>
                            ))}
                        </div>
                    </div>
                </section>
                <section className="section" id="comprar">
                    <div className="buyinfo">
                        <div className="eyebrow">02 / Encomende o seu</div>
                        <h2>
                            Leve um
                            <br />
                            Calengato.
                        </h2>
                        <div className="price">{money(campaign.price)}</div>
                        <div className="note">
                            Preço demonstrativo · calendário 2027
                        </div>
                        <img
                            className="thumb"
                            src={art(26)}
                            alt="Capa do calendário"
                            width={180}
                        />
                    </div>
                    <PurchaseForm />
                </section>
            </main>
            <footer className="footer">
                <span>CALENGATO 2027 ✧ Iniciativa independente.</span>
                <Link href="/login">Área administrativa ↗</Link>
            </footer>
        </>
    );
}
