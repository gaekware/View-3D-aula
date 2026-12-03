/**
 * Medidas da cena, em metros, tiradas da seção 4 da especificação.
 * Nenhuma outra parte do código escreve número de tamanho: tudo sai daqui,
 * para que a escala 1:1 seja conferível num lugar só.
 */

export const mm = (valor: number): number => valor / 1000;

export const MEDIDAS = {
  // Placa de fundo e trilho DIN 35 mm
  placa: { largura: mm(300), altura: mm(250), espessura: mm(15) },
  trilho: { comprimento: mm(280), largura: mm(35), profundidade: mm(7.5), chapa: mm(1) },
  /** Altura do eixo do trilho em relação ao tampo da bancada. */
  alturaTrilhoSobreTampo: mm(120),
  /** Distância da marca de origem até a extremidade esquerda do trilho. */
  recuoOrigem: mm(10),

  // Módulos: largura é o passo; altura e profundidade são iguais nos dois tipos
  passo: mm(17.5),
  posicoes: 12,
  modulo: { altura: mm(85), profundidade: mm(68) },
  /**
   * Perfil lateral do módulo DIN (Módulo 04): corpo de 85 mm junto do trilho e
   * "nariz" de 45 mm à frente, que é a parte que atravessa o espelho.
   */
  perfil: { profundidadeCorpo: mm(46), alturaNariz: mm(45), chanfro: mm(2), folgaLateral: mm(0.3) },

  // Partes do módulo, construídas por código (seção 12: bornes superiores 5 × 4 mm)
  borneSuperior: { largura: mm(5), altura: mm(4), profundidade: mm(5) },
  /** Profundidade dos dois bornes superiores, a partir da face traseira. O pente assenta no da frente. */
  borneSuperiorZ: [mm(14), mm(30)],
  alavanca: { largura: mm(6), altura: mm(14), profundidade: mm(10), giroGraus: 28 },
  etiqueta: { largura: mm(14), altura: mm(8) },
  clipe: { altura: mm(10), profundidade: mm(4) },

  borneTerminal: { largura: mm(6), altura: mm(50), profundidade: mm(45) },
  pente: { comprimento: mm(140), altura: mm(10), profundidade: mm(5), dente: mm(3) },
  espelho: {
    largura: mm(280),
    altura: mm(230),
    espessura: mm(3),
    /** Janela por onde passam os narizes dos módulos e dos bornes. */
    janela: { largura: mm(252), altura: mm(47), centroX: mm(-6), centroY: mm(-5) },
    /** Centro do espelho em relação ao centro da placa, na altura. */
    centroY: mm(5),
  },

  bancada: { largura: mm(1200), profundidade: mm(600), alturaTampo: mm(900), espessuraTampo: mm(30) },
  bandeja: { largura: mm(360), profundidade: mm(260), altura: mm(12), parede: mm(4), borda: mm(18) },

  // Interação (seções 5, 7 e 8)
  /** Até onde, perpendicular ao trilho, uma soltura conta como tentativa de encaixe. */
  zonaDeTentativa: mm(60),
  /** Quanto a peça recusada se afasta da placa: ela volta para a mão, não cai. */
  recuoDaRecusa: mm(30),
  /** Puxar um módulo encaixado mais do que isto, perpendicular ao trilho, retira. */
  retirada: mm(25),
  /** Movimento de assentamento do encaixe aceito (seção 8). */
  assentamento: mm(3),
  /** Etiqueta de recusa: 40 mm de largura (seção 8). */
  aviso: { largura: mm(40), altura: mm(10) },
  /** Alcance do braço no visor (seção 11). */
  alcance: { ombro: 0.7, afastamentoBandeja: 1.5 },
} as const;

/** Profundidade, a partir da face da placa, onde pousa a face traseira de cada peça. */
export const Z_NO_TRILHO = MEDIDAS.trilho.profundidade;
