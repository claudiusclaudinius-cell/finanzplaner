-- Ablage für den verschlüsselten Abgleich des Finanzplaners. Der Server sieht nur Kennung, Prüfsumme des Zugriffsschlüssels und verschlüsselte Daten.
create schema if not exists finanzplaner;
revoke all on schema finanzplaner from public, anon, authenticated;
create table finanzplaner.ablage (
  id text primary key check (id ~ '^[0-9a-f]{32}$'),
  token_hash bytea not null,
  version integer not null default 1,
  data text not null check (length(data) <= 4000000),
  updated_at timestamptz not null default now()
);
alter table finanzplaner.ablage enable row level security;
revoke all on finanzplaner.ablage from public, anon, authenticated;

-- null = nicht vorhanden oder falscher Schlüssel; ohne "data", wenn das Gerät schon auf dem neusten Stand ist
create function public.finanzplaner_get(p_id text, p_token text, p_since integer) returns jsonb
language sql stable security definer set search_path = '' as $$
  select case when version = p_since then jsonb_build_object('version', version) else jsonb_build_object('version', version, 'data', data) end
  from finanzplaner.ablage where id = p_id and token_hash = pg_catalog.sha256(pg_catalog.convert_to(p_token, 'UTF8'));
$$;

-- p_base = 0 legt neu an, sonst nur erfolgreich, wenn p_base der neuste Stand ist
create function public.finanzplaner_put(p_id text, p_token text, p_base integer, p_data text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare h bytea := pg_catalog.sha256(pg_catalog.convert_to(p_token, 'UTF8')); v integer;
begin
  if p_token !~ '^[0-9a-f]{64}$' or pg_catalog.length(p_data) > 4000000 then return jsonb_build_object('ok', false); end if;
  if p_base = 0 then
    perform pg_catalog.pg_advisory_xact_lock(7203114);
    if (select pg_catalog.count(*) from finanzplaner.ablage) >= 5 then return jsonb_build_object('ok', false); end if;  -- privat, deshalb wenige Ablagen
    insert into finanzplaner.ablage (id, token_hash, data) values (p_id, h, p_data) on conflict do nothing returning version into v;
  else
    update finanzplaner.ablage set data = p_data, version = version + 1, updated_at = pg_catalog.now() where id = p_id and token_hash = h and version = p_base returning version into v;
  end if;
  return jsonb_build_object('ok', v is not null, 'version', v);
end $$;

create function public.finanzplaner_delete(p_id text, p_token text) returns jsonb
language sql security definer set search_path = '' as $$
  with d as (delete from finanzplaner.ablage where id = p_id and token_hash = pg_catalog.sha256(pg_catalog.convert_to(p_token, 'UTF8')) returning 1)
  select jsonb_build_object('ok', exists (select 1 from d));
$$;

revoke all on function public.finanzplaner_get(text, text, integer), public.finanzplaner_put(text, text, integer, text), public.finanzplaner_delete(text, text) from public, authenticated;
grant execute on function public.finanzplaner_get(text, text, integer), public.finanzplaner_put(text, text, integer, text), public.finanzplaner_delete(text, text) to anon;
