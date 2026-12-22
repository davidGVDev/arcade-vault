-- SPEC 11: cuentas de usuario y puntuaciones ligadas a ellas.

create table public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  username   text not null unique
             check (username ~ '^[A-Z0-9_]{3,10}$' and username <> 'INVITADO'),
  created_at timestamptz not null default now()
);

alter table public.scores
  add column user_id uuid references public.profiles (id) on delete set null;

create index scores_user_id_idx on public.scores (user_id);

-- Permisos: solo se pueden leer "id" y "username". Las filas las crea un trigger.
alter table public.profiles enable row level security;

revoke all on table public.profiles from anon, authenticated;
grant select (id, username) on table public.profiles to anon, authenticated;

create policy "Lectura pública de perfiles"
  on public.profiles for select
  to anon, authenticated
  using (true);

-- Crea el perfil de cada cuenta nueva. Si falla, falla el registro.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  base      text;
  candidate text;
  suffix    integer := 1;
begin
  -- Google y GitHub: se deriva del nombre del proveedor, nunca del correo.
  if new.raw_app_meta_data ->> 'provider' in ('google', 'github') then
    base := coalesce(
      nullif(new.raw_user_meta_data ->> 'user_name', ''),
      nullif(new.raw_user_meta_data ->> 'full_name', ''),
      nullif(new.raw_user_meta_data ->> 'name', ''),
      ''
    );
    -- NFD separa las tildes de la letra y el filtro las descarta.
    base := left(
      upper(regexp_replace(normalize(base, NFD), '[^A-Za-z0-9_]', '', 'g')),
      10
    );
    if char_length(base) < 3 then
      base := 'JUGADOR';
    end if;

    candidate := base;
    loop
      if candidate <> 'INVITADO' then
        insert into public.profiles (id, username)
        values (new.id, candidate)
        on conflict (username) do nothing;
        exit when found;
      end if;
      suffix := suffix + 1;
      candidate := left(base, 10 - char_length(suffix::text)) || suffix::text;
    end loop;
  else
    -- Correo: el usuario lo elige la persona. Las restricciones de la tabla
    -- rechazan si falta, no es válido o está ocupado.
    insert into public.profiles (id, username)
    values (new.id, upper(new.raw_user_meta_data ->> 'username'));
  end if;

  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Con sesión, la puntuación se firma con la cuenta, envíe lo que envíe el cliente.
create function public.set_score_owner()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  account_name text;
begin
  if auth.uid() is not null then
    select p.username into account_name
    from public.profiles p
    where p.id = auth.uid();

    if found then
      new.user_id := auth.uid();
      new.name := account_name;
    end if;
  end if;

  return new;
end;
$$;

revoke execute on function public.set_score_owner() from public, anon, authenticated;

create trigger set_score_owner
  before insert on public.scores
  for each row execute function public.set_score_owner();

-- Los invitados no pueden usar el nombre de una cuenta.
drop policy "Inserción de puntuaciones en juegos con ranking" on public.scores;

create policy "Inserción de puntuaciones en juegos con ranking"
  on public.scores for insert
  to anon, authenticated
  with check (
    exists (
      select 1
      from public.games g
      where g.id = scores.game_id
        and g.has_leaderboard
    )
    and (
      scores.user_id is not null
      or not exists (
        select 1
        from public.profiles p
        where p.username = upper(scores.name)
      )
    )
  );
