import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { MEDIDAS as M } from './cena/medidas';
import { contarInstancias, montarCena, type Montagem } from './cena/montagem';
import type { Regime } from './cena/orcamento';
import { PainelCusto } from './cena/painelCusto';
import { PainelTarefa } from './cena/painelTarefa';
import { Tarefa } from './cena/tarefa';

/** Quanto a placa anda na demonstração de parentesco, e a que velocidade. */
const DESLOCAMENTO_PLACA = 0.1; // m
const VELOCIDADE_PLACA = 0.05; // m/s: 2 s para ir, em qualquer máquina

/** No visor, a bancada fica à frente de quem está na origem do espaço `local-floor`. */
const BANCADA_NO_VISOR = new THREE.Vector3(0, 0, -0.45);

const BASE = import.meta.env.BASE_URL;

/**
 * Encapsula a cena, a câmera, a tarefa e os dois painéis de instrumento.
 */
export class XRScene {
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  readonly montagem: Montagem;
  readonly tarefa: Tarefa;
  readonly painel = new PainelCusto();
  readonly relatorio = new PainelTarefa();
  readonly luz: THREE.DirectionalLight;
  readonly grade: THREE.GridHelper;
  /** Centro do trilho no mundo, para a órbita mirar. */
  readonly alvo = new THREE.Vector3();
  /** Partes da mesa importada, quando carregar (somem no regime de câmera). */
  mesaImportada: THREE.Object3D | null = null;

  private readonly xPlacaInicial: number;
  private xPlacaAlvo: number;

  constructor() {
    this.scene.background = new THREE.Color(0x15161c);
    this.scene.name = 'cena';

    this.camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.01, 50);
    this.camera.position.set(0.2, 1.36, 0.78);

    this.luz = this.addLights();
    this.grade = new THREE.GridHelper(10, 20, 0x4f7cff, 0x2a2a35);
    this.grade.name = 'grade do chão';
    this.scene.add(this.grade);

    this.montagem = montarCena();
    this.scene.add(this.montagem.bancada);
    this.tarefa = new Tarefa(this.montagem);
    this.tarefa.avisos.escala = 2.5; // abre no regime de tela

    const { placa } = this.montagem;
    this.xPlacaInicial = placa.position.x;
    this.xPlacaAlvo = placa.position.x;
    this.scene.updateMatrixWorld(true);
    this.alvo.setFromMatrixPosition(this.montagem.trilho.matrixWorld);

    // Os painéis são instrumento, não peça: ficam presos à bancada (vão junto
    // para a mesa real na câmera), mas fora da contagem do inventário.
    const topo = M.bancada.alturaTampo;
    this.painel.objeto.position.set(-0.36, topo + 0.2, -0.17);
    this.painel.objeto.rotation.y = 0.45;
    this.relatorio.objeto.position.set(0.37, topo + 0.21, -0.17);
    this.relatorio.objeto.rotation.y = -0.45;
    this.montagem.bancada.add(this.painel.objeto, this.relatorio.objeto);
    this.painel.instancias = contarInstancias(this.scene);
  }

  private addLights(): THREE.DirectionalLight {
    const hemi = new THREE.HemisphereLight(0xffffff, 0x444455, 0.35);
    this.scene.add(hemi);

    const dir = new THREE.DirectionalLight(0xffffff, 1.6);
    dir.position.set(0.5, 2.2, 1.4);
    dir.target.position.set(0, M.bancada.alturaTampo, -0.1);
    dir.castShadow = true;
    dir.shadow.mapSize.set(1024, 1024);
    const c = dir.shadow.camera;
    c.left = c.bottom = -0.75;
    c.right = c.top = 0.75;
    c.near = 0.5;
    c.far = 4;
    dir.shadow.bias = -0.0004;
    dir.shadow.normalBias = 0.01;
    this.scene.add(dir, dir.target);
    return dir;
  }

  /** HDRI do Poly Haven como luz de ambiente (seção 12). Sem ele, fica a luz direta. */
  carregarAmbiente(renderer: THREE.WebGLRenderer): void {
    new HDRLoader().load(
      `${BASE}ambiente/studio_small_09_1k.hdr`,
      (hdr) => {
        const pmrem = new THREE.PMREMGenerator(renderer);
        this.scene.environment = pmrem.fromEquirectangular(hdr).texture;
        this.scene.environmentIntensity = 0.55;
        hdr.dispose();
        pmrem.dispose();
      },
      undefined,
      () => console.warn('[ambiente] HDRI não carregou; a cena segue só com a luz direta'),
    );
  }

  /**
   * A bancada importada ("Wooden Table 01", Poly Haven, CC0). O modelo é uma
   * mesa de centro de 1,80 × 0,66 × 0,55 m; vai para a medida da seção 4
   * (1,2 × 0,6 m, tampo a 0,9 m) por escala não uniforme. Enquanto carrega, ou
   * se não carregar, fica a mesa construída por código.
   */
  carregarBancada(aoCarregar: (raiz: THREE.Object3D) => void): void {
    new GLTFLoader().load(
      `${BASE}modelos/bancada/WoodenTable_01_1k.gltf`,
      (gltf) => {
        const raiz = gltf.scene;
        raiz.name = 'bancada:modelo';
        const caixa = new THREE.Box3().setFromObject(raiz);
        const tamanho = caixa.getSize(new THREE.Vector3());
        raiz.scale.set(M.bancada.largura / tamanho.x, M.bancada.alturaTampo / tamanho.y, M.bancada.profundidade / tamanho.z);
        const centro = caixa.getCenter(new THREE.Vector3()).multiply(raiz.scale);
        raiz.position.set(-centro.x, -caixa.min.y * raiz.scale.y, -centro.z);
        raiz.traverse((o) => {
          const malha = o as THREE.Mesh;
          if (malha.isMesh) {
            malha.receiveShadow = true;
            malha.castShadow = true;
            malha.raycast = () => {};
          }
        });
        for (const o of this.montagem.mesaSimples) o.visible = false;
        this.montagem.bancada.add(raiz);
        this.mesaImportada = raiz;
        aoCarregar(raiz);
      },
      undefined,
      () => console.warn('[bancada] modelo importado não carregou; fica a mesa construída por código'),
    );
  }

  /** Ajustes de cada regime ao entrar e sair das sessões imersivas. */
  entrarNoRegime(regime: Regime): void {
    const { bancada, bandeja } = this.montagem;
    this.grade.visible = regime === 'tela';
    this.tarefa.avisos.escala = regime === 'tela' ? 2.5 : 1;
    if (regime === 'visor') {
      bancada.position.copy(BANCADA_NO_VISOR);
    } else if (regime === 'tela') {
      bancada.position.set(0, 0, 0);
      bancada.quaternion.identity();
    }
    // A bandeja volta ao lugar de projeto em toda troca de regime.
    bandeja.position.set(0.42, M.bancada.alturaTampo, 0.02);
    bandeja.quaternion.identity();
  }

  /**
   * No visor, se a pessoa se afasta mais de 1,5 m da placa, a bandeja vem
   * para junto dela, à direita e na altura da cintura (seção 11).
   */
  acompanharPessoa(cabeca: THREE.Vector3, frente: THREE.Vector3): void {
    const { placa, bandeja, bancada } = this.montagem;
    const placaNoMundo = placa.getWorldPosition(new THREE.Vector3());
    const distancia = Math.hypot(cabeca.x - placaNoMundo.x, cabeca.z - placaNoMundo.z);
    if (distancia <= M.alcance.afastamentoBandeja) return;
    const direita = new THREE.Vector3(-frente.z, 0, frente.x).normalize();
    const lugar = cabeca.clone().addScaledVector(direita, 0.3).addScaledVector(frente.setY(0).normalize(), 0.35);
    lugar.y = cabeca.y - 0.55;
    bandeja.position.copy(bancada.worldToLocal(lugar));
  }

  /** Demonstração do Módulo 03: a placa anda, e o que está preso ao trilho vai junto. */
  alternarPlaca(): void {
    const { placa } = this.montagem;
    const longe = Math.abs(this.xPlacaAlvo - this.xPlacaInicial) > 1e-6;
    this.xPlacaAlvo = longe ? this.xPlacaInicial : this.xPlacaInicial - DESLOCAMENTO_PLACA;
    placa.userData.emMovimento = true;
  }

  /** Avança tudo o que se move por `delta` segundos. Nada aqui conta quadros. */
  update(delta: number, agora: number): void {
    const { placa } = this.montagem;
    if (placa.userData.emMovimento) {
      placa.position.x = aproximar(placa.position.x, this.xPlacaAlvo, VELOCIDADE_PLACA * delta);
      if (placa.position.x === this.xPlacaAlvo) placa.userData.emMovimento = false;
    }
    this.tarefa.update(delta, agora);
  }
}

function aproximar(atual: number, alvo: number, passo: number): number {
  const falta = alvo - atual;
  return Math.abs(falta) <= passo ? alvo : atual + Math.sign(falta) * passo;
}
