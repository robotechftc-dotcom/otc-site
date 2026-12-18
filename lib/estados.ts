export const ESTADOS = [
  ["AC", "Acre"], ["AL", "Alagoas"], ["AP", "Amapá"], ["AM", "Amazonas"], ["BA", "Bahia"],
  ["CE", "Ceará"], ["DF", "Distrito Federal"], ["ES", "Espírito Santo"], ["GO", "Goiás"],
  ["MA", "Maranhão"], ["MT", "Mato Grosso"], ["MS", "Mato Grosso do Sul"], ["MG", "Minas Gerais"],
  ["PA", "Pará"], ["PB", "Paraíba"], ["PR", "Paraná"], ["PE", "Pernambuco"], ["PI", "Piauí"],
  ["RJ", "Rio de Janeiro"], ["RN", "Rio Grande do Norte"], ["RS", "Rio Grande do Sul"],
  ["RO", "Rondônia"], ["RR", "Roraima"], ["SC", "Santa Catarina"], ["SP", "São Paulo"],
  ["SE", "Sergipe"], ["TO", "Tocantins"],
] as const;

export type UF = (typeof ESTADOS)[number][0];
export const UFS = ESTADOS.map(([uf]) => uf) as UF[];
export const nomeEstado = (uf: string) => ESTADOS.find(([u]) => u === uf)?.[1] ?? uf;

export type StatusEstadual =
  | "em_preparacao"
  | "inscricoes_abertas"
  | "inscricoes_fechadas"
  | "em_andamento"
  | "encerrado";

export const ROTULO_STATUS: Record<StatusEstadual, string> = {
  em_preparacao: "Em preparação",
  inscricoes_abertas: "Inscrições abertas",
  inscricoes_fechadas: "Inscrições encerradas",
  em_andamento: "Em andamento",
  encerrado: "Encerrado",
};

/** Data sempre com ano: "30/09/2027". Null vira "A definir". */
export function formatarData(iso: string | null) {
  if (!iso) return "A definir";
  const [a, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${a}`;
}
