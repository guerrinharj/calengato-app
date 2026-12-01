"use client";

import { useRef, useState } from "react";
import type { LiveCheckout } from "./purchase-form";
import CalendarViewer from "./calendar-viewer";
import CheckoutLayout from "./checkout-layout";
import LandingPage from "./landing-page";

export default function Storefront({
    testPayment,
    liveCheckout,
    initialCheckout = false,
}: {
    initialCheckout?: boolean;
    liveCheckout?: LiveCheckout;
    testPayment?: { publicKey: string; amount: number };
}) {
    const [checkout, setCheckout] = useState(initialCheckout);
    const [page, setPage] = useState(1);
    const muted = useRef(false);
    const restoreFocus = useRef(false);

    function changeView(next: boolean) {
        restoreFocus.current = true;
        setCheckout(next);
    }

    function focusEntry(element: HTMLElement | null) {
        if (!element || !restoreFocus.current) return;
        restoreFocus.current = false;
        window.scrollTo({ top: 0, behavior: "instant" });
        element.focus({ preventScroll: checkout });
    }

    const calendar = <CalendarViewer page={page} setPage={setPage} />;

    return (
        <main className="storefront">
            {checkout ? (
                <CheckoutLayout liveCheckout={liveCheckout} testPayment={testPayment} onBack={() => changeView(false)} entryRef={focusEntry}>
                    {calendar}
                </CheckoutLayout>
            ) : (
                <LandingPage
                    onBuy={() => changeView(true)}
                    entryRef={focusEntry}
                    initiallyMuted={muted.current}
                    onMuteChange={(value) => { muted.current = value; }}
                >
                    {calendar}
                </LandingPage>
            )}
        </main>
    );
}
