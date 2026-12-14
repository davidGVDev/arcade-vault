-- Restaura «BLOQUE BUSTER», borrado del catálogo, con sus datos originales.
-- El leaderboard se activa en una migración posterior (SPEC 08).
insert into public.games
  (id, title, short, long, cat, cover, color, best, plays, has_leaderboard, sort_order)
values
  ('bloque-buster', 'BLOQUE BUSTER',
   'Rebota la pelota y destruye muros de neón.',
   'Pilota una nave-paleta y rebota un núcleo de plasma para pulverizar muros de bloques cromáticos. Cada nivel reorganiza la grilla en patrones imposibles. ¿Hasta dónde llegará tu racha?',
   'ARCADE', 'cover-bricks', 'cyan', 28450, '12.4K', false, 1);
