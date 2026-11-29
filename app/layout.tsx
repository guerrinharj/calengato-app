import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
    title: "Calengato 2027",
    description:
        "Um calendário independente em apoio às protetoras de colônias de gatos.",
};
export default function RootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <html lang="pt-BR">
            <body>{children}</body>
        </html>
    );
}
