import type { ReactNode } from "react";
import { groups } from "@/lib/campaign";
import CalendarPhotos from "./calendar-photos";
import HomeParallax from "./home-parallax";

export default function LandingPage({
    children,
    entryRef,
    onBuy,
    initiallyMuted,
    onMuteChange,
}: {
    children: ReactNode;
    entryRef: (element: HTMLButtonElement | null) => void;
    onBuy: () => void;
    initiallyMuted: boolean;
    onMuteChange: (muted: boolean) => void;
}) {
    return (
        <section className="landing" aria-label="Calengato 2027">
            <HomeParallax initiallyMuted={initiallyMuted} onMuteChange={onMuteChange} />
            <CalendarPhotos />
            {children}
            <div className="landing-copy">
                <button ref={entryRef} className="landing-buy" type="button" onClick={onBuy}>
                    COMPRAR
                </button>
                <section className="project-description" aria-label="O projeto">
                    <p>
                        Essa é uma iniciativa independente<br />
                        e o valor arrecadado será integralmente<br />
                        doado às protetoras que administram<br />
                        colônias de gatos.
                    </p>
                    <ul>
                        {groups.map((group) => (
                            <li key={group}>
                                <a href={`https://www.instagram.com/${group}/`}>@{group}</a>
                            </li>
                        ))}
                    </ul>
                </section>
            </div>
        </section>
    );
}
