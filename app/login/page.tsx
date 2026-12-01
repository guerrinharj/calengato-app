import "../backoffice.css";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import LoginForm from "@/components/login-form";
import { art } from "@/lib/campaign";
import { getAdminUser } from "@/lib/supabase/admin";

export default async function LoginPage() {
    if (await getAdminUser()) redirect("/admin");

    return (
        <main className="backoffice">
            <header className="backoffice-header">
                <span className="backoffice-brand">Calengato</span>
                <Link className="backoffice-link" href="/">Voltar ao calendário ↗</Link>
            </header>
            <div className="backoffice-login-layout">
                <section className="backoffice-login-content" aria-labelledby="login-title">
                    <h1 id="login-title" className="backoffice-title">Entrar no painel</h1>
                    <p>Entre para acompanhar os pedidos da campanha.</p>
                    <LoginForm />
                </section>
                <div className="backoffice-login-art">
                    <Image src={art(1)} alt="" width={969} height={685}
                        sizes="(max-width: 720px) 90vw, 40vw" />
                </div>
            </div>
        </main>
    );
}
