import CalendarViewer from "@/components/calendar-viewer";
import PurchaseForm from "@/components/purchase-form";
import { campaign, groups, money } from "@/lib/campaign";
export default function Home() {
    return (
        <main>
            <section className="hero">
                <div className="herohead">
                    <h1>Calengato.</h1>
                    <div className="edition">2027</div>
                </div>
                <CalendarViewer />
            </section>
            <section className="section" id="projeto">
                <h2>O projeto</h2>
                <p>
                    Calengato é uma iniciativa independente. O valor
                    arrecadado será integralmente doado às protetoras que
                    administram colônias de gatos.
                </p>
                <p>Conheça as iniciativas beneficiadas:</p>
                <ul className="groups">
                    {groups.map((group) => (
                        <li key={group}>
                            <a
                                href={`https://www.instagram.com/${group}/`}
                                target="_blank"
                                rel="noopener noreferrer"
                            >
                                @{group} ↗
                            </a>
                        </li>
                    ))}
                </ul>
            </section>
            <section className="section" id="comprar">
                <h2>Encomende o seu</h2>
                <div className="price">{money(campaign.price)}</div>
                <div className="note">
                    Preço demonstrativo · calendário 2027
                </div>
                <PurchaseForm />
            </section>
        </main>
    );
}
