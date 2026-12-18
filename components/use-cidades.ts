"use client";

import { useEffect, useState } from "react";

// Lista oficial de municípios do IBGE para sugerir a cidade (com nome e acento certos)
export function useCidades(uf: string) {
  const [cidades, setCidades] = useState<string[]>([]);
  useEffect(() => {
    if (!uf) return;
    const controle = new AbortController();
    fetch(`https://servicodados.ibge.gov.br/api/v1/localidades/estados/${uf}/municipios`, { signal: controle.signal })
      .then((r) => (r.ok ? r.json() : []))
      .then((lista: { nome: string }[]) => setCidades(lista.map((c) => c.nome)))
      .catch(() => setCidades([]));
    return () => controle.abort();
  }, [uf]);
  return uf ? cidades : [];
}

