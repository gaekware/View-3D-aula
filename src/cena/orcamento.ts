/**
 * Teto do custo do quadro, declarado antes de haver conteúdo pesado a caber
 * nele. Os números saem da seção 10 da especificação: 60 quadros por segundo
 * na tela, 72 no visor, e nunca abaixo de 45 em nenhum regime.
 */

export type Regime = 'tela' | 'visor' | 'camera';

/** Tempo máximo entre quadros, em milissegundos, por regime. */
export const TETO_QUADRO_MS: Record<Regime, number> = {
  tela: 1000 / 60, // 16,7 ms
  visor: 1000 / 72, // 13,9 ms
  camera: 1000 / 60, // 16,7 ms (a seção 10 não fixa meta própria; provisório)
};

/** Piso da seção 10: abaixo de 45 quadros por segundo, em qualquer regime. */
export const PISO_QUADRO_MS = 1000 / 45; // 22,2 ms

/** Teto de geometria da cena inteira (seção 10). */
export const TETO_TRIANGULOS = 150_000;
