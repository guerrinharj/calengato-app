import CalendarViewer from "@/components/calendar-viewer";
import PurchaseForm from "@/components/purchase-form";
import { campaign, groups, money } from "@/lib/campaign";
export default function Home() {
    return (
        <main className="home">
            <section className="hero">
                <h1 className="home-title">Calengato</h1>
                <CalendarViewer />
            </section>
            <section className="project" id="projeto" aria-label="O projeto">
                <div className="section">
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
                </div>
            </section>
            <section id="comprar" aria-label="Compra">
                <div className="section">
                    <div className="price">{money(campaign.price)}</div>
                    <div className="note">Preço demonstrativo</div>
                    <PurchaseForm />
                </div>
            </section>
        </main>
    );
}
