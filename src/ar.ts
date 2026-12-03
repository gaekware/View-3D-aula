import * as THREE from 'three';
import type { Montagem } from './cena/montagem';

/**
 * O regime de câmera (seções 9 e 11).
 *
 * - Espaço `local`, e a cena posta no ponto de hit-test sobre a mesa, de
 *   frente para quem segura o celular. Com a feature `anchors`, a posição é
 *   presa a uma âncora e relida dela a cada quadro.
 * - A bancada modelada e o fundo da bandeja somem: a mesa real os substitui.
 * - Rastreamento perdido: o quadro congela na última pose, escurece 40% e
 *   ganha um aro na borda. Voltando em até 10 s, retoma na mesma âncora;
 *   passados 10 s, oferece reancorar, com a montagem preservada.
 */

const ESPERA_PARA_REANCORAR = 10_000; // ms

export interface Sobreposicao {
  raiz: HTMLElement;
  dica: HTMLElement;
  aro: HTMLElement;
  reancorar: HTMLButtonElement;
}

export class RegimeCamera {
  ancorado = false;
  /** Partes da mesa modelada, que a mesa real substitui. */
  mesa: THREE.Object3D[] = [];

  private readonly reticulo: THREE.Mesh;
  private fonteHitTest: XRHitTestSource | null = null;
  private pedindoFonte = false;
  private ancora: XRAnchor | null = null;
  private perdidoDesde = 0;
  private escuro = false;
  private fundoDaCena: THREE.Color | THREE.Texture | null = null;
  private readonly poseColocada = new THREE.Matrix4();

  constructor(
    private readonly renderer: THREE.WebGLRenderer,
    private readonly cena: THREE.Scene,
    private readonly m: Montagem,
    private readonly ui: Sobreposicao,
  ) {
    this.reticulo = new THREE.Mesh(
      new THREE.RingGeometry(0.06, 0.075, 40).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0x4f7cff }),
    );
    this.reticulo.matrixAutoUpdate = false;
    this.reticulo.visible = false;
    cena.add(this.reticulo);

    ui.reancorar.addEventListener('click', () => this.reancorar());
    // Toques nos botões da sobreposição não viram "select" da sessão.
    ui.raiz.querySelectorAll('button').forEach((b) => b.addEventListener('beforexrselect', (e) => e.preventDefault()));
  }

  iniciar(sessao: XRSession): void {
    this.ancorado = false;
    this.fundoDaCena = this.cena.background;
    this.cena.background = null;
    for (const o of this.mesa) o.visible = false;
    this.m.fundoBandeja.visible = false;
    this.m.bancada.visible = false;
    this.ui.raiz.hidden = false;
    this.dica('Aponte para a mesa e toque para pôr o quadro.');
    sessao.addEventListener('select', () => this.selecionar());
  }

  terminar(): void {
    this.fonteHitTest?.cancel();
    this.fonteHitTest = null;
    this.pedindoFonte = false;
    this.ancora?.delete();
    this.ancora = null;
    this.ancorado = false;
    this.reticulo.visible = false;
    this.escurecer(false);
    this.cena.background = this.fundoDaCena;
    for (const o of this.mesa) o.visible = true;
    this.m.fundoBandeja.visible = true;
    this.m.bancada.visible = true;
    this.m.bancada.position.set(0, 0, 0);
    this.m.bancada.quaternion.identity();
    this.ui.raiz.hidden = true;
    this.ui.aro.hidden = true;
    this.ui.reancorar.hidden = true;
  }

  private dica(texto: string): void {
    this.ui.dica.textContent = texto;
    this.ui.dica.hidden = !texto;
  }

  private selecionar(): void {
    if (this.ancorado || !this.reticulo.visible) return;
    const pose = new THREE.Matrix4().copy(this.reticulo.matrix);
    const posicao = new THREE.Vector3().setFromMatrixPosition(pose);

    // De frente para quem segura o celular: só o giro em torno da vertical.
    const camera = this.renderer.xr.getCamera().getWorldPosition(new THREE.Vector3());
    const giro = new THREE.Quaternion().setFromAxisAngle(EIXO_Y, Math.atan2(camera.x - posicao.x, camera.z - posicao.z));
    this.poseColocada.compose(posicao, giro, UM);
    this.ancorado = true;
    this.colocar();
    this.dica('');
    this.ui.reancorar.hidden = true;

    const frame = this.renderer.xr.getFrame();
    const espaco = this.renderer.xr.getReferenceSpace();
    if (frame?.createAnchor && espaco) {
      const t = new XRRigidTransform(
        { x: posicao.x, y: posicao.y, z: posicao.z },
        { x: giro.x, y: giro.y, z: giro.z, w: giro.w },
      );
      frame
        .createAnchor(t, espaco)
        ?.then((a) => {
          this.ancora?.delete();
          this.ancora = a;
        })
        .catch(() => console.info('[câmera] âncora recusada; a cena fica presa ao espaço local'));
    }
  }

  /** O pé da placa vai para o ponto da mesa; a bancada, que é a raiz, vem junto. */
  private colocar(): void {
    const posicao = new THREE.Vector3();
    const giro = new THREE.Quaternion();
    this.poseColocada.decompose(posicao, giro, new THREE.Vector3());
    const peDaPlaca = this.m.placa.position.clone().applyQuaternion(giro);
    this.m.bancada.quaternion.copy(giro);
    this.m.bancada.position.copy(posicao).sub(peDaPlaca);
    this.m.bancada.visible = true;
  }

  private reancorar(): void {
    this.ancora?.delete();
    this.ancora = null;
    this.ancorado = false;
    this.ui.reancorar.hidden = true;
    this.dica('Aponte de novo para a mesa e toque. A montagem continua como está.');
  }

  /** Escurece o quadro 40% enquanto o rastreamento está perdido. */
  private escurecer(sim: boolean): void {
    if (sim === this.escuro) return;
    this.escuro = sim;
    this.m.bancada.traverse((o) => {
      const material = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
      if (!material || !('color' in material) || !material.color) return;
      if (sim && !material.userData.corClara) {
        material.userData.corClara = material.color.clone();
        material.color.multiplyScalar(0.6);
      } else if (!sim && material.userData.corClara) {
        material.color.copy(material.userData.corClara);
        delete material.userData.corClara;
      }
    });
  }

  update(frame: XRFrame): void {
    const sessao = this.renderer.xr.getSession();
    const espaco = this.renderer.xr.getReferenceSpace();
    if (!sessao || !espaco) return;

    if (!this.fonteHitTest && !this.pedindoFonte) {
      this.pedindoFonte = true;
      sessao.requestReferenceSpace('viewer').then((viewer) =>
        sessao.requestHitTestSource?.({ space: viewer })?.then((fonte) => (this.fonteHitTest = fonte)),
      );
    }

    // Rastreamento: sem pose, ou com posição só estimada, está perdido.
    const pose = frame.getViewerPose(espaco);
    const perdido = !pose || pose.emulatedPosition;
    const agora = performance.now();
    if (perdido) {
      if (!this.perdidoDesde) this.perdidoDesde = agora;
      this.escurecer(true);
      this.ui.aro.hidden = false;
      if (this.ancorado && agora - this.perdidoDesde > ESPERA_PARA_REANCORAR) this.ui.reancorar.hidden = false;
      return; // congela: nem âncora nem retículo se movem
    }
    if (this.perdidoDesde) {
      if (agora - this.perdidoDesde > ESPERA_PARA_REANCORAR && this.ancorado) this.ui.reancorar.hidden = false;
      this.perdidoDesde = 0;
      this.escurecer(false);
      this.ui.aro.hidden = true;
    }

    if (this.ancorado) {
      this.reticulo.visible = false;
      if (this.ancora) {
        const p = frame.getPose(this.ancora.anchorSpace, espaco);
        if (p) {
          this.poseColocada.fromArray(p.transform.matrix);
          this.colocar();
        }
      }
      return;
    }

    if (!this.fonteHitTest) return;
    const acertos = frame.getHitTestResults(this.fonteHitTest);
    const p = acertos[0]?.getPose(espaco);
    this.reticulo.visible = !!p;
    if (p) this.reticulo.matrix.fromArray(p.transform.matrix);
  }
}

const EIXO_Y = new THREE.Vector3(0, 1, 0);
const UM = new THREE.Vector3(1, 1, 1);

/**
 * O botão do regime de câmera, no lugar do ARButton: precisa tratar a
 * permissão negada como a seção 11 pede, e o ARButton não distingue isso.
 */
export function criarBotaoCamera(opcoes: {
  botao: HTMLButtonElement;
  nota: HTMLElement;
  sobreposicao: HTMLElement;
  iniciar: (sessao: XRSession) => Promise<void>;
}): void {
  const { botao, nota, sobreposicao, iniciar } = opcoes;
  let negacoes = 0;

  const indisponivel = (texto: string) => {
    botao.disabled = true;
    botao.textContent = 'CÂMERA INDISPONÍVEL';
    nota.innerHTML = `${texto} <a href="/dispositivos.html">Ver o que o aparelho respondeu</a>.`;
  };

  if (!('xr' in navigator) || !navigator.xr) {
    indisponivel(window.isSecureContext ? 'Este navegador não expõe WebXR.' : 'A página não está em contexto seguro (HTTPS): o WebXR nem chega a existir.');
    return;
  }
  navigator.xr
    .isSessionSupported('immersive-ar')
    .then((sim) => {
      if (!sim) indisponivel('O aparelho respondeu que não faz o regime de câmera (immersive-ar).');
    })
    .catch((e: Error) => indisponivel(`A pergunta foi barrada antes de chegar ao aparelho (${e.name}).`));

  botao.addEventListener('click', async () => {
    try {
      const sessao = await navigator.xr!.requestSession('immersive-ar', {
        requiredFeatures: ['hit-test'],
        optionalFeatures: ['anchors', 'dom-overlay'],
        domOverlay: { root: sobreposicao },
      });
      nota.textContent = '';
      await iniciar(sessao);
    } catch (e) {
      const erro = e as DOMException;
      if (erro.name === 'NotAllowedError' || erro.name === 'SecurityError') {
        negacoes++;
        if (negacoes >= 2) {
          botao.hidden = true;
          nota.textContent =
            'A câmera foi negada duas vezes. Insistir daqui não funciona: reative a permissão nas configurações do navegador (o cadeado ao lado do endereço) e recarregue a página. A montagem continua aqui, no regime de tela.';
        } else {
          botao.textContent = 'PEDIR A CÂMERA DE NOVO';
          nota.textContent = 'A permissão de câmera foi negada. A cena continua no regime de tela, com a montagem como estava.';
        }
      } else {
        nota.textContent = `A sessão de câmera não abriu: ${erro.name} — ${erro.message}`;
      }
    }
  });
}
