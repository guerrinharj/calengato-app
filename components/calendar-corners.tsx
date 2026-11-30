import type { CSSProperties } from "react";

const corners = ["top-left", "top-right", "bottom-left", "bottom-right"];
const diamondPath = "M18 2C18 11 25 18 34 18C25 18 18 25 18 34C18 25 11 18 2 18C11 18 18 11 18 2Z";

function diamondCursor(fill: string) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="26" height="26" viewBox="0 0 36 36"><path d="${diamondPath}" fill="${fill}" stroke="white" stroke-width="3.5"/><path d="${diamondPath}" fill="none" stroke="#252620" stroke-width="1.5"/></svg>`;
    return `url("data:image/svg+xml,${encodeURIComponent(svg)}") 13 13, auto`;
}

export const calendarCursorStyle = {
    "--calendar-cursor-outline": diamondCursor("none"),
    "--calendar-cursor-filled": diamondCursor("#252620"),
} as CSSProperties;

export default function CalendarCorners() {
    return corners.map((corner) => (
        <CalendarDiamond
            key={corner}
            className={`calendar-corner calendar-corner--${corner}`}
        />
    ));
}

export function CalendarDiamond({ className }: { className: string }) {
    return (
        <svg className={className} viewBox="0 0 36 36" fill="none" aria-hidden="true">
            <path
                d={diamondPath}
                stroke="currentColor"
                strokeWidth="1"
            />
        </svg>
    );
}
