import { money } from "@/lib/campaign";
import type { AdminOrder, RecentOrders } from "@/lib/supabase/orders";

const dateTime = new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "America/Sao_Paulo",
});

const messages = {
    empty: "Nenhum pedido pago ou com pagamento pendente.",
    unavailable: "Não foi possível consultar os pedidos. Recarregue a página para tentar novamente.",
    permission_required: "Esta conta ainda não tem permissão para consultar pedidos no Supabase.",
};

export default function AdminDashboard({ ordersResult }: { ordersResult: RecentOrders }) {
    return (
        <section aria-labelledby="orders-title">
            <h1 id="orders-title" className="backoffice-title">Pedidos recentes</h1>
            <div className="backoffice-order-list">
                {ordersResult.status === "ready" ? (
                    ordersResult.orders.map((order) => (
                        <article className="backoffice-order" key={order.id}>
                            <OrderDetails order={order} />
                        </article>
                    ))
                ) : (
                    <p className="backoffice-order backoffice-order-empty">{messages[ordersResult.status]}</p>
                )}
            </div>
        </section>
    );
}

function OrderDetails({ order }: { order: AdminOrder }) {
    const address = order.delivery_address;
    const paid = order.payment_status === "paid";
    const date = paid ? order.paid_at : order.created_at;

    return (
        <>
            <header>
                <h2>{order.buyer_name}</h2>
                <p className="backoffice-order-total">
                    <span>{paid ? "Total pago" : "Total a pagar"}</span>{money(order.total_cents / 100)}
                </p>
            </header>
            <dl>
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
                    <dt>Pagamento</dt>
                    <dd>{paid ? "Confirmado" : "Pendente"}</dd>
                </div>
                {date && (
                    <div>
                        <dt>{paid ? "Pagamento confirmado em" : "Pedido criado em"}</dt>
                        <dd><time dateTime={date}>{dateTime.format(new Date(date))}</time></dd>
                    </div>
                )}
                {order.pickup_point_name && (
                    <div>
                        <dt>Ponto de retirada</dt>
                        <dd>{order.pickup_point_name}</dd>
                    </div>
                )}
                {address && (
                    <div className="backoffice-order-address">
                        <dt>Endereço de entrega</dt>
                        <dd>{[address.street, address.number, address.complement].filter(Boolean).join(", ")}</dd>
                        <dd>{[
                            [address.city, address.state].filter(Boolean).join(" – "),
                            address.postalCode && `CEP ${address.postalCode.replace(/^(\d{5})(\d{3})$/, "$1-$2")}`,
                        ].filter(Boolean).join(" · ")}</dd>
                    </div>
                )}
                <div className="backoffice-order-reference">
                    <dt>Pedido</dt>
                    <dd>{order.id}</dd>
                </div>
            </dl>
        </>
    );
}
