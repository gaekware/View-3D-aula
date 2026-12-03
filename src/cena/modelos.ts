import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MEDIDAS as M } from './medidas';
import type { TipoModulo } from './regras';
import { atlasDeEtiquetas, chapaPintada, metalEscovado, plasticoFosco } from './texturas';

/**
 * A modelagem da cena, toda por código (Módulo 04). Cada peça tem a sua
 * geometria construída uma vez e compartilhada entre as instâncias: os oito
 * unipolares usam a mesma malha e o mesmo material, e as dez etiquetas leem o
 * mesmo atlas. É a "repetição barata" da seção 10.
 *
 * Convenção de eixos de toda peça montada no trilho: x ao longo do trilho,
 * y para cima, z saindo da placa. A origem de cada peça é o centro da face
 * traseira, que é a face que encosta no trilho.
 */

const mm = (v: number) => v / 1000;

/** Extruda um perfil desenhado no plano (profundidade, altura) ao longo da largura. */
function extrudarPerfil(perfil: THREE.Shape, largura: number): THREE.BufferGeometry {
  const g = new THREE.ExtrudeGeometry(perfil, { depth: largura, bevelEnabled: false });
  // Perfil: X = profundidade (z), Y = altura (y). Extrusão: Z → largura (x).
  // A matriz troca eixos com determinante +1, para não inverter as faces.
  g.applyMatrix4(new THREE.Matrix4().set(0, 0, -1, largura / 2, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1));
  g.computeVertexNormals();
  return g;
}

function caixa(l: number, a: number, p: number, x = 0, y = 0, z = 0): THREE.BufferGeometry {
  return new THREE.BoxGeometry(l, a, p).translate(x, y, z).toNonIndexed();
}

/** Perfil lateral do módulo DIN: corpo alto junto do trilho, nariz mais baixo à frente. */
function perfilModulo(): THREE.Shape {
  const H = M.modulo.altura / 2;
  const N = M.perfil.alturaNariz / 2;
  const D = M.perfil.profundidadeCorpo;
  const P = M.modulo.profundidade;
  const c = M.perfil.chanfro;
  const s = new THREE.Shape();
  s.moveTo(0, -H);
  s.lineTo(D, -H);
  s.lineTo(D, -N);
  s.lineTo(P - c, -N);
  s.lineTo(P, -N + c);
  s.lineTo(P, N - c);
  s.lineTo(P - c, N);
  s.lineTo(D, N);
  s.lineTo(D, H);
  s.lineTo(c, H);
  s.lineTo(0, H - c);
  s.closePath();
  return s;
}

/** Perfil do borne de terminal: o mesmo desenho do módulo, mais baixo e mais raso. */
function perfilBorne(): THREE.Shape {
  const H = M.borneTerminal.altura / 2;
  const N = mm(15);
  const D = mm(30);
  const P = M.borneTerminal.profundidade;
  const s = new THREE.Shape();
  s.moveTo(0, -H);
  s.lineTo(D, -H);
  s.lineTo(D, -N);
  s.lineTo(P, -N);
  s.lineTo(P, N);
  s.lineTo(D, N);
  s.lineTo(D, H);
  s.lineTo(0, H);
  s.closePath();
  return s;
}

/** Trilho DIN 35 × 7,5 mm em perfil "chapéu", extrudado ao longo do comprimento. */
function geometriaTrilho(): THREE.BufferGeometry {
  const L = M.trilho.comprimento;
  const meia = M.trilho.largura / 2;
  const t = M.trilho.chapa;
  const p = M.trilho.profundidade;
  const aba = mm(12.5);
  const s = new THREE.Shape();
  // Perfil no plano (altura y, profundidade z).
  s.moveTo(-meia, 0);
  s.lineTo(-aba + t, 0);
  s.lineTo(-aba + t, p - t);
  s.lineTo(aba - t, p - t);
  s.lineTo(aba - t, 0);
  s.lineTo(meia, 0);
  s.lineTo(meia, t);
  s.lineTo(aba, t);
  s.lineTo(aba, p);
  s.lineTo(-aba, p);
  s.lineTo(-aba, t);
  s.lineTo(-meia, t);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: L, bevelEnabled: false });
  // (perfilX, perfilY, extrusão) → (y, z, x): permutação cíclica, determinante +1.
  g.applyMatrix4(new THREE.Matrix4().set(0, 0, 1, -L / 2, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1));
  g.computeVertexNormals();
  // UV refeito para os riscos do metal escovado correrem ao longo do trilho.
  const pos = g.attributes.position;
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, ((pos.getX(i) + L / 2) / L) * 2, (pos.getY(i) + pos.getZ(i)) * 12);
  return g;
}

export interface GeometriasModulo {
  corpo: THREE.BufferGeometry;
  corpoSimples: THREE.BufferGeometry;
  bornesSuperiores: THREE.BufferGeometry;
  clipe: THREE.BufferGeometry;
  alavanca: THREE.BufferGeometry;
}

function geometriasModulo(largura: number): GeometriasModulo {
  const l = largura - M.perfil.folgaLateral;
  const { altura: a, profundidade: p } = M.modulo;
  const bs = M.borneSuperior;
  const bornesSuperiores = mergeGeometries(
    M.borneSuperiorZ.map((z) => caixa(bs.largura, bs.altura, bs.profundidade, 0, a / 2 + bs.altura / 2, z)),
  )!;
  const larguraAlavanca = largura > M.passo * 1.5 ? M.alavanca.largura * 2 : M.alavanca.largura;
  return {
    corpo: extrudarPerfil(perfilModulo(), l),
    corpoSimples: new THREE.BoxGeometry(l, a, p).translate(0, 0, p / 2),
    bornesSuperiores,
    clipe: new THREE.BoxGeometry(l * 0.6, M.clipe.altura, M.clipe.profundidade).translate(
      0,
      -a / 2 - M.clipe.altura / 2,
      M.clipe.profundidade / 2,
    ),
    // A alavanca gira em torno da base, no centro da face do nariz.
    alavanca: new THREE.BoxGeometry(larguraAlavanca, M.alavanca.altura, M.alavanca.profundidade).translate(
      0,
      0,
      M.alavanca.profundidade / 2,
    ),
  };
}

function geometriaPente(dentes: number): THREE.BufferGeometry {
  const { altura, profundidade, dente } = M.pente;
  const comprimento = dentes * M.passo;
  const partes = [caixa(comprimento - mm(2), altura, profundidade, 0, altura / 2, 0)];
  for (let i = 0; i < dentes; i++) {
    partes.push(caixa(dente, M.borneSuperior.altura, dente, (i - (dentes - 1) / 2) * M.passo, -M.borneSuperior.altura / 2, 0));
  }
  return mergeGeometries(partes)!;
}

function geometriaEspelho(): THREE.BufferGeometry {
  const { largura, altura, espessura, janela } = M.espelho;
  const s = new THREE.Shape();
  s.moveTo(-largura / 2, -altura / 2);
  s.lineTo(largura / 2, -altura / 2);
  s.lineTo(largura / 2, altura / 2);
  s.lineTo(-largura / 2, altura / 2);
  s.closePath();
  const furo = new THREE.Path();
  const x0 = janela.centroX - janela.largura / 2;
  const y0 = janela.centroY - janela.altura / 2;
  furo.moveTo(x0, y0);
  furo.lineTo(x0, y0 + janela.altura);
  furo.lineTo(x0 + janela.largura, y0 + janela.altura);
  furo.lineTo(x0 + janela.largura, y0);
  furo.closePath();
  s.holes.push(furo);
  const g = new THREE.ExtrudeGeometry(s, { depth: espessura, bevelEnabled: true, bevelThickness: mm(1), bevelSize: mm(1), bevelSegments: 1 });
  g.translate(0, 0, -espessura / 2);
  return g;
}

function geometriaBandeja(): THREE.BufferGeometry {
  const { largura: L, profundidade: P, altura: A, parede: e, borda: b } = M.bandeja;
  return mergeGeometries([
    caixa(L, A, P, 0, A / 2, 0),
    caixa(L, b, e, 0, A + b / 2, -P / 2 + e / 2),
    caixa(L, b, e, 0, A + b / 2, P / 2 - e / 2),
    caixa(e, b, P - 2 * e, -L / 2 + e / 2, A + b / 2, 0),
    caixa(e, b, P - 2 * e, L / 2 - e / 2, A + b / 2, 0),
  ])!;
}

/** Tudo o que a cena desenha, construído uma vez. */
export function criarBiblioteca() {
  const atlas = atlasDeEtiquetas();
  const rugosidade = plasticoFosco();
  rugosidade.repeat.set(14, 14);
  const escovado = metalEscovado();
  const chapa = chapaPintada();

  const plastico = (cor: number) =>
    new THREE.MeshStandardMaterial({ color: cor, roughness: 0.62, metalness: 0, roughnessMap: rugosidade });

  const materiais = {
    corpo: { geral: plastico(0x7b8190), dr: plastico(0xe9eef6), unipolar: plastico(0xf3f3ef) } as Record<TipoModulo, THREE.MeshStandardMaterial>,
    alavanca: {
      geral: new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.45 }),
      dr: new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.45 }),
      unipolar: new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.45 }),
    } as Record<TipoModulo, THREE.MeshStandardMaterial>,
    botaoTeste: new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 }),
    clipe: new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.5 }),
    /** O clipe da peça na mão muda de cor (seção 8). */
    clipeNaMao: new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x0e7490, roughness: 0.4 }),
    /** O clipe pisca nesta cor quando a orientação é recusada. */
    clipeAlerta: new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xb45309, roughness: 0.4 }),
    latao: new THREE.MeshStandardMaterial({ color: 0xc9a227, metalness: 0.85, roughness: 0.35 }),
    etiqueta: new THREE.MeshStandardMaterial({ map: atlas, roughness: 0.8 }),
    trilho: new THREE.MeshStandardMaterial({ color: 0xffffff, map: escovado, metalness: 0.85, roughness: 0.38 }),
    origem: new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.5 }),
    placa: new THREE.MeshStandardMaterial({ map: chapa, roughness: 0.75, metalness: 0.1 }),
    cobre: new THREE.MeshStandardMaterial({ color: 0xc97a45, metalness: 0.9, roughness: 0.3 }),
    borne: new THREE.MeshStandardMaterial({ color: 0x8a96a8, roughness: 0.6, roughnessMap: rugosidade }),
    espelho: new THREE.MeshStandardMaterial({ color: 0xeceef1, roughness: 0.55, roughnessMap: rugosidade }),
    bandeja: new THREE.MeshStandardMaterial({ color: 0x3a3f4b, roughness: 0.7 }),
    tampo: new THREE.MeshStandardMaterial({ color: 0x8b6b4a, roughness: 0.7 }),
    pe: new THREE.MeshStandardMaterial({ color: 0x4a3a2a, roughness: 0.7 }),
    led: new THREE.MeshStandardMaterial({ color: 0x334155, emissive: 0x000000, roughness: 0.3 }),
    contorno: new THREE.MeshBasicMaterial({ color: 0xf8fafc, side: THREE.BackSide, transparent: true, opacity: 0.9 }),
    contornoAmbar: new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.BackSide, transparent: true, opacity: 0.95 }),
    fantasma: new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.35, depthWrite: false }),
    marcaAlvo: new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.75, depthWrite: false }),
    marcaVizinha: new THREE.MeshBasicMaterial({ color: 0x0b0f19, transparent: true, opacity: 0.6, depthWrite: false }),
    marcaVazia: new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.85, depthWrite: false }),
  };

  const geometrias = {
    modulo: { 1: geometriasModulo(M.passo), 2: geometriasModulo(2 * M.passo) } as Record<1 | 2, GeometriasModulo>,
    botaoTeste: new THREE.BoxGeometry(mm(6), mm(5), mm(3)).translate(0, -mm(15), M.modulo.profundidade + mm(1.5)),
    etiqueta: M.etiqueta,
    trilho: geometriaTrilho(),
    origem: new THREE.BoxGeometry(mm(1.5), M.trilho.largura + mm(6), M.trilho.profundidade + mm(1)).translate(
      0,
      0,
      M.trilho.profundidade / 2,
    ),
    placa: new THREE.BoxGeometry(M.placa.largura, M.placa.altura, M.placa.espessura),
    pente: { 8: geometriaPente(8), 4: geometriaPente(4) } as Record<8 | 4, THREE.BufferGeometry>,
    borne: extrudarPerfil(perfilBorne(), M.borneTerminal.largura - M.perfil.folgaLateral),
    parafusoBorne: mergeGeometries([
      caixa(mm(4), mm(2), mm(4), 0, M.borneTerminal.altura / 2 + mm(1), mm(15)),
      caixa(mm(4), mm(2), mm(4), 0, -M.borneTerminal.altura / 2 - mm(1), mm(15)),
    ])!,
    espelho: geometriaEspelho(),
    bandeja: geometriaBandeja(),
    led: new THREE.CylinderGeometry(mm(4), mm(4), mm(3), 16).rotateX(Math.PI / 2),
    marca: new THREE.PlaneGeometry(M.passo - mm(1.5), mm(24)),
    marcaBorne: new THREE.PlaneGeometry(M.borneTerminal.largura - mm(1), mm(24)),
  };

  return { materiais, geometrias, texturas: { atlas, chapa, escovado, rugosidade } };
}

export type Biblioteca = ReturnType<typeof criarBiblioteca>;
