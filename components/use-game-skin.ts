"use client";

import { useCallback, useSyncExternalStore } from "react";
import {
  DEFAULT_SKIN,
  parseSkin,
  skinStorageKey,
  type SkinId,
} from "@/lib/skins";

// El evento `storage` solo llega a las otras pestañas: esta se avisa a sí misma.
const listeners = new Set<() => void>();
// Respaldo si localStorage está bloqueado: la elección dura lo que la pestaña.
const memory = new Map<string, SkinId>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function readSkin(key: string): SkinId {
  try {
    const stored = localStorage.getItem(key);
    if (stored !== null) return parseSkin(stored);
  } catch {
    // localStorage bloqueado
  }
  return memory.get(key) ?? DEFAULT_SKIN;
}

/**
 * Skin elegida para un juego, guardada en `av_skin_<gameId>`. En el servidor y
 * durante la hidratación vale la skin por defecto, así que el HTML coincide.
 */
export function useGameSkin(
  gameId: string,
): [SkinId, (skin: SkinId) => void] {
  const key = skinStorageKey(gameId);
  const skin = useSyncExternalStore(
    subscribe,
    () => readSkin(key),
    () => DEFAULT_SKIN,
  );

  const setSkin = useCallback(
    (next: SkinId) => {
      memory.set(key, next);
      try {
        localStorage.setItem(key, next);
      } catch {
        // sin persistencia: queda el respaldo en memoria
      }
      listeners.forEach((listener) => listener());
    },
    [key],
  );

  return [skin, setSkin];
}
