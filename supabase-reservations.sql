create table if not exists public.tea_talk_events (
  id text primary key,
  title text not null,
  capacity integer not null check (capacity > 0)
);

create table if not exists public.tea_talk_reservations (
  id bigint generated always as identity primary key,
  event_id text not null references public.tea_talk_events (id),
  name text not null check (length(trim(name)) between 1 and 120),
  phone text not null,
  phone_normalized text generated always as (regexp_replace(phone, '[^0-9]', '', 'g')) stored,
  created_at timestamptz not null default now(),
  constraint tea_talk_reservations_phone_length check (length(phone_normalized) between 7 and 15),
  constraint tea_talk_reservations_event_phone_unique unique (event_id, phone_normalized)
);

alter table public.tea_talk_events enable row level security;
alter table public.tea_talk_reservations enable row level security;
grant select on public.tea_talk_events, public.tea_talk_reservations to service_role;

insert into public.tea_talk_events (id, title, capacity)
values ('you-talk-but-do-you-communicate', 'YOU TALK. BUT DO YOU COMMUNICATE', 30)
on conflict (id) do nothing;

create or replace function public.reserve_tea_talk_spot(
  p_event_id text,
  p_name text,
  p_phone text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  event_capacity integer;
  attendee_count integer;
  normalized_phone text;
begin
  select event_row.capacity
    into event_capacity
    from public.tea_talk_events as event_row
    where event_row.id = p_event_id
    for update;

  if not found then
    return jsonb_build_object('status', 'not_found');
  end if;

  normalized_phone := regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g');
  if length(normalized_phone) < 7 or length(normalized_phone) > 15
    or length(trim(coalesce(p_name, ''))) < 1
    or length(trim(p_name)) > 120 then
    return jsonb_build_object('status', 'invalid');
  end if;

  if exists (
    select 1
      from public.tea_talk_reservations as reservation
      where reservation.event_id = p_event_id
        and reservation.phone_normalized = normalized_phone
  ) then
    select count(*)::integer
      into attendee_count
      from public.tea_talk_reservations as reservation
      where reservation.event_id = p_event_id;
    return jsonb_build_object(
      'status', 'duplicate',
      'attendee_count', attendee_count,
      'capacity', event_capacity
    );
  end if;

  select count(*)::integer
    into attendee_count
    from public.tea_talk_reservations as reservation
    where reservation.event_id = p_event_id;

  if attendee_count >= event_capacity then
    return jsonb_build_object(
      'status', 'full',
      'attendee_count', attendee_count,
      'capacity', event_capacity
    );
  end if;

  insert into public.tea_talk_reservations (event_id, name, phone)
  values (p_event_id, trim(p_name), trim(p_phone));

  return jsonb_build_object(
    'status', 'registered',
    'attendee_count', attendee_count + 1,
    'capacity', event_capacity
  );
end;
$$;

revoke all on function public.reserve_tea_talk_spot(text, text, text) from public, anon, authenticated;
grant execute on function public.reserve_tea_talk_spot(text, text, text) to service_role;
