// Estados del catálogo: mientras carga y cuando Supabase no responde.

export function CatalogLoading() {
  return (
    <div className="catalog-status" role="status">
      <div className="pixel neon-cyan">
        CARGANDO JUEGOS<span className="blink">_</span>
      </div>
    </div>
  );
}

export function CatalogError() {
  return (
    <div className="catalog-status" role="alert">
      <div className="pixel neon-magenta">
        NO SE PUDO CARGAR. INTÉNTALO MÁS TARDE
      </div>
    </div>
  );
}
