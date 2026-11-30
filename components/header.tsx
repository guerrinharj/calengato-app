import Link from "next/link";
import { signOut } from "@/app/login/actions";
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
                        <form action={signOut}>
                            <button className="nav-logout" type="submit">Sair ↗</button>
                        </form>
                    </>
                ) : (
                    <Link href="/">Voltar ao site</Link>
                )}
            </nav>
        </header>
    );
}
