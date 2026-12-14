-- Añade «SERPENTINA», ya con motor propio y leaderboard (SPEC 09).
-- En una base nueva la primera migración ya inserta la fila: se actualiza.
insert into public.games
  (id, title, short, long, cat, cover, color, best, plays, has_leaderboard, sort_order)
values
  ('serpentina', 'SERPENTINA',
   'Crece sin morder tu propia cola.',
   'Una serpiente de luz recorre la grilla buscando fruta fresca. Cada bocado la alarga y la hace más veloz. Un movimiento en falso y se devora a sí misma.',
   'ARCADE', 'cover-snake', 'green', 7820, '9.1K', true, 3)
on conflict (id) do update
  set long = excluded.long, has_leaderboard = excluded.has_leaderboard;
