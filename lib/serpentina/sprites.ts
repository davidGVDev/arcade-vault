// Atlas de las frutas de Serpentina (fila en pixel art de fruits.png).
// Posiciones de references/source-assets/snake-assets/sprites.js, con los
// nombres corregidos. Procedencia: public/games/serpentina/CREDITS.md.

export const FRUITS_SRC = "/games/serpentina/fruits.png";

export interface Frame {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

// Todas las frutas comparten fila y altura.
const fruit = (sx: number, sw: number): Frame => ({ sx, sy: 136, sw, sh: 160 });

export const FRUIT_SPRITES: readonly Frame[] = [
  fruit(34, 110), // manzana
  fruit(186, 150), // plátano
  fruit(378, 110), // piña
  fruit(540, 130), // uva
  fruit(712, 130), // calabaza
  fruit(894, 110), // nabo
  fruit(1066, 110), // berenjena
  fruit(1228, 130), // fresa
  fruit(1400, 130), // cereza
  fruit(1582, 110), // zanahoria
  fruit(1734, 150), // seta
  fruit(1906, 150), // brócoli
  fruit(2068, 170), // sandía
  fruit(2250, 140), // pimiento
  fruit(2432, 130), // kiwi
  fruit(2604, 130), // limón
  fruit(2786, 110), // naranja
  fruit(2948, 130), // melocotón
  fruit(3110, 150), // cacahuete
  fruit(3302, 110), // frambuesa
  fruit(3454, 150), // tomate
  fruit(3637, 130), // ensalada
];
