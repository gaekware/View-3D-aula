/**
 * Medidas da cena, em metros, tiradas da seção 4 da especificação.
 * Nenhuma outra parte do código escreve número de tamanho: tudo sai daqui,
 * para que a escala 1:1 seja conferível num lugar só.
 */

const mm = (valor: number): number => valor / 1000;

export const MEDIDAS = {
  // Placa de fundo e trilho DIN 35 mm
  placa: { largura: mm(300), altura: mm(250), espessura: mm(15) },
  trilho: { comprimento: mm(280), largura: mm(35), profundidade: mm(7.5) },
  /** Altura do eixo do trilho em relação ao tampo da bancada. */
  alturaTrilhoSobreTampo: mm(120),
  /** Distância da marca de origem até a extremidade esquerda do trilho. */
  recuoOrigem: mm(10),

  // Módulos: largura é o passo; altura e profundidade são iguais nos dois tipos
  passo: mm(17.5),
  posicoes: 12,
  modulo: { altura: mm(85), profundidade: mm(68) },

  // Partes do módulo, construídas por código (seção 12: bornes superiores 5 × 4 mm)
  borneSuperior: { largura: mm(5), altura: mm(4), profundidade: mm(5) },
  alavanca: { largura: mm(6), altura: mm(14), profundidade: mm(10) },
  etiqueta: { largura: mm(14), altura: mm(8) },
  clipe: { altura: mm(10), profundidade: mm(4) },

  borneTerminal: { largura: mm(6), altura: mm(50), profundidade: mm(45) },
  pente: { comprimento: mm(140), altura: mm(10), profundidade: mm(5) },
  espelho: { largura: mm(280), altura: mm(230), espessura: mm(3) },

  bancada: { largura: mm(1200), profundidade: mm(600), alturaTampo: mm(900), espessuraTampo: mm(30) },
  bandeja: { largura: mm(360), profundidade: mm(260), altura: mm(12) },
} as const;
