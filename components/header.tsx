import Link from "next/link";
export function Header({ area }: { area: "login" | "admin" }) {
    return (
        <header>
            <Link href="/" className="brand">
                Calengato ✧<small>2027</small>
            </Link>
            <nav className="nav" aria-label="Navegação principal">
                {area === "admin" ? (
                    <>
                        <Link href="/">Site</Link>
                        <Link href="/login">Sair ↗</Link>
                    </>
                ) : (
                    <Link href="/">Voltar ao site</Link>
                )}
            </nav>
        </header>
    );
}
