import Link from "next/link";
import OrderDeliveryForm from "./order-delivery-form";
import { money } from "@/lib/campaign";
import type { AdminOrder, PaymentList, PaymentSummary, RecentOrders } from "@/lib/supabase/orders";

const dateTime = new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "America/Sao_Paulo",
});

const messages = {
    empty: "Nenhum pedido pago aguardando entrega.",
    unavailable: "Não foi possível consultar os pedidos. Recarregue a página para tentar novamente.",
    permission_required: "Esta conta ainda não tem permissão para consultar pedidos no Supabase.",
};

export default function AdminDashboard({ ordersResult, pendingResult, expiredResult, delivered, page }: {
    ordersResult: RecentOrders;
    pendingResult: PaymentList | null;
    expiredResult: PaymentList | null;
    delivered: boolean;
    page: number;
}) {
    const view = delivered ? "/admin?pedidos=entregues" : "/admin";
    const pageHref = (number: number) => `${view}${delivered ? "&" : "?"}pagina=${number}`;
    const hasMore = ordersResult.status === "ready" && ordersResult.hasMore;

    return (
        <div>
            <nav className="backoffice-actions" aria-label="Listas de pedidos">
                <Link href="/admin" className="backoffice-link" aria-current={!delivered ? "page" : undefined}>Pedidos</Link>
                <Link href="/admin?pedidos=entregues" className="backoffice-link" aria-current={delivered ? "page" : undefined}>Entregues</Link>
            </nav>
            <section aria-labelledby="orders-title">
                <h1 id="orders-title" className="backoffice-title">{delivered ? "Pedidos entregues" : "Pedidos pagos"}</h1>
                <div className="backoffice-order-list">
                    {ordersResult.status === "ready" ? (
                        ordersResult.orders.map((order) => (
                            <article className="backoffice-order" key={order.id}>
                                <OrderDetails order={order} />
                                <OrderDeliveryForm orderId={order.id} delivered={delivered} />
                            </article>
                        ))
                    ) : (
                        <p className="backoffice-order backoffice-order-empty">{delivered && ordersResult.status === "empty" ? "Nenhum pedido entregue nesta página." : messages[ordersResult.status]}</p>
                    )}
                </div>
                {(page > 1 || hasMore) && (
                    <nav className="backoffice-actions backoffice-order-action" aria-label="Paginação de pedidos">
                        {page > 1 && <Link href={pageHref(page - 1)} className="backoffice-link">Anteriores</Link>}
                        {hasMore && <Link href={pageHref(page + 1)} className="backoffice-link">Próximos</Link>}
                    </nav>
                )}
            </section>
            {pendingResult && <PaymentSection result={pendingResult} kind="pending" />}
            {expiredResult && <PaymentSection result={expiredResult} kind="expired" />}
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
                    <span>{order.payment_status === "paid" ? "Total pago" : "Valor do pedido"}</span>{money(order.total_cents / 100)}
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
                    <dd>{order.payment_status === "paid" ? "Confirmado" : order.payment_status === "refunded" ? "Reembolsado" : "Contestado"}</dd>
                </div>
                <div>
                    <dt>Pagamento confirmado em</dt>
                    <dd><time dateTime={order.paid_at}>{dateTime.format(new Date(order.paid_at))}</time></dd>
                </div>
                <div>
                    <dt>Entrega</dt>
                    <dd>{order.delivered_at ? "Entregue" : "Não entregue"}</dd>
                    {order.delivered_at && (
                        <dd><time dateTime={order.delivered_at}>{dateTime.format(new Date(order.delivered_at))}</time></dd>
                    )}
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
