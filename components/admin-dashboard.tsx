"use client";
import { useState } from "react";
import Link from "next/link";
import { signOut } from "@/app/login/actions";
import { campaign, money } from "@/lib/campaign";
type Order = {
    id: string;
    name: string;
    quantity: number;
    payment: "PIX" | "Cartão";
    point: string;
    status: "Pago" | "Pendente" | "Retirado";
};
const initial: Order[] = [
    {
        id: "CG-0085",
        name: "Mariana S.",
        quantity: 2,
        payment: "PIX",
        point: "Centro",
        status: "Pago",
    },
    {
        id: "CG-0084",
        name: "Pedro A.",
        quantity: 1,
        payment: "Cartão",
        point: "Maracanã",
        status: "Pendente",
    },
    {
        id: "CG-0083",
        name: "Júlia M.",
        quantity: 3,
        payment: "PIX",
        point: "Centro",
        status: "Retirado",
    },
    {
        id: "CG-0082",
        name: "Rafael L.",
        quantity: 1,
        payment: "Cartão",
        point: "Zona Sul",
        status: "Pago",
    },
    {
        id: "CG-0081",
        name: "Camila R.",
        quantity: 2,
        payment: "PIX",
        point: "Maracanã",
        status: "Pago",
    },
];
export default function AdminDashboard() {
    const [orders, setOrders] = useState(initial);
    const [query, setQuery] = useState("");
    const [filter, setFilter] = useState("");
    const paid = orders.filter((o) => o.status !== "Pendente");
    const sold = paid.reduce((n, o) => n + o.quantity, 0);
    const toCollect = orders
        .filter((o) => o.status === "Pago")
        .reduce((n, o) => n + o.quantity, 0);
    const filtered = orders.filter(
        (o) =>
            (!filter || o.status === filter) &&
            Object.values(o)
                .join(" ")
                .toLowerCase()
                .includes(query.toLowerCase()),
    );
    function csv() {
        const quote = (s: string | number) =>
            '"' + String(s).replaceAll('"', '""') + '"';
        const rows = [
            [
                "Pedido",
                "Comprador",
                "Quantidade",
                "Total",
                "Pagamento",
                "Ponto",
                "Status",
            ],
            ...filtered.map((o) => [
                o.id,
                o.name,
                o.quantity,
                o.quantity * campaign.price,
                o.payment,
                o.point,
                o.status,
            ]),
        ];
        const url = URL.createObjectURL(
            new Blob(
                ["\ufeff" + rows.map((r) => r.map(quote).join(";")).join("\n")],
                { type: "text/csv;charset=utf-8" },
            ),
        );
        const a = document.createElement("a");
        a.href = url;
        a.download = "calengato-pedidos-demo.csv";
        a.click();
        URL.revokeObjectURL(url);
    }
    return (
        <>
            <div className="adminhead">
                <div>
                    <div className="eyebrow">Administração / Campanha 2027</div>
                    <h1>Visão geral.</h1>
                    <span className="smalltag">
                        Dados fictícios · demonstração
                    </span>
                </div>
                <div className="admin-actions">
                    <Link href="/" className="outline">
                        Ver site ↗
                    </Link>
                    <button onClick={csv} className="pill">
                        Exportar CSV ↓
                    </button>
                    <form action={signOut}>
                        <button className="outline" type="submit">Sair ↗</button>
                    </form>
                </div>
            </div>
            <div className="kpis">
                {[
                    ["Arrecadação bruta", money(sold * campaign.price)],
                    ["Calendários pagos", sold],
                    ["Estoque disponível", campaign.stock - sold],
                    ["A retirar", toCollect],
                ].map(([label, value]) => (
                    <div key={label} className="kpi">
                        <div className="eyebrow muted">{label}</div>
                        <strong>{value}</strong>
                    </div>
                ))}
            </div>
            <div className="adminrow">
                <div className="panel">
                    <h3>Distribuição dos calendários pagos</h3>
                    {["Centro", "Maracanã", "Zona Sul"].map((p) => {
                        const n = paid
                            .filter((o) => o.point === p)
                            .reduce((a, o) => a + o.quantity, 0);
                        return (
                            <div key={p}>
                                <div className="line">
                                    <span>{p}</span>
                                    <b>{n} un.</b>
                                </div>
                                <div className="bar">
                                    <i
                                        style={{
                                            width: `${sold ? (n / sold) * 100 : 0}%`,
                                        }}
                                    />
                                </div>
                            </div>
                        );
                    })}
                </div>
                <div className="panel">
                    <h3>Campanha</h3>
                    <div className="line">
                        <span>Vendidos / tiragem</span>
                        <b>
                            {sold} / {campaign.stock}
                        </b>
                    </div>
                    <div className="bar">
                        <i
                            style={{
                                width: `${(sold / campaign.stock) * 100}%`,
                            }}
                        />
                    </div>
                    <div className="line">
                        <span>Preço unitário (exemplo)</span>
                        <b>{money(campaign.price)}</b>
                    </div>
                    <div className="line" style={{ marginTop: 16 }}>
                        <span>Pagamento</span>
                        <b>Mercado Pago</b>
                    </div>
                    <p className="note">
                        A integração real exibirá os pagamentos confirmados por
                        webhook, taxas e valores líquidos.
                    </p>
                </div>
            </div>
            <div className="panel">
                <h3>Pedidos recentes</h3>
                <div className="filterbar">
                    <input
                        aria-label="Buscar pedidos"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Buscar nome ou pedido…"
                    />
                    <select
                        aria-label="Status"
                        value={filter}
                        onChange={(e) => setFilter(e.target.value)}
                    >
                        <option value="">Todos os status</option>
                        <option>Pago</option>
                        <option>Pendente</option>
                        <option>Retirado</option>
                    </select>
                </div>
                <div className="tablewrap">
                    <table>
                        <thead>
                            <tr>
                                {[
                                    "Pedido",
                                    "Comprador",
                                    "Qtde.",
                                    "Total",
                                    "Pagamento",
                                    "Ponto",
                                    "Status",
                                    "Ação",
                                ].map((t) => (
                                    <th key={t}>{t}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {filtered.length ? (
                                filtered.map((o) => (
                                    <tr key={o.id}>
                                        <td>{o.id}</td>
                                        <td>{o.name}</td>
                                        <td>{o.quantity}</td>
                                        <td>
                                            {money(o.quantity * campaign.price)}
                                        </td>
                                        <td>{o.payment}</td>
                                        <td>{o.point}</td>
                                        <td>
                                            <span
                                                className={`status ${o.status === "Pendente" ? "pending" : o.status === "Retirado" ? "collected" : ""}`}
                                            >
                                                {o.status}
                                            </span>
                                        </td>
                                        <td>
                                            {o.status === "Pago" ? (
                                                <button
                                                    onClick={() =>
                                                        setOrders((xs) =>
                                                            xs.map((x) =>
                                                                x.id === o.id
                                                                    ? {
                                                                          ...x,
                                                                          status: "Retirado",
                                                                      }
                                                                    : x,
                                                            ),
                                                        )
                                                    }
                                                >
                                                    Confirmar retirada
                                                </button>
                                            ) : (
                                                "—"
                                            )}
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan={8}>
                                        Nenhum pedido encontrado.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
                <p className="preview-note">
                    Dados de exemplo em memória; as alterações são reiniciadas
                    ao recarregar. Não há acesso a dados reais.
                </p>
            </div>
        </>
    );
}
