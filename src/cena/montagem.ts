import * as THREE from 'three';
import { MEDIDAS as M, Z_NO_TRILHO } from './medidas';
import { criarBiblioteca, type Biblioteca } from './modelos';
import { passosDe, TOTAL_BORNES, type TipoModulo } from './regras';
import { uvDaCelula } from './texturas';

/**
 * A cena como árvore. Cada nó guarda a transformação em relação ao pai, e
 * nenhuma coordenada abaixo é absoluta:
 *
 *   cena
 *   └─ bancada ............ apoio de tudo; no regime de câmera, a mesa real
 *      ├─ placa ........... parafusada na bancada
 *      │  └─ trilho ....... parafusado na placa
 *      │     └─ peças encaixadas (entram por troca de pai)
 *      ├─ bandeja ......... de onde as peças saem
 *      │  ├─ 10 módulos ... cada um: corpo, clipe, alavanca, etiqueta, 2 bornes superiores
 *      │  ├─ pente
 *      │  └─ 6 bornes de terminal
 *      └─ espelho
 *
 * O parentesco que existe por razão de projeto é trilho → peça: o módulo
 * encaixado está preso ao trilho pelo clipe, e o trilho à placa. Mover a
 * placa leva junto tudo o que está montado nela, e só o que está montado.
 */

export type TipoPeca = TipoModulo | 'borne' | 'pente' | 'espelho';

export interface Peca {
  id: string;
  tipo: TipoPeca;
  raiz: THREE.Group;
  /** Posições que ocupa: 2 para geral e DR, 1 para unipolar e borne. */
  passos: 1 | 2;
  /** Índice na ordem de montagem da seção 6 (para o comando automático). */
  ordem: number;
  /** Onde fica na bandeja, nas coordenadas do pai de origem. */
  paiDeOrigem: THREE.Object3D;
  lugarDeOrigem: THREE.Vector3;
  giroDeOrigem: THREE.Quaternion;
  /** Contorno de mira: casca 2 mm maior, desenhada só pelo lado de dentro. */
  contorno: THREE.Mesh;
  corpo?: THREE.Mesh;
  clipe?: THREE.Mesh;
  alavanca?: THREE.Object3D;
  etiqueta?: THREE.Mesh;
  /** Partes que saem no item 4 da degradação. */
  detalhes: THREE.Object3D[];
}

export interface Montagem {
  biblioteca: Biblioteca;
  bancada: THREE.Group;
  /** A mesa construída por código: fica até o modelo importado carregar. */
  mesaSimples: THREE.Object3D[];
  placa: THREE.Group;
  trilho: THREE.Group;
  bandeja: THREE.Group;
  fundoBandeja: THREE.Mesh;
  modulos: Peca[];
  bornes: Peca[];
  pente: Peca;
  espelho: Peca;
  /** Todas as peças que se apanham, na ordem de montagem. */
  pecas: Peca[];
  /** Marcas das 12 posições de módulo e das 6 de borne, na face do trilho. */
  marcas: THREE.Mesh[];
  marcasBorne: THREE.Mesh[];
  led: THREE.Mesh;
  luzPlaca: THREE.PointLight;
  /** Plano único com o atlas, usado no item 3 da degradação. */
  legenda: THREE.Mesh;
}

/** Peças guardadas de cabeça para baixo na bandeja: a orientação faz parte da tarefa. */
const DE_CABECA_PARA_BAIXO = new Set(['DR', 'U2', 'U5', 'U7']);

/** Marca a raiz de cada linha do inventário da seção 3, para a contagem. */
function instancia<T extends THREE.Object3D>(objeto: T): T {
  objeto.userData.instancia = true;
  return objeto;
}

function malha(nome: string, g: THREE.BufferGeometry, m: THREE.Material, sombra = true): THREE.Mesh {
  const o = new THREE.Mesh(g, m);
  o.name = nome;
  o.castShadow = sombra;
  o.receiveShadow = true;
  return o;
}

const naoAtinge = () => {};

/** Casca de contorno do tamanho da peça, 2 mm maior de cada lado (seção 8). */
function contornoPara(raiz: THREE.Object3D, b: Biblioteca): THREE.Mesh {
  raiz.updateMatrixWorld(true);
  const caixa = new THREE.Box3().setFromObject(raiz);
  const tamanho = caixa.getSize(new THREE.Vector3()).addScalar(0.004);
  const centro = caixa.getCenter(new THREE.Vector3());
  const c = new THREE.Mesh(new THREE.BoxGeometry(tamanho.x, tamanho.y, tamanho.z), b.materiais.contorno);
  c.name = `${raiz.name}:contorno`;
  c.position.copy(centro);
  c.visible = false;
  c.raycast = naoAtinge;
  c.userData.instrumento = true;
  return c;
}

export function montarCena(): Montagem {
  const b = criarBiblioteca();
  const { materiais: mat, geometrias: geo } = b;

  const bancada = instancia(new THREE.Group());
  bancada.name = 'bancada';
  const mesaSimples = construirMesaSimples(bancada, b);

  const topo = M.bancada.alturaTampo;

  // Placa: origem do nó no pé da face frontal, apoiada no tampo, perto do fundo.
  const placa = instancia(new THREE.Group());
  placa.name = 'placa';
  placa.position.set(0, topo, -0.15);
  const corpoPlaca = malha('placa:corpo', geo.placa, mat.placa);
  corpoPlaca.position.set(0, M.placa.altura / 2, -M.placa.espessura / 2);
  placa.add(corpoPlaca);
  bancada.add(placa);

  // Lâmpada da placa: acende quando a tarefa se cumpre (seção 8).
  const led = malha('placa:luz', geo.led, mat.led, false);
  led.position.set(-M.placa.largura / 2 + 0.025, M.placa.altura - 0.025, 0.0015);
  placa.add(led);
  const luzPlaca = new THREE.PointLight(0x4ade80, 0, 0.6, 2);
  luzPlaca.position.set(led.position.x, led.position.y, 0.03);
  placa.add(luzPlaca);

  // Trilho: origem do nó no eixo do trilho, na face da placa, 120 mm acima do tampo.
  const trilho = instancia(new THREE.Group());
  trilho.name = 'trilho';
  trilho.position.set(0, M.alturaTrilhoSobreTampo, 0);
  trilho.add(malha('trilho:perfil', geo.trilho, mat.trilho));
  const origem = malha('trilho:origem', geo.origem, mat.origem, false);
  origem.position.x = -M.trilho.comprimento / 2 + M.recuoOrigem;
  trilho.add(origem);
  placa.add(trilho);

  // Marcas de posição na face do trilho: invisíveis até haver peça na mão.
  const marcas: THREE.Mesh[] = [];
  for (let i = 0; i < M.posicoes; i++) {
    const marca = new THREE.Mesh(geo.marca, mat.marcaAlvo);
    marca.name = `trilho:posicao ${i + 1}`;
    marca.position.set(xDaPosicao(i, 1), 0, Z_NO_TRILHO + 0.0002);
    marca.visible = false;
    marca.raycast = naoAtinge;
    marca.userData.instrumento = true;
    trilho.add(marca);
    marcas.push(marca);
  }
  const marcasBorne: THREE.Mesh[] = [];
  for (let j = 0; j < TOTAL_BORNES; j++) {
    const marca = new THREE.Mesh(geo.marcaBorne, mat.marcaAlvo);
    marca.name = `trilho:borne ${j + 1}`;
    marca.position.set(xDoBorne(j, M.posicoes), 0, Z_NO_TRILHO + 0.0002);
    marca.visible = false;
    marca.raycast = naoAtinge;
    marca.userData.instrumento = true;
    trilho.add(marca);
    marcasBorne.push(marca);
  }

  // Legenda de atlas único (degradação 3), na margem superior da placa.
  const legenda = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.04), mat.etiqueta);
  legenda.name = 'placa:legenda';
  legenda.position.set(0.03, M.placa.altura - 0.03, 0.0008);
  legenda.visible = false;
  legenda.raycast = naoAtinge;
  placa.add(legenda);

  // Bandeja à direita da placa, sobre o tampo.
  const bandeja = instancia(new THREE.Group());
  bandeja.name = 'bandeja';
  bandeja.position.set(0.42, topo, 0.02);
  const fundoBandeja = malha('bandeja:fundo', geo.bandeja, mat.bandeja);
  bandeja.add(fundoBandeja);
  bancada.add(bandeja);

  // Módulos, na ordem da seção 6. Todos nascem na bandeja, em pé, de costas
  // para o fundo; quatro deles de cabeça para baixo.
  const tipos: TipoModulo[] = ['geral', 'dr', ...Array<TipoModulo>(8).fill('unipolar')];
  const modulos: Peca[] = [];
  const folga = 0.012;
  const larguraFila = tipos.reduce((s, t) => s + passosDe(t) * M.passo, 0) + folga * (tipos.length - 1);
  let x = -larguraFila / 2;
  let unipolar = 0;
  tipos.forEach((tipo, i) => {
    const id = tipo === 'unipolar' ? `U${++unipolar}` : tipo === 'geral' ? 'geral' : 'DR';
    const peca = construirModulo(id, tipo, i, b);
    const largura = passosDe(tipo) * M.passo;
    const invertido = DE_CABECA_PARA_BAIXO.has(id);
    const y = M.bandeja.altura + M.modulo.altura / 2 + (invertido ? M.borneSuperior.altura : M.clipe.altura);
    peca.raiz.position.set(x + largura / 2, y, -0.115);
    if (invertido) peca.raiz.rotation.z = Math.PI;
    guardarOrigem(peca, bandeja);
    modulos.push(peca);
    x += largura + folga;
  });

  // Pente deitado e bornes de terminal em pé, na segunda fila da bandeja.
  const pente = novaPeca('pente', 'pente', 10, b);
  instancia(pente.raiz);
  pente.corpo = malha('pente:corpo', geo.pente[8], mat.cobre);
  pente.raiz.add(pente.corpo);
  pente.raiz.position.set(-0.08, M.bandeja.altura + M.borneSuperior.altura, 0.07);
  finalizar(pente, b);
  guardarOrigem(pente, bandeja);

  const bornes: Peca[] = [];
  for (let i = 0; i < TOTAL_BORNES; i++) {
    const borne = novaPeca(`B${i + 1}`, 'borne', 11 + i, b);
    instancia(borne.raiz);
    borne.corpo = malha(`B${i + 1}:corpo`, geo.borne, mat.borne);
    const parafusos = malha(`B${i + 1}:parafusos`, geo.parafusoBorne, mat.latao);
    borne.raiz.add(borne.corpo, parafusos);
    borne.detalhes.push(parafusos);
    borne.raiz.position.set(0.04 + i * (M.borneTerminal.largura + 0.01), M.bandeja.altura + M.borneTerminal.altura / 2 + 0.003, 0.03);
    finalizar(borne, b);
    guardarOrigem(borne, bandeja);
    bornes.push(borne);
  }

  // Espelho deitado no tampo, à esquerda da placa, com a face para cima.
  const espelho = novaPeca('espelho', 'espelho', 17, b);
  instancia(espelho.raiz);
  espelho.corpo = malha('espelho:corpo', geo.espelho, mat.espelho);
  espelho.raiz.add(espelho.corpo);
  espelho.raiz.rotation.x = -Math.PI / 2;
  espelho.raiz.position.set(-0.4, topo + M.espelho.espessura / 2 + 0.001, 0.05);
  finalizar(espelho, b);
  guardarOrigem(espelho, bancada);

  return {
    biblioteca: b,
    bancada,
    mesaSimples,
    placa,
    trilho,
    bandeja,
    fundoBandeja,
    modulos,
    bornes,
    pente,
    espelho,
    pecas: [...modulos, pente, ...bornes, espelho],
    marcas,
    marcasBorne,
    led,
    luzPlaca,
    legenda,
  };
}

function novaPeca(id: string, tipo: TipoPeca, ordem: number, b: Biblioteca): Peca {
  const raiz = new THREE.Group();
  raiz.name = id;
  return {
    id,
    tipo,
    raiz,
    passos: tipo === 'geral' || tipo === 'dr' ? 2 : 1,
    ordem,
    paiDeOrigem: raiz,
    lugarDeOrigem: new THREE.Vector3(),
    giroDeOrigem: new THREE.Quaternion(),
    contorno: new THREE.Mesh(undefined, b.materiais.contorno),
    detalhes: [],
  };
}

/** Acrescenta o contorno depois que a peça tem todas as partes. */
function finalizar(peca: Peca, b: Biblioteca): void {
  const { position, quaternion } = peca.raiz;
  const p = position.clone();
  const q = quaternion.clone();
  position.set(0, 0, 0);
  quaternion.identity();
  peca.contorno = contornoPara(peca.raiz, b);
  peca.raiz.add(peca.contorno);
  position.copy(p);
  quaternion.copy(q);
  peca.raiz.userData.peca = peca.id;
}

function guardarOrigem(peca: Peca, pai: THREE.Object3D): void {
  pai.add(peca.raiz);
  peca.paiDeOrigem = pai;
  peca.lugarDeOrigem.copy(peca.raiz.position);
  peca.giroDeOrigem.copy(peca.raiz.quaternion);
}

/** Centro, em x do trilho, de uma peça que começa na posição `inicio`. */
export function xDaPosicao(inicio: number, passos: number): number {
  return -M.trilho.comprimento / 2 + M.recuoOrigem + (inicio + passos / 2) * M.passo;
}

/** Centro, em x do trilho, do borne na vaga `j`, à direita da última posição. */
export function xDoBorne(j: number, totalPosicoes: number): number {
  return -M.trilho.comprimento / 2 + M.recuoOrigem + totalPosicoes * M.passo + (j + 0.5) * M.borneTerminal.largura;
}

/** Onde a peça assenta, em coordenadas do trilho: centro da face traseira. */
export function lugarNoTrilho(peca: Pick<Peca, 'passos'>, inicio: number): THREE.Vector3 {
  return new THREE.Vector3(xDaPosicao(inicio, peca.passos), 0, Z_NO_TRILHO);
}

/** Conta as linhas do inventário presentes na árvore. A seção 3 promete 32. */
export function contarInstancias(raiz: THREE.Object3D): number {
  let total = 0;
  raiz.traverse((o) => {
    // Peças tiradas da tarefa pelo item 5 da degradação não contam.
    let fora = false;
    for (let a: THREE.Object3D | null = o; a; a = a.parent) if (a.userData.foraDaTarefa) fora = true;
    if (o.userData.instancia && !fora) total++;
  });
  return total;
}

/**
 * Um módulo é um composto: a raiz fica no centro da face traseira, que é a
 * face que encosta no trilho, e as partes são filhas dela. Etiqueta, alavanca,
 * clipe e bornes superiores não têm posição própria no mundo; acompanham o
 * módulo porque fazem parte dele.
 */
function construirModulo(id: string, tipo: TipoModulo, indice: number, b: Biblioteca): Peca {
  const { materiais: mat, geometrias: geo } = b;
  const peca = novaPeca(id, tipo, indice, b);
  instancia(peca.raiz);
  const g = geo.modulo[passosDe(tipo)];
  const p = M.modulo.profundidade;

  peca.corpo = malha(`${id}:corpo`, g.corpo, mat.corpo[tipo]);
  peca.corpo.userData.geometrias = { detalhe: g.corpo, simples: g.corpoSimples };
  peca.raiz.add(peca.corpo);

  // Clipe de mola: aba que sai por baixo, junto da face traseira. É o que a
  // vista inferior procura, e por isso tem cor de destaque.
  peca.clipe = malha(`${id}:clipe`, g.clipe, mat.clipe);
  peca.raiz.add(peca.clipe);

  const bornes = malha(`${id}:bornes-superiores`, g.bornesSuperiores, mat.latao);
  peca.raiz.add(bornes);

  // Alavanca: gira em torno da base, no centro do nariz. Começa abaixada.
  const pivo = new THREE.Group();
  pivo.name = `${id}:alavanca`;
  pivo.position.set(0, 0, p);
  pivo.rotation.x = THREE.MathUtils.degToRad(M.alavanca.giroGraus);
  pivo.add(malha(`${id}:alavanca-haste`, g.alavanca, mat.alavanca[tipo]));
  peca.raiz.add(pivo);
  peca.alavanca = pivo;

  if (tipo === 'dr') {
    const botao = malha(`${id}:botao-teste`, geo.botaoTeste, mat.botaoTeste);
    peca.raiz.add(botao);
    peca.detalhes.push(botao);
  }

  // Etiqueta: plano com a célula do atlas, no alto da face do nariz.
  const plano = new THREE.PlaneGeometry(geo.etiqueta.largura, geo.etiqueta.altura);
  uvDaCelula(plano, indice);
  const etiqueta = instancia(malha(`${id}:etiqueta`, plano, mat.etiqueta, false));
  etiqueta.position.set(0, M.perfil.alturaNariz / 2 - 0.006, p + 0.0004);
  peca.raiz.add(etiqueta);
  peca.etiqueta = etiqueta;

  finalizar(peca, b);
  return peca;
}

/** A mesa por código: some quando o modelo importado da bancada carrega. */
function construirMesaSimples(bancada: THREE.Group, b: Biblioteca): THREE.Object3D[] {
  const { largura, profundidade, alturaTampo, espessuraTampo } = M.bancada;
  const partes: THREE.Object3D[] = [];
  const tampo = malha('bancada:tampo', new THREE.BoxGeometry(largura, espessuraTampo, profundidade), b.materiais.tampo);
  tampo.position.y = alturaTampo - espessuraTampo / 2;
  partes.push(tampo);

  const lado = 0.04;
  const alturaPe = alturaTampo - espessuraTampo;
  const gPe = new THREE.BoxGeometry(lado, alturaPe, lado);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const pe = malha('bancada:pe', gPe, b.materiais.pe);
      pe.position.set(sx * (largura / 2 - lado), alturaPe / 2, sz * (profundidade / 2 - lado));
      partes.push(pe);
    }
  }
  bancada.add(...partes);
  return partes;
}
