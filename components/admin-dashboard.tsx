import { money } from "@/lib/campaign";
import type { AdminOrder, PaymentList, PaymentSummary, RecentOrders } from "@/lib/supabase/orders";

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

export default function AdminDashboard({ ordersResult, pendingResult, expiredResult }: {
    ordersResult: RecentOrders;
    pendingResult: PaymentList;
    expiredResult: PaymentList;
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
            <PaymentSection result={pendingResult} kind="pending" />
            <PaymentSection result={expiredResult} kind="expired" />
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

const paymentSections = {
    pending: { title: "Pagamentos pendentes", empty: "Nenhum pagamento pendente." },
    expired: { title: "Pedidos expirados", empty: "Nenhum pedido expirado." },
};

function PaymentSection({ result, kind }: { result: PaymentList; kind: keyof typeof paymentSections }) {
    if (result.status === "permission_required") return null;
    const { title, empty } = paymentSections[kind];
    const headingId = `${kind}-payments-title`;

    return (
        <section className="backoffice-payment-list-section" aria-labelledby={headingId}>
            <h2 id={headingId} className="backoffice-title">{title}</h2>
            <div className="backoffice-order-list">
                {result.status === "ready" ? result.payments.map((payment) => (
                    <PaymentCard key={payment.id} payment={payment} expired={kind === "expired"} />
                )) : (
                    <p className="backoffice-order backoffice-order-empty">
                        {result.status === "empty" ? empty : messages.unavailable}
                    </p>
                )}
            </div>
        </section>
    );
}

function PaymentCard({ payment, expired }: { payment: PaymentSummary; expired: boolean }) {
    return (
        <article className="backoffice-order">
            <header>
                <h3>{payment.buyer_name}</h3>
                <p className="backoffice-order-total">
                    <span>{expired ? "Valor do pedido" : "Valor da tentativa"}</span>{money(payment.total_cents / 100)}
                </p>
            </header>
            <dl>
                <div>
                    <dt>Pagamento</dt>
                    <dd>{payment.payment_review ? "Em revisão" : expired ? "Expirado" :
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
                {expired && payment.reservation_expires_at && (
                    <div>
                        <dt>Fim da reserva</dt>
                        <dd><time dateTime={payment.reservation_expires_at}>
                            {dateTime.format(new Date(payment.reservation_expires_at))}
                        </time></dd>
                    </div>
                )}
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
