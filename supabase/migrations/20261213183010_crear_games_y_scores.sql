-- SPEC 06: catálogo de juegos y puntuaciones.

create table public.games (
  id              text primary key,          -- slug de la URL, p. ej. "asteroids"
  title           text not null,
  short           text not null,
  long            text not null,
  cat             text not null check (cat in ('ARCADE','PUZZLE','SHOOTER','VERSUS')),
  cover           text not null,             -- clase CSS existente
  color           text not null check (color in ('cyan','magenta','yellow','green')),
  best            integer not null,          -- valor de muestra
  plays           text not null,             -- valor de muestra, ya formateado
  has_leaderboard boolean not null default false,
  sort_order      integer not null unique
);

create table public.scores (
  id         bigint generated always as identity primary key,
  game_id    text not null references public.games (id),
  name       text not null check (name = btrim(name) and char_length(name) between 1 and 10),
  score      integer not null check (score between 1 and 10000000),
  created_at timestamptz not null default now()
);

create index scores_ranking_idx on public.scores (game_id, score desc, created_at);

-- Permisos: se parte de cero y se concede solo lo necesario.
alter table public.games enable row level security;
alter table public.scores enable row level security;

revoke all on table public.games from anon, authenticated;
revoke all on table public.scores from anon, authenticated;

grant select on table public.games to anon, authenticated;
grant select on table public.scores to anon, authenticated;
-- Nadie puede fijar "id" ni "created_at".
grant insert (game_id, name, score) on table public.scores to anon, authenticated;

create policy "Lectura pública de juegos"
  on public.games for select
  to anon, authenticated
  using (true);

create policy "Lectura pública de puntuaciones"
  on public.scores for select
  to anon, authenticated
  using (true);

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
  );

-- Catálogo inicial.
insert into public.games
  (id, title, short, long, cat, cover, color, best, plays, has_leaderboard, sort_order)
values
  ('bloque-buster', 'BLOQUE BUSTER',
   'Rebota la pelota y destruye muros de neón.',
   'Pilota una nave-paleta y rebota un núcleo de plasma para pulverizar muros de bloques cromáticos. Cada nivel reorganiza la grilla en patrones imposibles. ¿Hasta dónde llegará tu racha?',
   'ARCADE', 'cover-bricks', 'cyan', 28450, '12.4K', false, 1),
  ('caida', 'CAÍDA',
   'Encaja las piezas antes de que el techo te aplaste.',
   'Piezas geométricas descienden desde la oscuridad. Rótalas, encástralas y limpia líneas para sobrevivir. La velocidad aumenta sin piedad cada 10 líneas.',
   'PUZZLE', 'cover-tetro', 'magenta', 184220, '31.8K', false, 2),
  ('serpentina', 'SERPENTINA',
   'Crece sin morder tu propia cola.',
   'Una serpiente de luz recorre la grilla buscando núcleos magenta. Cada bocado la alarga y la hace más veloz. Un movimiento en falso y se devora a sí misma.',
   'ARCADE', 'cover-snake', 'green', 7820, '9.1K', false, 3),
  ('gloton', 'GLOTÓN',
   'Devora puntos y escapa de los fantasmas.',
   'Un círculo glotón patrulla un laberinto coleccionando puntos luminosos. Cuatro espectros lo persiguen, pero cada cierto tiempo aparece una píldora que invierte los papeles.',
   'ARCADE', 'cover-glot', 'yellow', 96400, '27.2K', false, 4),
  ('invasores', 'INVASORES',
   'Defiende el planeta de filas alienígenas.',
   'Olas de pixeles hostiles descienden formación tras formación. Mueve tu cañón en horizontal y abre fuego con precisión, antes de que toquen la superficie.',
   'SHOOTER', 'cover-invaders', 'green', 54190, '18.0K', false, 5),
  ('asteroids', 'ASTEROIDS',
   'Pulveriza asteroides en gravedad cero.',
   'Tu nave triangular flota en vacío absoluto. Dispara y rota para dividir rocas en fragmentos cada vez más pequeños.',
   'SHOOTER', 'cover-rocas', 'yellow', 41200, '15.6K', true, 6),
  ('ranaria', 'RANARIA',
   'Cruza la autopista de pixeles.',
   'Salta entre carriles de coches a toda velocidad y troncos a la deriva en el río. Llega a los nenúfares antes de que se acabe el tiempo.',
   'ARCADE', 'cover-rana', 'green', 18900, '6.4K', false, 7),
  ('duelo-pixel', 'DUELO PIXEL',
   'Dos paletas. Una pelota. Reflejos máximos.',
   'El duelo más puro: dos paletas verticales se enfrentan por rebotar una pelota luminosa. Modo solitario contra la CPU o partida local a dos jugadores.',
   'VERSUS', 'cover-duelo', 'cyan', 24, '4.2K', false, 8);
