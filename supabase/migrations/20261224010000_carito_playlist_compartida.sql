-- Carito Music, 2026-12-24: compartir una playlist como tarjeta (carátulas, nombre y quién la manda) que al tocarla abre Carito.
-- La app guarda aquí la playlist y su imagen y recibe un código al azar; el enlace solo lleva ese código (khoopper.com/carito/p/<código>).
-- Se borra al año. Solo comparte quien tiene licencia (teléfono, PC, miembro de un plan) o el dueño; abrirla solo pide el código.
-- Dónde va: copiada a supabase/migrations/ del repositorio del sitio; en producción SOLO con el visto bueno del dueño.

create table public.carito_shared_playlists (
  code       text primary key,
  by_hash    text not null,
  playlist   jsonb not null,
  cover      bytea not null,
  created_at timestamptz not null default now()
);
create index carito_shared_playlists_by_idx on public.carito_shared_playlists (by_hash, created_at);
alter table public.carito_shared_playlists enable row level security;
revoke all on public.carito_shared_playlists from public, anon, authenticated;

create function public.carito_share_playlist(p_token text, p_playlist jsonb, p_cover text) returns text
language plpgsql volatile security definer set search_path = public, extensions
as $$
declare
  v_hash  text := public.carito_sha256(coalesce(p_token, ''));
  v_cover bytea;
  v_code  text;
begin
  if (public.carito_family_holder(p_token)).id is null and (public.carito_family_member(p_token)).id is null
     and not public.carito_owner_check(p_token) then
    raise exception 'unknown_licence' using errcode = 'P0002';
  end if;
  if jsonb_typeof(p_playlist) is distinct from 'object' or jsonb_typeof(p_playlist->'songs') is distinct from 'array'
     or coalesce(p_playlist->>'name', '') = '' then
    raise exception 'bad_playlist' using errcode = '22023';
  end if;
  if octet_length(p_playlist::text) > 1000000 or octet_length(coalesce(p_cover, '')) > 600000 then
    raise exception 'too_large' using errcode = '54000';
  end if;
  v_cover := decode(coalesce(p_cover, ''), 'base64');
  if substring(v_cover from 1 for 3) is distinct from '\xffd8ff'::bytea then raise exception 'bad_cover' using errcode = '22023'; end if;

  delete from public.carito_shared_playlists where created_at < now() - interval '1 year';
  -- La misma playlist otra vez: el mismo enlace.
  update public.carito_shared_playlists set created_at = now(), cover = v_cover where by_hash = v_hash and playlist = p_playlist returning code into v_code;
  if v_code is not null then return v_code; end if;
  if (select count(*) from public.carito_shared_playlists where by_hash = v_hash and created_at > now() - interval '1 hour') >= 60 then
    raise exception 'too_many' using errcode = '54000';
  end if;
  v_code := translate(encode(gen_random_bytes(9), 'base64'), '+/', '-_');
  insert into public.carito_shared_playlists (code, by_hash, playlist, cover) values (v_code, v_hash, p_playlist, v_cover);
  return v_code;
end;
$$;

create function public.carito_shared_playlist(p_code text) returns jsonb
language sql stable security definer set search_path = public
as $$ select playlist from public.carito_shared_playlists where code = p_code $$;

create function public.carito_shared_cover(p_code text) returns text
language sql stable security definer set search_path = public
as $$ select translate(encode(cover, 'base64'), E'\n', '') from public.carito_shared_playlists where code = p_code $$;

revoke execute on function public.carito_share_playlist(text, jsonb, text) from public;
revoke execute on function public.carito_shared_playlist(text) from public;
revoke execute on function public.carito_shared_cover(text) from public;
grant execute on function public.carito_share_playlist(text, jsonb, text) to anon, authenticated;
grant execute on function public.carito_shared_playlist(text) to anon, authenticated;
grant execute on function public.carito_shared_cover(text) to anon, authenticated;
