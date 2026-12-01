"use client";
import dynamic from "next/dynamic";
import { useCallback, type Dispatch, type SetStateAction } from "react";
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
    const nextPage = useCallback(() => {
        setPage((current) => Math.min(current + 1, months.length - 1));
    }, [setPage]);
    const previousPage = useCallback(() => {
        setPage((current) => Math.max(current - 1, 0));
    }, [setPage]);
    return (
        <>
            <div className="viewer">
                <div className="stage three-stage">
                    <CalendarScene
                        page={page}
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
