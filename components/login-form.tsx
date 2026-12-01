"use client";
import { useActionState } from "react";
import { signIn } from "@/app/login/actions";
export default function LoginForm() {
    const [{ message }, action, pending] = useActionState(signIn, { message: "" });
    return (
        <form className="form" action={action}>
            <div>
                <label htmlFor="loginEmail">E-mail</label>
                <input
                    id="loginEmail"
                    name="email"
                    type="email"
                    placeholder="seu@email.com"
                    autoComplete="username"
                    required
                />
            </div>
            <div>
                <label htmlFor="password">Senha</label>
                <input
                    id="password"
                    name="password"
                    type="password"
                    placeholder="Sua senha"
                    autoComplete="current-password"
                    required
                />
            </div>
            <button className="backoffice-button backoffice-button--primary" type="submit" disabled={pending}>
                {pending ? "Entrando…" : "Entrar"}
            </button>
            {message && (
                <div className="notice" role="status">
                    {message}
                </div>
            )}
        </form>
    );
}
