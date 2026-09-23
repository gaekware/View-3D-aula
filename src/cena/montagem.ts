import * as THREE from 'three';
import { MEDIDAS as M } from './medidas';

/**
 * A cena como árvore. Cada nó guarda a transformação em relação ao pai, e
 * nenhuma coordenada abaixo é absoluta:
 *
 *   cena
 *   └─ bancada ............ apoio de tudo; no regime de câmera, a mesa real
 *      ├─ placa ........... parafusada na bancada
 *      │  └─ trilho ....... parafusado na placa
 *      │     └─ módulos encaixados (entram por troca de pai)
 *      ├─ bandeja ......... de onde as peças saem
 *      │  ├─ 10 módulos ... cada um: corpo, clipe, alavanca, etiqueta, 2 bornes superiores
 *      │  ├─ pente
 *      │  └─ 6 bornes de terminal
 *      └─ espelho
 *
 * O parentesco que existe por razão de projeto é trilho → módulo: o módulo
 * encaixado está preso ao trilho pelo clipe, e o trilho à placa. Mover a
 * placa leva junto tudo o que está montado nela, e só o que está montado.
 */

export type TipoModulo = 'geral' | 'dr' | 'unipolar';

export interface Modulo {
  raiz: THREE.Group;
  tipo: TipoModulo;
  /** Quantas posições do trilho ocupa: 2 para geral e DR, 1 para unipolar. */
  passos: 1 | 2;
  /** Primeira posição do trilho que ocupa na ordem de montagem (0 = origem). */
  posicao: number;
  /** Onde fica na bandeja, em coordenadas da bandeja. */
  lugarNaBandeja: THREE.Vector3;
}

export interface Montagem {
  bancada: THREE.Group;
  placa: THREE.Group;
  trilho: THREE.Group;
  bandeja: THREE.Group;
  espelho: THREE.Mesh;
  pente: THREE.Mesh;
  bornes: THREE.Mesh[];
  /** Na ordem de montagem da seção 6: geral, DR, oito unipolares. */
  modulos: Modulo[];
  /** O que os controles podem apanhar. */
  pegaveis: THREE.Object3D[];
}

const COR = {
  tampo: 0x8b6b4a,
  pe: 0x4a3a2a,
  placa: 0xd9d4c7,
  trilho: 0xb8bcc4,
  origem: 0xef4444,
  bandeja: 0x3a3f4b,
  geral: 0x6b7280,
  dr: 0x93c5fd,
  unipolar: 0xf1f1ee,
  alavanca: 0x1f2937,
  clipe: 0xf97316,
  borne: 0xc9a227,
  pente: 0xb87333,
  espelho: 0xe5e7eb,
};

/** Uma cor por circuito, no lugar do atlas de etiquetas (que é textura). */
const CORES_ETIQUETA = [
  0xef4444, 0xf59e0b, 0x84cc16, 0x10b981, 0x06b6d4,
  0x3b82f6, 0x8b5cf6, 0xd946ef, 0xf43f5e, 0x64748b,
];

function caixa(nome: string, l: number, a: number, p: number, cor: number): THREE.Mesh {
  // Material próprio por malha: o realce de mira acende só a peça mirada.
  const malha = new THREE.Mesh(
    new THREE.BoxGeometry(l, a, p),
    new THREE.MeshStandardMaterial({ color: cor, roughness: 0.6, metalness: 0.05 }),
  );
  malha.name = nome;
  return malha;
}

/** Marca a raiz de cada linha do inventário da seção 3, para a contagem. */
function instancia<T extends THREE.Object3D>(objeto: T): T {
  objeto.userData.instancia = true;
  return objeto;
}

export function montarCena(): Montagem {
  const bancada = instancia(new THREE.Group());
  bancada.name = 'bancada';
  construirBancada(bancada);

  const topo = M.bancada.alturaTampo;

  // Placa: origem do nó no pé da face frontal, apoiada no tampo, perto do fundo.
  const placa = instancia(new THREE.Group());
  placa.name = 'placa';
  placa.position.set(0, topo, -0.15);
  const corpoPlaca = caixa('placa:corpo', M.placa.largura, M.placa.altura, M.placa.espessura, COR.placa);
  corpoPlaca.position.set(0, M.placa.altura / 2, -M.placa.espessura / 2);
  placa.add(corpoPlaca);
  bancada.add(placa);

  // Trilho: origem do nó no eixo do trilho, na face da placa, 120 mm acima do tampo.
  const trilho = instancia(new THREE.Group());
  trilho.name = 'trilho';
  trilho.position.set(0, M.alturaTrilhoSobreTampo, 0);
  const perfil = caixa('trilho:perfil', M.trilho.comprimento, M.trilho.largura, M.trilho.profundidade, COR.trilho);
  perfil.position.z = M.trilho.profundidade / 2;
  trilho.add(perfil);
  const origem = caixa('trilho:origem', 0.0015, M.trilho.largura + 0.006, M.trilho.profundidade + 0.001, COR.origem);
  origem.position.set(-M.trilho.comprimento / 2 + M.recuoOrigem, 0, M.trilho.profundidade / 2);
  trilho.add(origem);
  placa.add(trilho);

  // Bandeja à direita da placa, sobre o tampo.
  const bandeja = instancia(new THREE.Group());
  bandeja.name = 'bandeja';
  bandeja.position.set(0.42, topo, 0.02);
  const fundo = caixa('bandeja:fundo', M.bandeja.largura, M.bandeja.altura, M.bandeja.profundidade, COR.bandeja);
  fundo.position.y = M.bandeja.altura / 2;
  bandeja.add(fundo);
  bancada.add(bandeja);

  // Módulos, na ordem da seção 6. Todos nascem na bandeja, em pé, de costas
  // para o fundo, na mesma orientação que terão no trilho.
  const tipos: TipoModulo[] = ['geral', 'dr', ...Array<TipoModulo>(8).fill('unipolar')];
  const modulos: Modulo[] = [];
  const folga = 0.012;
  const larguraFila = tipos.reduce((s, t) => s + larguraDe(t), 0) + folga * (tipos.length - 1);
  let x = -larguraFila / 2;
  let posicao = 0;
  let unipolar = 0;
  tipos.forEach((tipo, i) => {
    const nome = tipo === 'unipolar' ? `U${++unipolar}` : tipo === 'geral' ? 'geral' : 'DR';
    const raiz = construirModulo(nome, tipo, CORES_ETIQUETA[i]);
    const largura = larguraDe(tipo);
    const lugarNaBandeja = new THREE.Vector3(
      x + largura / 2,
      M.bandeja.altura + M.clipe.altura + M.modulo.altura / 2,
      -0.11,
    );
    raiz.position.copy(lugarNaBandeja);
    bandeja.add(raiz);
    modulos.push({ raiz, tipo, passos: tipo === 'unipolar' ? 1 : 2, posicao, lugarNaBandeja });
    posicao += tipo === 'unipolar' ? 1 : 2;
    x += largura + folga;
  });

  // Pente e bornes de terminal na segunda fila da bandeja.
  const pente = instancia(caixa('pente', M.pente.comprimento, M.pente.altura, M.pente.profundidade, COR.pente));
  pente.position.set(-0.08, M.bandeja.altura + M.pente.altura / 2, 0.06);
  bandeja.add(pente);

  const bornes: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const borne = instancia(
      caixa(`borne ${i + 1}`, M.borneTerminal.largura, M.borneTerminal.altura, M.borneTerminal.profundidade, COR.borne),
    );
    borne.position.set(0.05 + i * (M.borneTerminal.largura + 0.008), M.bandeja.altura + M.borneTerminal.altura / 2, 0.06);
    bandeja.add(borne);
    bornes.push(borne);
  }

  // Espelho deitado no tampo, à esquerda da placa.
  const espelho = instancia(caixa('espelho', M.espelho.largura, M.espelho.altura, M.espelho.espessura, COR.espelho));
  espelho.rotation.x = -Math.PI / 2;
  espelho.position.set(-0.4, topo + M.espelho.espessura / 2, 0.02);
  bancada.add(espelho);

  return {
    bancada,
    placa,
    trilho,
    bandeja,
    espelho,
    pente,
    bornes,
    modulos,
    pegaveis: [...modulos.map((m) => m.raiz), pente, ...bornes, espelho],
  };
}

/** Onde o módulo assenta, em coordenadas do trilho: centro da face traseira. */
export function lugarNoTrilho(modulo: Modulo): THREE.Vector3 {
  const inicio = -M.trilho.comprimento / 2 + M.recuoOrigem;
  return new THREE.Vector3(inicio + (modulo.posicao + modulo.passos / 2) * M.passo, 0, M.trilho.profundidade);
}

/** Conta as linhas do inventário presentes na árvore. A seção 3 promete 32. */
export function contarInstancias(raiz: THREE.Object3D): number {
  let total = 0;
  raiz.traverse((o) => {
    if (o.userData.instancia) total++;
  });
  return total;
}

function larguraDe(tipo: TipoModulo): number {
  return tipo === 'unipolar' ? M.passo : 2 * M.passo;
}

/**
 * Um módulo é um composto: a raiz fica no centro da face traseira, que é a
 * face que encosta no trilho, e as partes são filhas dela. Etiqueta, alavanca,
 * clipe e bornes superiores não têm posição própria no mundo; acompanham o
 * módulo porque fazem parte dele.
 */
function construirModulo(nome: string, tipo: TipoModulo, corEtiqueta: number): THREE.Group {
  const raiz = instancia(new THREE.Group());
  raiz.name = nome;
  const l = larguraDe(tipo);
  const { altura: a, profundidade: p } = M.modulo;

  const corpo = caixa(`${nome}:corpo`, l, a, p, COR[tipo]);
  corpo.position.z = p / 2;
  raiz.add(corpo);

  // Clipe de mola: aba que sai por baixo, junto da face traseira. É o que a
  // vista inferior procura, e por isso tem cor de destaque.
  const clipe = caixa(`${nome}:clipe`, l * 0.6, M.clipe.altura, M.clipe.profundidade, COR.clipe);
  clipe.position.set(0, -a / 2 - M.clipe.altura / 2, M.clipe.profundidade / 2);
  raiz.add(clipe);

  const alavanca = caixa(`${nome}:alavanca`, M.alavanca.largura, M.alavanca.altura, M.alavanca.profundidade, COR.alavanca);
  alavanca.position.set(0, 0, p + M.alavanca.profundidade / 2);
  raiz.add(alavanca);

  const etiqueta = instancia(
    new THREE.Mesh(
      new THREE.PlaneGeometry(Math.min(M.etiqueta.largura, l - 0.002), M.etiqueta.altura),
      new THREE.MeshStandardMaterial({ color: corEtiqueta, roughness: 0.8 }),
    ),
  );
  etiqueta.name = `${nome}:etiqueta`;
  etiqueta.position.set(0, a / 2 - 0.012, p + 0.0005);
  raiz.add(etiqueta);

  // Dois bornes superiores (seção 12), onde o pente assenta.
  for (const z of [p * 0.55, p * 0.8]) {
    const borne = caixa(`${nome}:borne-superior`, M.borneSuperior.largura, M.borneSuperior.altura, M.borneSuperior.profundidade, COR.borne);
    borne.position.set(0, a / 2 + M.borneSuperior.altura / 2, z);
    raiz.add(borne);
  }

  return raiz;
}

function construirBancada(bancada: THREE.Group): void {
  const { largura, profundidade, alturaTampo, espessuraTampo } = M.bancada;
  const tampo = caixa('bancada:tampo', largura, espessuraTampo, profundidade, COR.tampo);
  tampo.position.y = alturaTampo - espessuraTampo / 2;
  bancada.add(tampo);

  const lado = 0.04;
  const alturaPe = alturaTampo - espessuraTampo;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const pe = caixa('bancada:pe', lado, alturaPe, lado, COR.pe);
      pe.position.set(sx * (largura / 2 - lado), alturaPe / 2, sz * (profundidade / 2 - lado));
      bancada.add(pe);
    }
  }
}
