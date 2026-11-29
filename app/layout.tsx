import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

const montiac = localFont({
    src: "./fonts/Montiac/Montiac-Italic.ttf",
    variable: "--font-montiac",
    weight: "400",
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
        <html lang="pt-BR" className={montiac.variable}>
            <body>{children}</body>
        </html>
    );
}
