const corners = ["top-left", "top-right", "bottom-left", "bottom-right"];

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
                d="M18 2C18 11 25 18 34 18C25 18 18 25 18 34C18 25 11 18 2 18C11 18 18 11 18 2Z"
                stroke="currentColor"
                strokeWidth="1"
            />
        </svg>
    );
}
