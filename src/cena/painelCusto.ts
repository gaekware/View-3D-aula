import * as THREE from 'three';
import { PISO_QUADRO_MS, TETO_QUADRO_MS, TETO_TRIANGULOS, type Regime } from './orcamento';
import type { TrocaDePai } from './reparentar';

/**
 * Indicador de custo do quadro desenhado dentro da cena: um plano com textura
 * de canvas. Um painel em HTML por cima da página não aparece no visor, e é
 * no visor que o custo mais importa; um objeto da cena aparece nos três regimes.
 *
 * Mede duas coisas diferentes, e as duas aparecem:
 * - intervalo: tempo entre um quadro e o seguinte. É o que a pessoa sente, mas
 *   fica preso à taxa do monitor (16,7 ms num monitor de 60 Hz, sobre ou não).
 * - trabalho: tempo de CPU gasto em atualizar e mandar desenhar. É a folga
 *   real que sobra dentro do teto. Não inclui o tempo da placa de vídeo.
 */
export class PainelCusto {
  readonly objeto: THREE.Mesh;

  private readonly canvas = document.createElement('canvas');
  private readonly ctx: CanvasRenderingContext2D;
  private readonly textura: THREE.CanvasTexture;

  private readonly intervalos: number[] = [];
  private readonly trabalhos: number[] = [];
  private triangulos = 0;
  private chamadas = 0;
  private ultimaPintura = 0;

  regime: Regime = 'tela';
  modo = 'tempo';
  lenta = false;
  instancias = 0;
  troca: TrocaDePai | null = null;
  /** Nível da ordem de degradação da seção 10, e por que foi tomado. */
  degradacao = 'degradação 0';

  constructor(largura = 0.3, altura = 0.253) {
    this.canvas.width = 640;
    this.canvas.height = 540;
    this.ctx = this.canvas.getContext('2d')!;
    this.textura = new THREE.CanvasTexture(this.canvas);
    this.textura.colorSpace = THREE.SRGBColorSpace;

    this.objeto = new THREE.Mesh(
      new THREE.PlaneGeometry(largura, altura),
      new THREE.MeshBasicMaterial({ map: this.textura, toneMapped: false }),
    );
    this.objeto.name = 'painel de custo';
  }

  /** Chamado uma vez por quadro, depois do render. */
  registrar(intervaloMs: number, trabalhoMs: number, info: THREE.WebGLInfo['render'], agora: number): void {
    if (intervaloMs > 0) guardar(this.intervalos, intervaloMs);
    guardar(this.trabalhos, trabalhoMs);
    this.triangulos = info.triangles;
    this.chamadas = info.calls;

    // Repintar o canvas e reenviar a textura a cada quadro custaria mais do que
    // o resto da cena; quatro vezes por segundo basta para leitura humana.
    if (agora - this.ultimaPintura >= 250) {
      this.ultimaPintura = agora;
      this.pintar();
    }
  }

  private pintar(): void {
    const c = this.ctx;
    const { width: w, height: h } = this.canvas;
    const teto = TETO_QUADRO_MS[this.regime];
    const intervalo = media(this.intervalos);
    const pior = Math.max(0, ...this.intervalos);
    const trabalho = media(this.trabalhos);
    const acima = intervalo > teto + 0.5;

    c.fillStyle = '#0e0f13';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = acima ? '#ef4444' : '#22c55e';
    c.lineWidth = 8;
    c.strokeRect(4, 4, w - 8, h - 8);

    let y = 48;
    const linha = (texto: string, cor = '#f2f4f8', tamanho = 28): void => {
      c.fillStyle = cor;
      c.font = `${tamanho}px ui-monospace, Consolas, monospace`;
      c.fillText(texto, 24, y);
      y += tamanho + 10;
    };

    linha(`CUSTO DO QUADRO · regime ${this.regime}`, '#a8b0c2', 26);
    linha(`intervalo ${fmt(intervalo)} ms  teto ${fmt(teto)}`, acima ? '#ef4444' : '#22c55e', 32);
    linha(`pior      ${fmt(pior)} ms  piso ${fmt(PISO_QUADRO_MS)}`, pior > PISO_QUADRO_MS ? '#f59e0b' : '#f2f4f8');
    linha(`trabalho  ${fmt(trabalho)} ms (CPU)`);
    linha(`quadros/s ${intervalo > 0 ? Math.round(1000 / intervalo) : '--'}`);
    linha(`triângulos ${this.triangulos.toLocaleString('pt-BR')} / ${TETO_TRIANGULOS.toLocaleString('pt-BR')}`);
    linha(`chamadas ${this.chamadas} · instâncias ${this.instancias}`);
    linha(`avanço por ${this.modo}${this.lenta ? ' · MÁQUINA LENTA' : ''}`, this.modo === 'quadros' || this.lenta ? '#f59e0b' : '#a8b0c2');
    linha(this.degradacao, this.degradacao.endsWith(' 0') ? '#a8b0c2' : '#f59e0b', 24);

    if (this.troca) {
      const t = this.troca;
      linha(`troca: ${t.objeto}  ${t.de} → ${t.para}`, '#8fb0ff', 24);
      linha(`antes  ${vetorMm(t.mundoAntes)}`, '#a8b0c2', 22);
      linha(`depois ${vetorMm(t.mundoDepois)}  |Δ| ${(t.desvio * 1000).toFixed(4)} mm`, '#a8b0c2', 22);
    }

    this.textura.needsUpdate = true;
  }
}

const JANELA = 60;

function guardar(lista: number[], valor: number): void {
  lista.push(valor);
  if (lista.length > JANELA) lista.shift();
}

function media(lista: number[]): number {
  return lista.length ? lista.reduce((s, v) => s + v, 0) / lista.length : 0;
}

function fmt(ms: number): string {
  return ms.toFixed(1).replace('.', ',').padStart(5);
}

export function vetorMm(v: THREE.Vector3): string {
  const f = (n: number) => (n * 1000).toFixed(1);
  return `(${f(v.x)}, ${f(v.y)}, ${f(v.z)}) mm`;
}
