import CalendarCorners, { calendarCursorStyle } from "@/components/calendar-corners";
import CalendarLogo from "@/components/calendar-logo";
import CalendarPhotos from "@/components/calendar-photos";
import CalendarViewer from "@/components/calendar-viewer";
import HomeParallax from "@/components/home-parallax";
import PurchaseForm from "@/components/purchase-form";
import { campaign, money } from "@/lib/campaign";

export default function Home() {
    return (
        <main className="home" style={calendarCursorStyle}>
            <HomeParallax />
            <CalendarCorners />
            <section className="hero">
                <CalendarLogo />
                <CalendarPhotos section="hero" />
                <CalendarViewer />
            </section>
            <section className="project" id="projeto" aria-label="O projeto">
                <CalendarPhotos section="project" />
                <div className="section">
                    <p>
                        Calengato é uma iniciativa independente. O valor
                        arrecadado será integralmente doado às protetoras que
                        administram colônias de gatos.
                    </p>
                </div>
            </section>
            <section id="comprar" aria-label="Compra">
                <CalendarPhotos section="purchase" />
                <div className="section">
                    <div className="price">{money(campaign.price)}</div>
                    <div className="note">Preço demonstrativo</div>
                    <PurchaseForm />
                </div>
            </section>
        </main>
    );
}
