"use client";

import { useEffect, useRef } from "react";

const parallaxElements = [
    ".stage",
    ".controls > *",
    ".project p",
    ".groups > li",
    "#comprar .section > :not(form)",
    ".purchase-form > *",
].join(", ");

export default function HomeParallax() {
    const marker = useRef<HTMLSpanElement>(null);

    useEffect(() => {
        const home = marker.current?.parentElement;
        if (!home) return;
        const root = home;
        const photos = Array.from(root.querySelectorAll<HTMLElement>(".calendar-photo"));

        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
        let frame = 0;
        let previousScroll = window.scrollY;
        let offset = 0;
        let previousTime = 0;

        function update(time: number) {
            frame = 0;
            const scroll = window.scrollY;
            const elapsed = previousTime ? Math.max(time - previousTime, 1) : 16;
            const movement = scroll - previousScroll;
            previousScroll = scroll;
            previousTime = time;

            const target = Math.min(1, Math.max(-1, (-movement * 16) / (elapsed * 24)));
            if (movement && Math.sign(target) !== Math.sign(offset)) offset = 0;
            offset += (target - offset) * (1 - Math.exp(-elapsed / (movement ? 45 : 180)));

            const center = window.innerHeight / 2;
            const photoFocus = photos.map((photo) => {
                const bounds = photo.getBoundingClientRect();
                const distance = Math.abs(bounds.top + bounds.height / 2 - center);
                const focus = Math.max(0, 1 - distance / Math.max(center, 1));
                return { photo, focus: focus * focus * (3 - 2 * focus) };
            });
            const opacities = Array.from(
                root.querySelectorAll<HTMLElement>(parallaxElements),
                (element) => {
                    const bounds = element.getBoundingClientRect();
                    const distance = Math.abs(bounds.top + bounds.height / 2 - center);
                    const progress = Math.min(1, distance / Math.max(center, 1));
                    return { element, opacity: 0.65 + 0.35 * progress };
                },
            );

            for (const { photo, focus } of photoFocus) {
                photo.style.setProperty("--photo-focus", focus.toFixed(3));
            }

            for (const { element, opacity } of opacities) {
                element.style.setProperty("--center-opacity", opacity.toFixed(3));
            }

            if (!movement && Math.abs(offset) < 0.002) {
                reset();
                return;
            }

            root.style.setProperty("--scroll-offset", String(offset));
            schedule();
        }

        function schedule() {
            if (!frame && !reducedMotion.matches) {
                frame = window.requestAnimationFrame(update);
            }
        }

        function reset() {
            window.cancelAnimationFrame(frame);
            frame = 0;
            offset = 0;
            previousTime = 0;
            previousScroll = window.scrollY;
            root.style.removeProperty("--scroll-offset");
        }

        function updateMotionPreference() {
            reset();
            schedule();
        }

        const resizeObserver = new ResizeObserver(schedule);
        resizeObserver.observe(root);
        window.addEventListener("resize", schedule);
        window.addEventListener("scroll", schedule, { passive: true });
        reducedMotion.addEventListener("change", updateMotionPreference);
        schedule();
        return () => {
            resizeObserver.disconnect();
            window.removeEventListener("resize", schedule);
            window.removeEventListener("scroll", schedule);
            reducedMotion.removeEventListener("change", updateMotionPreference);
            reset();
        };
    }, []);

    return <span ref={marker} hidden />;
}
