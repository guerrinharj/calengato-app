import { CalendarDiamond } from "@/components/calendar-corners";

const letters = Array.from("CALENGATO");
const layers = ["back", "middle", "front"];

export default function CalendarLogo() {
    return (
        <h1 className="home-title">
            <span className="sr-only">Calengato</span>
            <span className="calendar-logo" aria-hidden="true">
                {layers.map((layer) => (
                    <span key={layer} className={`calendar-logo__layer calendar-logo__layer--${layer}`}>
                        {letters.map((letter, index) => (
                            <span className="calendar-logo__letter" key={index}>
                                <CalendarDiamond className="calendar-logo__diamond" />
                                {letter}
                            </span>
                        ))}
                    </span>
                ))}
            </span>
        </h1>
    );
}
