-- SPEC 07: «CAÍDA» tiene motor propio y guarda puntuaciones.
update public.games set has_leaderboard = true where id = 'caida';
