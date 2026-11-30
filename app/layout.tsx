import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

const ogg = localFont({
    src: "./fonts/Ogg/Ogg-MediumItalic.ttf",
    variable: "--font-ogg",
    weight: "500",
    style: "italic",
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
