import Link from "next/link";
export function Header({
    area = "home",
}: {
    area?: "home" | "login" | "admin";
}) {
    return (
        <header>
            <Link href="/" className="brand">
                Calengato ✧<small>2027</small>
            </Link>
            <nav className="nav" aria-label="Navegação principal">
                {area === "home" ? (
                    <>
                        <a className="hide" href="#projeto">
                            O projeto
                        </a>
                        <Link href="/login">Login</Link>
                        <a className="pill" href="#comprar">
                            Comprar ↗
                        </a>
                    </>
                ) : area === "admin" ? (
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
