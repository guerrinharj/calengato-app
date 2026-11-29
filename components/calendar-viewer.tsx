"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
import { art, months } from "@/lib/campaign";
const CalendarScene = dynamic(() => import("./calendar-scene"), {
    ssr: false,
    loading: () => <div className="scene-loading">Carregando calendário…</div>,
});
export default function CalendarViewer() {
    const [page, setPage] = useState(0);
    const [reset, setReset] = useState(0);
    return (
        <>
            <div className="viewer">
                <div className="viewerlabel eyebrow">
                    Objeto interativo
                    <br />
                    <span className="muted">
                        {months[page]} / {String(page + 1).padStart(2, "0")}
                    </span>
                </div>
                <div className="stage three-stage">
                    <CalendarScene page={page} reset={reset} />
                </div>
                <div className="controls">
                    <button
                        aria-label="Anterior"
                        disabled={page === 0}
                        onClick={() => setPage((p) => p - 1)}
                    >
                        ←
                    </button>
                    <select
                        aria-label="Escolher mês"
                        value={page}
                        onChange={(e) => setPage(Number(e.target.value))}
                    >
                        {months.map((m, i) => (
                            <option key={m} value={i}>
                                {m}
                            </option>
                        ))}
                    </select>
                    <button
                        aria-label="Próximo"
                        disabled={page === 13}
                        onClick={() => setPage((p) => p + 1)}
                    >
                        →
                    </button>
                    <button
                        className="reset"
                        onClick={() => setReset((r) => r + 1)}
                    >
                        ↺ Vista inicial
                    </button>
                </div>
            </div>
            <div className="captionrow">
                <span>↔ Arraste para girar nos eixos X e Y.</span>
                <span>26 artes originais · 12 meses</span>
            </div>
            <noscript>
                <img src={art(26)} alt="Capa do calendário" width="400" />
            </noscript>
        </>
    );
}
