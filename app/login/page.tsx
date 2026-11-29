import { Header } from "@/components/header";
import LoginForm from "@/components/login-form";
export default function LoginPage() {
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
