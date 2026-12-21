-- Añade «RANARIA», juego de cruce de carriles con motor propio y leaderboard.
-- En una base nueva la primera migración ya inserta la fila: se actualiza.
insert into public.games
  (id, title, short, long, cat, cover, color, best, plays, has_leaderboard, sort_order)
values
  ('ranaria', 'RANARIA',
   'Cruza la carretera y el río sin convertirte en papilla.',
   'Guía a tu rana entre coches a toda velocidad, troncos a la deriva y nenúfares que se hunden. Llena los cuatro nidos para completar la ronda; cada nivel acelera el tráfico y acorta el tiempo. Tres vidas y mucho asfalto por delante.',
   'ARCADE', 'cover-rana', 'green', 18900, '6.4K', true, 7)
on conflict (id) do update
  set short = excluded.short, long = excluded.long, has_leaderboard = excluded.has_leaderboard;
