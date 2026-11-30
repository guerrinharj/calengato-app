begin;

insert into public.orders (
    id, buyer_name, buyer_email, buyer_whatsapp, quantity,
    unit_price_cents, total_cents, payment_status, created_at, paid_at
) values (
    '937ac619-c71e-4e99-bbca-ef4e02de2a2c', 'Comprador de teste',
    'comprador@example.test', '00000000000', 2, 5000, 10000, 'paid', now(), now()
);

set local role anon;
do $$
begin
    begin
        perform id from public.orders;
        raise exception 'Anonymous role can read orders';
    exception when insufficient_privilege then
        null;
    end;
end $$;

set local role authenticated;
set local request.jwt.claims = '{"role":"authenticated","user_metadata":{"calengato_orders_admin":true}}';
do $$
begin
    if exists (select 1 from public.orders) then
        raise exception 'Ordinary account can read orders';
    end if;
end $$;

set local request.jwt.claims = '{"role":"authenticated","app_metadata":{"calengato_orders_admin":true}}';
do $$
begin
    if not exists (
        select 1 from public.orders where id = '937ac619-c71e-4e99-bbca-ef4e02de2a2c'
    ) then
        raise exception 'Order administrator cannot read a paid order';
    end if;

    begin
        update public.orders set buyer_name = 'Alteração';
        raise exception 'Order administrator can update orders through the Data API';
    exception when insufficient_privilege then
        null;
    end;
end $$;

rollback;
