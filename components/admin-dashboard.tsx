import Link from "next/link";
import { signOut } from "@/app/login/actions";
import { money } from "@/lib/campaign";
import type { PaidOrder, RecentPaidOrders } from "@/lib/supabase/orders";

const dateTime = new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "America/Sao_Paulo",
});

const messages = {
    empty: "Nenhum pedido pago registrado até agora.",
    unavailable: "Não foi possível consultar os pedidos. Recarregue a página para tentar novamente.",
    permission_required: "Esta conta ainda não tem permissão para consultar pedidos no Supabase.",
};

export default function AdminDashboard({ ordersResult }: { ordersResult: RecentPaidOrders }) {
    return (
        <>
            <section aria-labelledby="orders-title">
                <h1 id="orders-title">Pedidos</h1>
                {ordersResult.status === "ready" ? (
                    ordersResult.orders.map((order) => (
                        <article className="panel order-card" key={order.id}>
                            <OrderDetails order={order} />
                        </article>
                    ))
                ) : (
                    <p className="panel order-card muted">{messages[ordersResult.status]}</p>
                )}
            </section>

            <div className="admin-actions">
                <Link href="/" className="outline">Ver site ↗</Link>
                <form action={signOut}>
                    <button className="outline" type="submit">Sair ↗</button>
                </form>
            </div>
        </>
    );
}

function OrderDetails({ order }: { order: PaidOrder }) {
    return (
        <>
            <h2>{order.buyer_name}</h2>
            <dl className="order-card-details">
                <div>
                    <dt>E-mail</dt>
                    <dd>{order.buyer_email}</dd>
                </div>
                <div>
                    <dt>WhatsApp</dt>
                    <dd>{order.buyer_whatsapp}</dd>
                </div>
                <div>
                    <dt>Quantidade</dt>
                    <dd>{order.quantity}</dd>
                </div>
                <div>
                    <dt>Total pago</dt>
                    <dd>{money(order.total_cents / 100)}</dd>
                </div>
                <div>
                    <dt>Pagamento confirmado em</dt>
                    <dd><time dateTime={order.paid_at}>{dateTime.format(new Date(order.paid_at))}</time></dd>
                </div>
                {order.pickup_point_name && (
                    <div>
                        <dt>Ponto de retirada</dt>
                        <dd>{order.pickup_point_name}</dd>
                    </div>
                )}
                <div>
                    <dt>Pedido</dt>
                    <dd>{order.id}</dd>
                </div>
            </dl>
        </>
    );
}
