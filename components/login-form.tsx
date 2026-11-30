"use client";
import Link from "next/link";
import { useActionState } from "react";
import { signIn } from "@/app/login/actions";
export default function LoginForm() {
    const [{ message }, action, pending] = useActionState(signIn, { message: "" });
    return (
        <>
            <form className="form" action={action}>
                <div>
                    <label htmlFor="loginEmail">E-MAIL</label>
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
                    <label htmlFor="password">SENHA</label>
                    <input
                        id="password"
                        name="password"
                        type="password"
                        placeholder="Sua senha"
                        autoComplete="current-password"
                        required
                    />
                </div>
                <button className="pill" type="submit" disabled={pending}>
                    {pending ? "Entrando…" : "Entrar →"}
                </button>
                {message && (
                    <div className="notice" role="status">
                        {message}
                    </div>
                )}
            </form>
            <Link style={{ marginTop: 30, fontSize: 12 }} href="/">
                ← Voltar para o calendário
            </Link>
        </>
    );
}
