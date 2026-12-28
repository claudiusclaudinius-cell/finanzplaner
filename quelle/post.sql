-- Postfach für Buchungen aus Bankmails, ergänzt server.sql. Das Skript im Mailkonto kann nur einwerfen, lesen und leeren kann nur die App.
-- Der Server sieht Kennungen, Prüfsummen der Schlüssel, Zeitpunkte und verschlüsselte Mails.
create table finanzplaner.postfach (
  id text primary key check (id ~ '^[0-9a-f]{32}$'),
  ablage text not null unique references finanzplaner.ablage (id) on delete cascade,
  token_hash bytea not null,
  seen_at timestamptz
);
create table finanzplaner.post (
  fach text not null references finanzplaner.postfach (id) on delete cascade,
  id text not null check (id ~ '^[0-9a-f]{32}$'),
  data text not null check (length(data) <= 20000),
  at timestamptz not null default now(),
  primary key (fach, id)
);
alter table finanzplaner.postfach enable row level security;
alter table finanzplaner.post enable row level security;
revoke all on finanzplaner.postfach, finanzplaner.post from public, anon, authenticated;

-- Postfach zur eigenen Ablage öffnen
create function public.finanzplaner_post_open(p_id text, p_token text, p_box text, p_write text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if p_write !~ '^[0-9a-f]{64}$' or not exists (select 1 from finanzplaner.ablage where id = p_id and token_hash = pg_catalog.sha256(pg_catalog.convert_to(p_token, 'UTF8'))) then return jsonb_build_object('ok', false); end if;
  insert into finanzplaner.postfach (id, ablage, token_hash) values (p_box, p_id, pg_catalog.sha256(pg_catalog.convert_to(p_write, 'UTF8'))) on conflict do nothing;
  return jsonb_build_object('ok', exists (select 1 from finanzplaner.postfach where id = p_box and ablage = p_id));
end $$;

-- Vom Skript aufgerufen, auch ohne neue Mails: p_items = [{"id": ..., "data": ...}]
create function public.finanzplaner_post_put(p_box text, p_write text, p_items jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  update finanzplaner.postfach set seen_at = pg_catalog.now() where id = p_box and token_hash = pg_catalog.sha256(pg_catalog.convert_to(p_write, 'UTF8'));
  if not found then return jsonb_build_object('ok', false); end if;                      -- die Zeile ist jetzt gesperrt, gleichzeitige Aufrufe warten
  if pg_catalog.jsonb_typeof(p_items) <> 'array' or pg_catalog.jsonb_array_length(p_items) > 100
    or (select pg_catalog.count(*) from finanzplaner.post where fach = p_box) + pg_catalog.jsonb_array_length(p_items) > 2000 then return jsonb_build_object('ok', false, 'full', true); end if;
  insert into finanzplaner.post (fach, id, data) select p_box, x ->> 'id', x ->> 'data' from pg_catalog.jsonb_array_elements(p_items) x on conflict do nothing;
  return jsonb_build_object('ok', true);
end $$;

-- null = falscher Schlüssel; open = false, wenn kein Postfach besteht
create function public.finanzplaner_post_get(p_id text, p_token text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('open', f.id is not null, 'seen', f.seen_at,
    'items', coalesce((select pg_catalog.jsonb_agg(jsonb_build_object('id', p.id, 'data', p.data) order by p.id) from finanzplaner.post p where p.fach = f.id), '[]'::jsonb))
  from finanzplaner.ablage a left join finanzplaner.postfach f on f.ablage = a.id
  where a.id = p_id and a.token_hash = pg_catalog.sha256(pg_catalog.convert_to(p_token, 'UTF8'));
$$;

-- Übernommene Mails löschen. p_close schliesst das ganze Postfach.
create function public.finanzplaner_post_done(p_id text, p_token text, p_ids jsonb, p_close boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare f text;
begin
  select b.id into f from finanzplaner.postfach b join finanzplaner.ablage a on a.id = b.ablage where a.id = p_id and a.token_hash = pg_catalog.sha256(pg_catalog.convert_to(p_token, 'UTF8'));
  if f is null then return jsonb_build_object('ok', false); end if;
  if p_close then delete from finanzplaner.postfach where id = f;
  else delete from finanzplaner.post where fach = f and id in (select pg_catalog.jsonb_array_elements_text(p_ids)); end if;
  return jsonb_build_object('ok', true);
end $$;

revoke all on function public.finanzplaner_post_open(text, text, text, text), public.finanzplaner_post_put(text, text, jsonb), public.finanzplaner_post_get(text, text), public.finanzplaner_post_done(text, text, jsonb, boolean) from public, authenticated;
grant execute on function public.finanzplaner_post_open(text, text, text, text), public.finanzplaner_post_put(text, text, jsonb), public.finanzplaner_post_get(text, text), public.finanzplaner_post_done(text, text, jsonb, boolean) to anon;
