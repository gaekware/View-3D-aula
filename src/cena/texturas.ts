import * as THREE from 'three';

/**
 * Texturas feitas pelo grupo, desenhadas em canvas na abertura da página.
 * Nenhuma passa de 1024 × 1024 (seção 10). O tamanho é parâmetro porque o
 * item 2 da ordem de degradação pede a mesma textura em 512 × 512.
 */

/** Texto de cada etiqueta, na ordem de montagem: geral, DR, oito circuitos. */
export const TEXTOS_ETIQUETA = [
  ['GERAL', '40 A'],
  ['DR', '30 mA'],
  ['C1', 'ILUM'],
  ['C2', 'TUG'],
  ['C3', 'CHUV'],
  ['C4', 'COZ'],
  ['C5', 'LAV'],
  ['C6', 'AR'],
  ['C7', 'FORNO'],
  ['C8', 'RES'],
] as const;

export const CORES_ETIQUETA = [
  '#ef4444', '#f59e0b', '#84cc16', '#10b981', '#06b6d4',
  '#3b82f6', '#8b5cf6', '#d946ef', '#f43f5e', '#64748b',
];

/** O atlas: 5 colunas × 2 linhas, uma célula por etiqueta. */
export const ATLAS = { colunas: 5, linhas: 2 } as const;

function canvas(largura: number, altura: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = largura;
  c.height = altura;
  return [c, c.getContext('2d')!];
}

function textura(c: HTMLCanvasElement, cor = true): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  if (cor) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Um único atlas para as dez etiquetas: é a "repetição barata" da seção 10. */
export function atlasDeEtiquetas(lado = 1024): THREE.CanvasTexture {
  const [c, g] = canvas(lado, lado / 4);
  const w = c.width / ATLAS.colunas;
  const h = c.height / ATLAS.linhas;
  TEXTOS_ETIQUETA.forEach(([titulo, sub], i) => {
    const x = (i % ATLAS.colunas) * w;
    const y = Math.floor(i / ATLAS.colunas) * h;
    g.fillStyle = '#f8f8f4';
    g.fillRect(x, y, w, h);
    g.fillStyle = CORES_ETIQUETA[i];
    g.fillRect(x, y, w, h * 0.22);
    g.fillStyle = '#111';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `bold ${Math.round(h * 0.38)}px system-ui, sans-serif`;
    g.fillText(titulo, x + w / 2, y + h * 0.52);
    g.font = `${Math.round(h * 0.22)}px system-ui, sans-serif`;
    g.fillText(sub, x + w / 2, y + h * 0.84);
    g.strokeStyle = '#999';
    g.lineWidth = 2;
    g.strokeRect(x + 1, y + 1, w - 2, h - 2);
  });
  return textura(c);
}

/** Coordenadas de textura da célula `i` do atlas, para um PlaneGeometry. */
export function uvDaCelula(geometria: THREE.PlaneGeometry, i: number): void {
  const u0 = (i % ATLAS.colunas) / ATLAS.colunas;
  const u1 = u0 + 1 / ATLAS.colunas;
  // O canvas desenha de cima para baixo; a textura lê v de baixo para cima.
  const linha = Math.floor(i / ATLAS.colunas);
  const v1 = 1 - linha / ATLAS.linhas;
  const v0 = v1 - 1 / ATLAS.linhas;
  const uv = geometria.attributes.uv as THREE.BufferAttribute;
  // Ordem dos vértices do PlaneGeometry 1×1: sup-esq, sup-dir, inf-esq, inf-dir.
  uv.setXY(0, u0, v1);
  uv.setXY(1, u1, v1);
  uv.setXY(2, u0, v0);
  uv.setXY(3, u1, v0);
  uv.needsUpdate = true;
}

/** Ruído determinístico: a mesma textura em toda abertura da página. */
function aleatorio(semente: number): () => number {
  let s = semente >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Metal escovado do trilho: riscos longos ao longo do comprimento. */
export function metalEscovado(lado = 1024): THREE.CanvasTexture {
  const [c, g] = canvas(lado, lado / 8);
  const r = aleatorio(7);
  g.fillStyle = '#b9bdc4';
  g.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < 1400; i++) {
    const y = r() * c.height;
    const tom = 160 + Math.floor(r() * 80);
    g.strokeStyle = `rgba(${tom},${tom},${tom + 6},${0.25 + r() * 0.3})`;
    g.lineWidth = 0.5 + r();
    g.beginPath();
    const x = r() * c.width;
    g.moveTo(x, y);
    g.lineTo(x + 60 + r() * 400, y + (r() - 0.5) * 0.6);
    g.stroke();
  }
  const t = textura(c);
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

/** Chapa pintada da placa de fundo, com pontilhado de pintura epóxi. */
export function chapaPintada(lado = 1024): THREE.CanvasTexture {
  const [c, g] = canvas(lado, lado);
  const r = aleatorio(11);
  g.fillStyle = '#d9d4c7';
  g.fillRect(0, 0, c.width, c.height);
  const pontos = lado * 30;
  for (let i = 0; i < pontos; i++) {
    const tom = 195 + Math.floor(r() * 40);
    g.fillStyle = `rgba(${tom},${tom - 4},${tom - 14},0.5)`;
    g.fillRect(r() * c.width, r() * c.height, 1.5, 1.5);
  }
  // Furação de fixação nos quatro cantos, como numa placa de montagem real.
  g.fillStyle = '#7d7868';
  const m = lado * 0.04;
  for (const [x, y] of [[m, m], [lado - m, m], [m, lado - m], [lado - m, lado - m]]) {
    g.beginPath();
    g.arc(x, y, lado * 0.012, 0, Math.PI * 2);
    g.fill();
  }
  return textura(c);
}

/** Rugosidade levemente irregular do plástico dos módulos (só canal de dado). */
export function plasticoFosco(lado = 256): THREE.CanvasTexture {
  const [c, g] = canvas(lado, lado);
  const r = aleatorio(3);
  const img = g.createImageData(lado, lado);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 150 + Math.floor(r() * 40);
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = textura(c, false);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Mancha radial para a sombra de contato sob a peça na mão. */
export function manchaRadial(lado = 128): THREE.CanvasTexture {
  const [c, g] = canvas(lado, lado);
  const grad = g.createRadialGradient(lado / 2, lado / 2, 0, lado / 2, lado / 2, lado / 2);
  grad.addColorStop(0, 'rgba(0,0,0,0.65)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, lado, lado);
  return textura(c);
}

/** Reduz uma textura de imagem já carregada para `lado` × `lado`. */
export function reduzir(original: THREE.Texture, lado: number): THREE.Texture {
  const imagem = original.image as CanvasImageSource & { width: number; height: number };
  if (!imagem || !imagem.width) return original;
  const [c, g] = canvas(Math.min(lado, imagem.width), Math.min(lado, imagem.height));
  g.drawImage(imagem, 0, 0, c.width, c.height);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = original.colorSpace;
  t.wrapS = original.wrapS;
  t.wrapT = original.wrapT;
  t.flipY = original.flipY;
  t.repeat.copy(original.repeat);
  t.offset.copy(original.offset);
  t.channel = original.channel;
  return t;
}
