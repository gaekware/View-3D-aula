/**
 * As regras da tarefa, em números puros: milímetros, graus e índices de
 * posição. Nada aqui conhece three.js, para que `npm run conferir` teste o
 * encaixe e as sete condições da seção 6 sem navegador.
 *
 * Posições do trilho são contadas a partir de 0 na marca de origem. O texto
 * da especificação conta a partir de 1: a posição 1 do documento é o índice 0.
 */

export type TipoModulo = 'geral' | 'dr' | 'unipolar';

/** Folgas da seção 7. A perpendicular de módulo é a que o teste do bloco 5 varia. */
export const TOLERANCIAS = {
  moduloPerpMm: 10,
  moduloAnguloGraus: 12,
  clipeGraus: 35,
  pentePosMm: 8,
  penteAnguloGraus: 8,
  bornePerpMm: 6,
  borneAnguloGraus: 10,
  espelhoPosMm: 25,
  espelhoAnguloGraus: 15,
} as const;

/** Os três valores que o teste de tolerância compara (seção 7). */
export const FOLGAS_EM_TESTE = [6, 10, 16] as const;

/** Configuração da tarefa: oito unipolares, ou quatro no item 5 da degradação. */
export interface ConfigTarefa {
  unipolares: 8 | 4;
}

export const CONFIG_PADRAO: ConfigTarefa = { unipolares: 8 };

/** Posições de módulo: 2 do geral + 2 do DR + uma por unipolar. */
export function totalPosicoes(config: ConfigTarefa): number {
  return 4 + config.unipolares;
}

export const TOTAL_BORNES = 6;

export function passosDe(tipo: TipoModulo): 1 | 2 {
  return tipo === 'unipolar' ? 1 : 2;
}

/** O que está em cada posição: o id do módulo, ou null. */
export type Ocupacao = (string | null)[];

export type ResultadoVao =
  | { ok: true; inicio: number }
  | { ok: false; motivo: 'vao'; livres: number }
  | { ok: false; motivo: 'cheio' };

/**
 * Onde a peça assenta. `desejado` é a borda esquerda da peça, em posições e
 * com fração (a peça pode estar em qualquer ponto do trilho, que não recusa
 * ao longo do comprimento).
 *
 * 1. Se as posições sob a peça, arredondadas, estão livres, ela assenta ali.
 * 2. Senão, ela desliza até o vão livre mais próximo do seu centro — e se esse
 *    vão for mais estreito do que a peça, é a recusa "dois passos, vão de um".
 */
export function escolherVao(ocupacao: Ocupacao, desejado: number, passos: number): ResultadoVao {
  const n = ocupacao.length;
  const livre = (i: number) => i >= 0 && i < n && ocupacao[i] === null;
  const cabe = (inicio: number) => {
    for (let i = inicio; i < inicio + passos; i++) if (!livre(i)) return false;
    return true;
  };

  const direto = Math.min(Math.max(Math.round(desejado), 0), n - passos);
  if (cabe(direto)) return { ok: true, inicio: direto };

  const centro = desejado + passos / 2 - 0.5;
  let maisPerto = -1;
  for (let i = 0; i < n; i++) {
    if (livre(i) && (maisPerto < 0 || Math.abs(i - centro) < Math.abs(maisPerto - centro))) maisPerto = i;
  }
  if (maisPerto < 0) return { ok: false, motivo: 'cheio' };

  const [a, b] = faixaLivre(ocupacao, maisPerto);
  const livres = b - a + 1;
  if (livres < passos) return { ok: false, motivo: 'vao', livres };
  return { ok: true, inicio: Math.min(Math.max(Math.round(desejado), a), b - passos + 1) };
}

/** O trecho contíguo de posições livres que contém `i`. */
export function faixaLivre(ocupacao: Ocupacao, i: number): [number, number] {
  let a = i;
  let b = i;
  while (a - 1 >= 0 && ocupacao[a - 1] === null) a--;
  while (b + 1 < ocupacao.length && ocupacao[b + 1] === null) b++;
  return [a, b];
}

/**
 * Deslizar um módulo já encaixado: ele anda em passos inteiros e esbarra no
 * vizinho. Devolve a menor e a maior borda esquerda alcançáveis a partir de
 * `inicio`, com a peça já retirada da ocupação.
 */
export function limitesDeDeslize(ocupacao: Ocupacao, inicio: number, passos: number): [number, number] {
  const [a, b] = faixaLivre(ocupacao, inicio);
  return [a, b - passos + 1];
}

export function ocupar(ocupacao: Ocupacao, id: string, inicio: number, passos: number): void {
  for (let i = inicio; i < inicio + passos; i++) ocupacao[i] = id;
}

export function liberar(ocupacao: Ocupacao, id: string): void {
  for (let i = 0; i < ocupacao.length; i++) if (ocupacao[i] === id) ocupacao[i] = null;
}

/** O estado do quadro que as regras precisam ver. */
export interface EstadoQuadro {
  posicoes: Ocupacao;
  bornes: Ocupacao;
  tipos: ReadonlyMap<string, TipoModulo>;
  /** Módulos no trilho cujo clipe está voltado para ele. */
  clipeCerto: Set<string>;
  pente: boolean;
  espelho: boolean;
}

export function estadoVazio(config: ConfigTarefa, tipos: ReadonlyMap<string, TipoModulo>): EstadoQuadro {
  return {
    posicoes: Array<string | null>(totalPosicoes(config)).fill(null),
    bornes: Array<string | null>(TOTAL_BORNES).fill(null),
    tipos,
    clipeCerto: new Set(),
    pente: false,
    espelho: false,
  };
}

/** Índices das posições dos unipolares (5 a 12 no documento). */
export function posicoesDoPente(config: ConfigTarefa): number[] {
  return Array.from({ length: config.unipolares }, (_, i) => 4 + i);
}

/** Quantas posições sob o pente ainda não têm um unipolar. Zero: o pente assenta. */
export function faltamParaOPente(estado: EstadoQuadro, config: ConfigTarefa): number {
  return posicoesDoPente(config).filter((i) => {
    const id = estado.posicoes[i];
    return !id || estado.tipos.get(id) !== 'unipolar';
  }).length;
}

export interface Condicao {
  numero: number;
  texto: string;
  ok: boolean;
  detalhe: string;
}

/**
 * As sete condições da seção 6. Cada uma é uma comparação entre o que ocupa a
 * posição e a faixa esperada; não há verificação genérica de "está certo".
 */
export function condicoes(estado: EstadoQuadro, config: ConfigTarefa): Condicao[] {
  const n = totalPosicoes(config);
  const { posicoes, tipos } = estado;
  const tipoEm = (i: number) => (posicoes[i] ? tipos.get(posicoes[i]!) : undefined);
  const doc = (i: number) => i + 1; // numeração do documento

  const vazias = posicoes.map((id, i) => (id ? -1 : i)).filter((i) => i >= 0);
  const c1 = vazias.length === 0;

  const mesmoModulo = (a: number, b: number) => posicoes[a] !== null && posicoes[a] === posicoes[b];
  const c2 = tipoEm(0) === 'geral' && mesmoModulo(0, 1);
  const c3 = tipoEm(2) === 'dr' && mesmoModulo(2, 3);

  const faixaU = posicoesDoPente(config);
  const foraDaFaixa = faixaU.filter((i) => tipoEm(i) !== 'unipolar');
  const c4 = foraDaFaixa.length === 0;

  const noTrilho = new Set(posicoes.filter((id): id is string => id !== null));
  const virados = [...noTrilho].filter((id) => !estado.clipeCerto.has(id));
  const c5 = noTrilho.size > 0 && c1 && virados.length === 0;

  const c6 = estado.pente;

  const bornesNoLugar = estado.bornes.filter((id) => id !== null).length;
  const c7 = bornesNoLugar === TOTAL_BORNES && estado.espelho;

  return [
    {
      numero: 1,
      texto: `${n} posições ocupadas, sem vão`,
      ok: c1,
      detalhe: c1 ? 'contíguas desde a origem' : `vazias: ${vazias.map(doc).join(', ')}`,
    },
    {
      numero: 2,
      texto: 'geral nas posições 1 e 2',
      ok: c2,
      detalhe: c2 ? 'ok' : `posição 1: ${tipoEm(0) ?? 'vazia'}`,
    },
    {
      numero: 3,
      texto: 'DR nas posições 3 e 4',
      ok: c3,
      detalhe: c3 ? 'ok' : `posição 3: ${tipoEm(2) ?? 'vazia'}`,
    },
    {
      numero: 4,
      texto: `unipolares em 5 a ${n}`,
      ok: c4,
      detalhe: c4 ? 'em qualquer ordem' : `sem unipolar: ${foraDaFaixa.map(doc).join(', ')}`,
    },
    {
      numero: 5,
      texto: 'clipe voltado para o trilho',
      ok: c5,
      detalhe: c5 ? 'todos' : virados.length ? `virados: ${virados.join(', ')}` : 'trilho incompleto',
    },
    {
      numero: 6,
      texto: `pente sobre 5 a ${n}`,
      ok: c6,
      detalhe: c6 ? 'assentado' : `faltam ${faltamParaOPente(estado, config)} unipolares`,
    },
    {
      numero: 7,
      texto: '6 bornes à direita, espelho fechado',
      ok: c7,
      detalhe: `bornes ${bornesNoLugar}/${TOTAL_BORNES} · espelho ${estado.espelho ? 'fechado' : 'aberto'}`,
    },
  ];
}

export function tarefaCumprida(estado: EstadoQuadro, config: ConfigTarefa): boolean {
  return condicoes(estado, config).every((c) => c.ok);
}

// --- Geometria das folgas, em graus ---------------------------------------

/** Quaternion como [x, y, z, w], para não depender de three.js aqui. */
export type Quat = readonly [number, number, number, number];

/** Ângulo, em graus, entre um eixo local girado por `q` e o mesmo eixo sem giro. */
export function desvioDeEixo(q: Quat, eixo: 'x' | 'y' | 'z'): number {
  const [x, y, z] = q;
  // Componente do eixo girado sobre o eixo original (linha da matriz de rotação).
  const cos =
    eixo === 'x' ? 1 - 2 * (y * y + z * z) : eixo === 'y' ? 1 - 2 * (x * x + z * z) : 1 - 2 * (x * x + y * y);
  return (Math.acos(Math.min(1, Math.max(-1, cos))) * 180) / Math.PI;
}

/** Ângulo total da rotação, em graus (0 = mesma orientação do trilho). */
export function anguloTotal(q: Quat): number {
  return (2 * Math.acos(Math.min(1, Math.abs(q[3]))) * 180) / Math.PI;
}

export type Orientacao = 'certa' | 'clipe' | 'frente' | 'torta';

/**
 * Classifica a orientação de um módulo em relação ao trilho.
 * - clipe: o clipe está a mais de 35° de apontar para baixo (seção 7)
 * - frente: a alavanca está a mais de 35° de apontar para fora da placa
 * - torta: dentro dos 35°, mas acima dos 12° em que o encaixe aceita
 */
export function orientacaoDoModulo(q: Quat, folgaAngulo = TOLERANCIAS.moduloAnguloGraus): Orientacao {
  if (desvioDeEixo(q, 'y') > TOLERANCIAS.clipeGraus) return 'clipe';
  if (desvioDeEixo(q, 'z') > TOLERANCIAS.clipeGraus) return 'frente';
  if (anguloTotal(q) > folgaAngulo) return 'torta';
  return 'certa';
}
