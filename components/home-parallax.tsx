"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const photoSelector = ".calendar-photo[data-meow]";

type MeowPlayer = {
    context: AudioContext;
    gain: GainNode;
    buffers?: Map<string, AudioBuffer>;
    playing?: AudioBufferSourceNode;
};

export default function HomeParallax({
    initiallyMuted,
    onMuteChange,
}: {
    initiallyMuted: boolean;
    onMuteChange: (muted: boolean) => void;
}) {
    const button = useRef<HTMLButtonElement>(null);
    const audio = useRef<MeowPlayer | null>(null);
    const soundEnabled = useRef(!initiallyMuted);
    const preparing = useRef<Promise<void> | null>(null);
    const [sound, setSound] = useState<"off" | "loading" | "on" | "error">(initiallyMuted ? "off" : "on");

    const prepareSound = useCallback(() => {
        if (preparing.current) return preparing.current;

        const pending = (async () => {
            if (!audio.current) {
                const context = new AudioContext();
                const gain = context.createGain();
                gain.gain.value = 0;
                gain.connect(context.destination);
                audio.current = { context, gain };
            }

            const player = audio.current;
            if (player.context.state !== "running") await player.context.resume();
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
        })().catch(() => {
            if (preparing.current === pending && button.current && soundEnabled.current) {
                soundEnabled.current = false;
                setSound("error");
            }
        }).finally(() => {
            if (preparing.current === pending) preparing.current = null;
        });

        preparing.current = pending;
        return pending;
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
            onMuteChange(true);
            setSound("off");
        } else {
            soundEnabled.current = true;
            onMuteChange(false);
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
        let touch: { pointerId: number; x: number; y: number; photo: HTMLImageElement } | undefined;
        let latestTap = 0;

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

        function photoAt(event: PointerEvent) {
            if (event.target instanceof Element &&
                event.target.closest("button, input, select, textarea, a, label, canvas")) return undefined;

            // Match the visible oval without intercepting the calendar controls.
            return photos.find((image) => {
                if (!image.complete || !image.naturalWidth) return false;
                const { left, top, width, height } = image.getBoundingClientRect();
                const x = event.clientX - left - width / 2;
                const y = event.clientY - top - height / 2;
                return Math.hypot(x / (width * 0.44), y / (height * 0.37)) <= 1;
            });
        }

        function playPhoto(photo: HTMLImageElement) {
            const player = audio.current;
            const buffer = player?.buffers?.get(photo.dataset.meow ?? "");
            if (!soundEnabled.current || !player || player.context.state !== "running" || !buffer) return;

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

        function handlePhotoHover(event: PointerEvent) {
            if (event.pointerType === "touch") {
                if (touch?.pointerId === event.pointerId &&
                    Math.hypot(event.clientX - touch.x, event.clientY - touch.y) > 12) touch = undefined;
                return;
            }
            if (!soundEnabled.current || !audio.current?.buffers || event.buttons) {
                clearHover();
                return;
            }

            const photo = photoAt(event);
            if (photo === hoveredPhoto) return;
            hoveredPhoto = photo;
            if (photo) playPhoto(photo);
        }

        function beginTap(event: PointerEvent) {
            if (event.pointerType !== "touch" || !event.isPrimary || !soundEnabled.current) return;
            const photo = photoAt(event);
            touch = photo ? { pointerId: event.pointerId, x: event.clientX, y: event.clientY, photo } : undefined;
        }

        function cancelTap(event: PointerEvent) {
            if (touch?.pointerId === event.pointerId) touch = undefined;
        }

        function finishTap(event: PointerEvent) {
            const start = touch;
            cancelTap(event);
            if (!start || start.pointerId !== event.pointerId || !soundEnabled.current ||
                Math.hypot(event.clientX - start.x, event.clientY - start.y) > 12 ||
                photoAt(event) !== start.photo) return;

            const tap = ++latestTap;
            if (audio.current?.buffers && audio.current.context.state === "running") {
                playPhoto(start.photo);
                return;
            }
            void prepareSound().then(() => {
                if (tap === latestTap) playPhoto(start.photo);
            });
        }

        const resizeObserver = new ResizeObserver(schedule);
        resizeObserver.observe(root);
        window.addEventListener("resize", schedule);
        window.addEventListener("scroll", schedule, { passive: true });
        window.addEventListener("pointerup", unlockSound, true);
        window.addEventListener("keydown", unlockSound, true);
        root.addEventListener("pointerdown", beginTap, { passive: true });
        root.addEventListener("pointerup", finishTap, { passive: true });
        root.addEventListener("pointercancel", cancelTap, { passive: true });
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
            root.removeEventListener("pointerdown", beginTap);
            root.removeEventListener("pointerup", finishTap);
            root.removeEventListener("pointercancel", cancelTap);
            root.removeEventListener("pointermove", handlePhotoHover);
            root.removeEventListener("pointerleave", clearHover);
            reducedMotion.removeEventListener("change", updateMotionPreference);
            reset();
            const player = audio.current;
            audio.current = null;
            preparing.current = null;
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
            {sound === "on" && "Silenciar miado"}
        </button>
    );
}
