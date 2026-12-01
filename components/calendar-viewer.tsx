"use client";
import dynamic from "next/dynamic";
import { useCallback, useState, type Dispatch, type SetStateAction } from "react";
import { art, months } from "@/lib/campaign";
const CalendarScene = dynamic(() => import("./calendar-scene"), {
    ssr: false,
    loading: () => <div className="scene-loading">Carregando calendário…</div>,
});
export default function CalendarViewer({
    page,
    setPage,
}: {
    page: number;
    setPage: Dispatch<SetStateAction<number>>;
}) {
    const [reset, setReset] = useState(0);
    const nextPage = useCallback(() => {
        setPage((current) => Math.min(current + 1, months.length - 1));
    }, [setPage]);
    const previousPage = useCallback(() => {
        setPage((current) => Math.max(current - 1, 0));
    }, [setPage]);
    return (
        <>
            <div className="viewer">
                <div className="controls">
                    <button
                        aria-label="Anterior"
                        disabled={page === 0}
                        onClick={previousPage}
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
                        disabled={page === months.length - 1}
                        onClick={nextPage}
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
                <div className="stage three-stage">
                    <CalendarScene
                        page={page}
                        reset={reset}
                        onNext={nextPage}
                        onPrevious={previousPage}
                    />
                </div>
            </div>
            <noscript>
                <div className="noscript-calendar">
                    <img src={art(1)} alt="Fotografia de janeiro" />
                    <img src={art(2)} alt="Datas de janeiro" />
                </div>
            </noscript>
        </>
    );
}
