import { redirect } from "next/navigation";
import { Header } from "@/components/header";
import LoginForm from "@/components/login-form";
import { getAdminUser } from "@/lib/supabase/admin";

export default async function LoginPage() {
    if (await getAdminUser()) redirect("/admin");

    return (
        <>
            <Header area="login" />
            <main className="login">
                <div className="loginart" aria-hidden="true" />
                <div className="loginpanel">
                    <div className="eyebrow">Área restrita / Calengato</div>
                    <h1>Bem-vinda.</h1>
                    <p className="muted">
                        Entre para acompanhar os pedidos e a arrecadação da
                        campanha.
                    </p>
                    <LoginForm />
                </div>
            </main>
        </>
    );
}
