import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

const ogg = localFont({
    src: [
        { path: "./fonts/Ogg/Ogg-MediumItalic.ttf", weight: "500", style: "italic" },
        { path: "./fonts/Ogg/Ogg-Medium.ttf", weight: "500", style: "normal" },
    ],
    variable: "--font-ogg",
    display: "swap",
});

export const metadata: Metadata = {
    title: "Calengato",
    description:
        "Um calendário independente em apoio às protetoras de colônias de gatos.",
};
export default function RootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <html lang="pt-BR" className={ogg.variable}>
            <body>{children}</body>
        </html>
    );
}
