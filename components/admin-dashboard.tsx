import { money } from "@/lib/campaign";
import type { AdminOrder, PendingPayment, RecentOrders, getPendingPayments } from "@/lib/supabase/orders";

const dateTime = new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "America/Sao_Paulo",
});

const messages = {
    empty: "Nenhum pedido com pagamento confirmado.",
    unavailable: "Não foi possível consultar os pedidos. Recarregue a página para tentar novamente.",
    permission_required: "Esta conta ainda não tem permissão para consultar pedidos no Supabase.",
};

export default function AdminDashboard({ ordersResult, pendingResult }: {
    ordersResult: RecentOrders;
    pendingResult: Awaited<ReturnType<typeof getPendingPayments>>;
}) {
    return (
        <div>
            <section aria-labelledby="orders-title">
                <h1 id="orders-title" className="backoffice-title">Pedidos pagos</h1>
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
            {pendingResult.status !== "permission_required" && (
                <section className="backoffice-pending-payments" aria-labelledby="pending-payments-title">
                    <h2 id="pending-payments-title" className="backoffice-title">Pagamentos pendentes</h2>
                    <div className="backoffice-order-list">
                        {pendingResult.status === "ready" ? pendingResult.payments.map((payment) => (
                            <PendingPaymentCard key={payment.id} payment={payment} />
                        )) : (
                            <p className="backoffice-order backoffice-order-empty">
                                {pendingResult.status === "empty" ? "Nenhum pagamento pendente." :
                                    "Não foi possível consultar os pagamentos pendentes."}
                            </p>
                        )}
                    </div>
                </section>
            )}
        </div>
    );
}

function OrderDetails({ order }: { order: AdminOrder }) {
    const address = order.delivery_address;

    return (
        <>
            <header>
                <h2>{order.buyer_name}</h2>
                <p className="backoffice-order-total">
                    <span>Total pago</span>{money(order.total_cents / 100)}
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
                    <dd>Confirmado</dd>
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

function PendingPaymentCard({ payment }: { payment: PendingPayment }) {
    return (
        <article className="backoffice-order">
            <header>
                <h3>{payment.buyer_name}</h3>
                <p className="backoffice-order-total">
                    <span>Valor da tentativa</span>{money(payment.total_cents / 100)}
                </p>
            </header>
            <dl>
                <div>
                    <dt>Pagamento</dt>
                    <dd>{payment.payment_review ? "Em revisão" :
                        payment.mercado_pago_id ? "Aguardando confirmação" : "Sem transação vinculada"}</dd>
                </div>
                <div>
                    <dt>Quantidade</dt>
                    <dd>{payment.quantity}</dd>
                </div>
                <div>
                    <dt>Iniciado em</dt>
                    <dd><time dateTime={payment.created_at}>{dateTime.format(new Date(payment.created_at))}</time></dd>
                </div>
                {payment.mercado_pago_id && (
                    <div>
                        <dt>ID no Mercado Pago</dt>
                        <dd>{payment.mercado_pago_id}</dd>
                    </div>
                )}
                <div className="backoffice-order-reference">
                    <dt>Referência</dt>
                    <dd>{payment.id}</dd>
                </div>
            </dl>
        </article>
    );
}
