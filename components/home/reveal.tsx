"use client";

import { useEffect, useRef } from "react";

interface RevealProps {
  as?: "section" | "div";
  className?: string;
  children: React.ReactNode;
}

// Aparición al hacer scroll. El HTML del servidor llega SIN la clase `.reveal`
// (el contenido es visible sin JavaScript); la clase se añade tras montar y
// `.in` se activa una sola vez al cruzar el umbral del IntersectionObserver.
// Con prefers-reduced-motion: reduce no se añade nada y no hay animación.
export function Reveal({ as: Tag = "section", className, children }: RevealProps) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            io.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.12 },
    );

    el.classList.add("reveal");
    io.observe(el);

    return () => {
      io.disconnect();
      el.classList.remove("reveal", "in");
    };
  }, []);

  return (
    <Tag ref={ref as React.Ref<HTMLDivElement>} className={className}>
      {children}
    </Tag>
  );
}
