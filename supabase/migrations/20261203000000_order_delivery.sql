begin;

alter table public.orders
    add column delivered_at timestamptz,
    add column delivered_by uuid,
    add constraint orders_delivery_details_match check (
        (delivered_at is null) = (delivered_by is null)
    );

create index orders_delivered_idx on public.orders (delivered_at desc, id desc)
    where delivered_at is not null;

create function public.set_calendar_order_delivery(order_id uuid, administrator_id uuid, delivered boolean)
returns boolean
language sql
set search_path = ''
as $$
    with updated as (
        update public.orders
        set delivered_at = case when delivered then now() end,
            delivered_by = case when delivered then administrator_id end
        where id = order_id
            and administrator_id is not null
            and (
                (delivered and payment_status = 'paid' and delivered_at is null)
                or (not delivered and delivered_at is not null)
            )
        returning id
    )
    select exists (select 1 from updated);
$$;

revoke all on function public.set_calendar_order_delivery(uuid, uuid, boolean)
    from public, anon, authenticated;
grant execute on function public.set_calendar_order_delivery(uuid, uuid, boolean) to service_role;

commit;
