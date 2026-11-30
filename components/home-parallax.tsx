"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const parallaxElements = [
    ".stage",
    ".controls > *",
    ".project p",
    ".groups > li",
    "#comprar .section > :not(form)",
    ".purchase-form > *",
].join(", ");
const photoSelector = ".calendar-photo[data-meow]";

type MeowPlayer = {
    context: AudioContext;
    gain: GainNode;
    buffers?: Map<string, AudioBuffer>;
    playing?: AudioBufferSourceNode;
};

export default function HomeParallax() {
    const button = useRef<HTMLButtonElement>(null);
    const audio = useRef<MeowPlayer | null>(null);
    const soundEnabled = useRef(true);
    const preparing = useRef(false);
    const [sound, setSound] = useState<"off" | "loading" | "on" | "error">("on");

    const prepareSound = useCallback(async () => {
        if (preparing.current) return;
        preparing.current = true;
        try {
            if (!audio.current) {
                const context = new AudioContext();
                const gain = context.createGain();
                gain.gain.value = 0;
                gain.connect(context.destination);
                audio.current = { context, gain };
            }

            const player = audio.current;
            await player.context.resume();
            if (!player.buffers) {
                const photos = button.current?.parentElement?.querySelectorAll<HTMLImageElement>(photoSelector);
                if (!photos) return;

                const clips = await Promise.all(Array.from(photos, async (photo) => {
                    const id = photo.dataset.meow ?? "";
                    const path = id === "1" ? "/assets/meow.mp3" : `/assets/meows/${id}.wav`;
                    const response = await fetch(path);
                    if (!response.ok) throw new Error("Falha ao carregar o miado");
                    const buffer = await player.context.decodeAudioData(await response.arrayBuffer());
                    return [id, buffer] as const;
                }));
                player.buffers = new Map(clips);
            }
            if (audio.current !== player || !soundEnabled.current) return;
            player.gain.gain.value = 0.12;
            setSound("on");
        } catch {
            if (button.current && soundEnabled.current) {
                soundEnabled.current = false;
                setSound("error");
            }
        } finally {
            preparing.current = false;
        }
    }, []);

    function toggleSound() {
        if (soundEnabled.current) {
            soundEnabled.current = false;
            const player = audio.current;
            if (player) {
                player.gain.gain.value = 0;
                player.playing?.stop();
                player.playing = undefined;
            }
            setSound("off");
        } else {
            soundEnabled.current = true;
            setSound("loading");
            void prepareSound();
        }
    }

    useEffect(() => {
        const home = button.current?.parentElement;
        if (!home) return;
        const root = home;
        const photos = Array.from(root.querySelectorAll<HTMLImageElement>(photoSelector));
        let hoveredPhoto: HTMLImageElement | undefined;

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

        function clearHover() {
            hoveredPhoto = undefined;
        }

        function unlockSound(event: Event) {
            const toggle = button.current;
            if (!soundEnabled.current || (toggle && event.composedPath().includes(toggle))) return;
            const player = audio.current;
            if (player?.buffers && player.context.state === "running") return;
            void prepareSound();
        }

        function handlePhotoHover(event: PointerEvent) {
            const player = audio.current;
            if (!soundEnabled.current || !player?.buffers || event.pointerType === "touch" || event.buttons) {
                clearHover();
                return;
            }
            if (event.target instanceof Element && event.target.closest("button, input, select, textarea, a, label")) {
                clearHover();
                return;
            }

            // The photos sit behind the calendar and form, so test their visible
            // circles without putting an interactive layer over either component.
            const photo = photos.find((image) => {
                if (!image.complete || !image.naturalWidth) return false;
                const focus = reducedMotion.matches ? 0.65 : Number(image.style.getPropertyValue("--photo-focus") || 0.45);
                if (focus < 0.2) return false;

                const { left, top, width, height } = image.getBoundingClientRect();
                const x = event.clientX - left - width / 2;
                const y = event.clientY - top - height / 2;
                const radius = Math.hypot(width, height) * (0.34 + focus * 0.22) / 2;
                return Math.abs(x) <= width / 2 && Math.abs(y) <= height / 2 && Math.hypot(x, y) <= radius;
            });
            if (photo === hoveredPhoto) return;
            hoveredPhoto = photo;

            const buffer = photo && player.buffers?.get(photo.dataset.meow ?? "");
            if (!buffer) return;
            player.playing?.stop();
            const meow = player.context.createBufferSource();
            meow.buffer = buffer;
            meow.connect(player.gain);
            meow.onended = () => {
                meow.disconnect();
                if (player.playing === meow) player.playing = undefined;
            };
            player.playing = meow;
            meow.start();
        }

        const resizeObserver = new ResizeObserver(schedule);
        resizeObserver.observe(root);
        window.addEventListener("resize", schedule);
        window.addEventListener("scroll", schedule, { passive: true });
        window.addEventListener("pointerup", unlockSound, true);
        window.addEventListener("keydown", unlockSound, true);
        root.addEventListener("pointermove", handlePhotoHover, { passive: true });
        root.addEventListener("pointerleave", clearHover);
        reducedMotion.addEventListener("change", updateMotionPreference);
        schedule();
        return () => {
            resizeObserver.disconnect();
            window.removeEventListener("resize", schedule);
            window.removeEventListener("scroll", schedule);
            window.removeEventListener("pointerup", unlockSound, true);
            window.removeEventListener("keydown", unlockSound, true);
            root.removeEventListener("pointermove", handlePhotoHover);
            root.removeEventListener("pointerleave", clearHover);
            reducedMotion.removeEventListener("change", updateMotionPreference);
            reset();
            const player = audio.current;
            audio.current = null;
            if (player) void player.context.close();
        };
    }, [prepareSound]);

    return (
        <button
            ref={button}
            className="meow-toggle"
            type="button"
            disabled={sound === "loading"}
            onClick={toggleSound}
        >
            {sound === "loading" && "Carregando miados…"}
            {sound === "error" && "Tentar ativar miados"}
            {sound === "off" && "Ativar miados"}
            {sound === "on" && "Silenciar miados"}
        </button>
    );
}
