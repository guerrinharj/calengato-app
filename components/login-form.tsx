"use client";
import Link from "next/link";
import { useState, type FormEvent } from "react";
export default function LoginForm() {
    const [message, setMessage] = useState("");
    function submit(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setMessage(
            "Autenticação ainda não configurada. Utilize a demonstração do painel, sem inserir credenciais reais.",
        );
    }
    return (
        <>
            <form className="form" onSubmit={submit}>
                <div>
                    <label htmlFor="loginEmail">E-MAIL</label>
                    <input
                        id="loginEmail"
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
                        type="password"
                        placeholder="Sua senha"
                        autoComplete="current-password"
                        required
                    />
                </div>
                <button className="pill">Entrar →</button>
                <Link className="outline" href="/admin">
                    Explorar painel demonstrativo
                </Link>
                <div className="note">
                    Autenticação pendente. Não use senhas reais.
                </div>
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
