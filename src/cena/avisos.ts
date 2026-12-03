import * as THREE from 'three';
import { MEDIDAS as M } from './medidas';

/**
 * Etiquetas de recusa (seção 8): objetos de 40 mm presos ao trilho ou à peça,
 * com no máximo cinco palavras. Não são texto flutuando na tela — são peças
 * da cena, e por isso aparecem iguais nos três regimes.
 *
 * Ficam sempre paralelas à placa, mesmo presas a uma peça de cabeça para
 * baixo: o aviso que diz "o clipe fica embaixo" não pode estar ele próprio
 * de cabeça para baixo.
 */

export type TomDeAviso = 'ambar' | 'verde' | 'azul';

const FUNDO: Record<TomDeAviso, string> = { ambar: '#f59e0b', verde: '#16a34a', azul: '#2563eb' };
const DURACAO = 2.6; // s

interface Aviso {
  malha: THREE.Mesh;
  ctx: CanvasRenderingContext2D;
  textura: THREE.CanvasTexture;
  restante: number;
  texto: string;
}

export class Avisos {
  /**
   * Escala no regime de tela. A 0,6 m, 40 mm ocupam cerca de 45 pixels de
   * largura: ilegível com cinco palavras. No visor e na câmera a pessoa chega
   * perto, e o tamanho volta a ser o da seção 8.
   */
  escala = 1;
  /** Último aviso mostrado, para o relatório da tarefa. */
  ultimo = '';

  private readonly pool: Aviso[] = [];
  private readonly referencia: THREE.Object3D;

  /** `referencia` é o objeto cuja orientação os avisos copiam (o trilho). */
  constructor(referencia: THREE.Object3D) {
    this.referencia = referencia;
    for (let i = 0; i < 4; i++) this.pool.push(this.criar());
  }

  private criar(): Aviso {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    const textura = new THREE.CanvasTexture(canvas);
    textura.colorSpace = THREE.SRGBColorSpace;
    const malha = new THREE.Mesh(
      new THREE.PlaneGeometry(M.aviso.largura, M.aviso.altura),
      new THREE.MeshBasicMaterial({ map: textura, transparent: true, depthTest: false, toneMapped: false }),
    );
    malha.name = 'aviso';
    malha.renderOrder = 10;
    malha.visible = false;
    malha.raycast = () => {};
    malha.userData.instrumento = true;
    return { malha, ctx: canvas.getContext('2d')!, textura, restante: 0, texto: '' };
  }

  mostrar(texto: string, pai: THREE.Object3D, local: THREE.Vector3, tom: TomDeAviso = 'ambar'): void {
    if (texto.split(/\s+/).length > 5) console.warn(`Aviso com mais de cinco palavras: "${texto}"`);
    // Reaproveita o aviso de mesmo texto, ou o mais antigo.
    const aviso =
      this.pool.find((a) => a.restante > 0 && a.texto === texto) ??
      this.pool.reduce((velho, a) => (a.restante < velho.restante ? a : velho));
    this.pintar(aviso, texto, tom);
    aviso.restante = DURACAO;
    aviso.texto = texto;
    aviso.malha.position.copy(local);
    aviso.malha.scale.setScalar(this.escala);
    pai.add(aviso.malha);
    aviso.malha.visible = true;
    this.ultimo = texto;
  }

  private pintar(a: Aviso, texto: string, tom: TomDeAviso): void {
    const c = a.ctx;
    const { width: w, height: h } = c.canvas;
    c.clearRect(0, 0, w, h);
    c.fillStyle = FUNDO[tom];
    c.beginPath();
    c.roundRect(4, 4, w - 8, h - 8, 22);
    c.fill();
    c.fillStyle = tom === 'ambar' ? '#111' : '#fff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    let tamanho = 64;
    do {
      c.font = `bold ${tamanho}px system-ui, sans-serif`;
      tamanho -= 2;
    } while (c.measureText(texto).width > w - 40 && tamanho > 20);
    c.fillText(texto, w / 2, h / 2 + 2);
    a.textura.needsUpdate = true;
  }

  limpar(): void {
    for (const a of this.pool) {
      a.restante = 0;
      a.malha.visible = false;
      a.malha.removeFromParent();
    }
  }

  update(delta: number): void {
    this.referencia.getWorldQuaternion(qRef);
    for (const a of this.pool) {
      if (a.restante <= 0) continue;
      a.restante -= delta;
      const material = a.malha.material as THREE.MeshBasicMaterial;
      material.opacity = Math.min(1, a.restante / 0.4);
      if (a.restante <= 0) {
        a.malha.visible = false;
        a.malha.removeFromParent();
        continue;
      }
      // Paralelo à placa, qualquer que seja a orientação do pai.
      a.malha.parent?.getWorldQuaternion(qPai);
      a.malha.quaternion.copy(qPai.invert()).multiply(qRef);
    }
  }
}

const qRef = new THREE.Quaternion();
const qPai = new THREE.Quaternion();
