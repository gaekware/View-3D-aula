import * as THREE from 'three';
import { contarInstancias, lugarNoTrilho, montarCena, type Modulo, type Montagem } from './cena/montagem';
import { PainelCusto, vetorMm } from './cena/painelCusto';
import { trocarDePai, type TrocaDePai } from './cena/reparentar';

/** Quanto a placa anda na demonstração de parentesco, e a que velocidade. */
const DESLOCAMENTO_PLACA = 0.1; // m
const VELOCIDADE_PLACA = 0.05; // m/s: 2 s para ir, em qualquer máquina
const VELOCIDADE_PECA = 0.15; // m/s

/**
 * Encapsula a cena, a câmera e as ações da demonstração do Módulo 03.
 * `interactive` é a lista de objetos que os controllers podem apontar/pegar.
 */
export class XRScene {
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  readonly montagem: Montagem;
  readonly interactive: THREE.Object3D[];
  readonly painel = new PainelCusto();
  /** Centro da placa no mundo, para a órbita mirar. */
  readonly alvo = new THREE.Vector3();

  private readonly xPlacaInicial: number;
  private xPlacaAlvo: number;
  private montados = 0;

  constructor() {
    this.scene.background = new THREE.Color(0x101015);
    this.scene.name = 'cena';

    this.camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.01, 50);
    this.camera.position.set(0.12, 1.34, 0.85);

    this.addLights();
    this.scene.add(new THREE.GridHelper(10, 20, 0x4f7cff, 0x2a2a35));

    this.montagem = montarCena();
    this.scene.add(this.montagem.bancada);
    this.interactive = this.montagem.pegaveis;

    const { placa } = this.montagem;
    this.xPlacaInicial = placa.position.x;
    this.xPlacaAlvo = placa.position.x;
    this.scene.updateMatrixWorld(true);
    this.alvo.setFromMatrixPosition(this.montagem.trilho.matrixWorld);

    // O painel é instrumento, não peça: fica fora da árvore da bancada, e por
    // isso fora da contagem do inventário.
    this.painel.objeto.position.set(-0.42, 1.14, -0.2);
    this.painel.objeto.rotation.y = 0.35;
    this.scene.add(this.painel.objeto);
    this.painel.instancias = contarInstancias(this.scene);
  }

  private addLights(): void {
    const hemi = new THREE.HemisphereLight(0xffffff, 0x444455, 1.0);
    hemi.position.set(0, 1, 0);
    this.scene.add(hemi);

    const dir = new THREE.DirectionalLight(0xffffff, 1.5);
    dir.position.set(1, 3, 2);
    this.scene.add(dir);
  }

  /** Demonstração 2: a placa anda, e o que está preso ao trilho vai junto. */
  alternarPlaca(): void {
    const { placa } = this.montagem;
    const longe = Math.abs(this.xPlacaAlvo - this.xPlacaInicial) > 1e-6;
    this.xPlacaAlvo = longe ? this.xPlacaInicial : this.xPlacaInicial - DESLOCAMENTO_PLACA;
    placa.userData.emMovimento = true;
  }

  /**
   * Demonstração 3: o próximo módulo, na ordem da seção 6, troca a bandeja
   * pelo trilho. A troca preserva a posição no mundo; só depois ele desliza
   * até o seu lugar, já em coordenadas do trilho.
   */
  encaixarProximo(): TrocaDePai | null {
    const modulo = this.montagem.modulos[this.montados];
    if (!modulo) return null;
    this.montados++;
    const troca = trocarDePai(modulo.raiz, this.montagem.trilho);
    modulo.raiz.userData.destino = lugarNoTrilho(modulo);
    return this.registrarTroca(troca);
  }

  /** O caminho inverso: todos os módulos voltam para a bandeja. */
  devolverTodos(): TrocaDePai | null {
    let ultima: TrocaDePai | null = null;
    for (const modulo of this.montagem.modulos) {
      if (modulo.raiz.parent === this.montagem.bandeja) continue;
      ultima = trocarDePai(modulo.raiz, this.montagem.bandeja);
      modulo.raiz.userData.destino = modulo.lugarNaBandeja.clone();
    }
    this.montados = 0;
    return ultima ? this.registrarTroca(ultima) : null;
  }

  private registrarTroca(troca: TrocaDePai): TrocaDePai {
    this.painel.troca = troca;
    console.log(
      `[troca de pai] ${troca.objeto}: ${troca.de} -> ${troca.para}\n` +
        `  mundo antes  ${vetorMm(troca.mundoAntes)}\n` +
        `  mundo depois ${vetorMm(troca.mundoDepois)}\n` +
        `  desvio ${(troca.desvio * 1000).toExponential(2)} mm`,
    );
    return troca;
  }

  /** Avança tudo o que se move por `delta` segundos. Nada aqui conta quadros. */
  update(delta: number): void {
    const { placa } = this.montagem;
    if (placa.userData.emMovimento) {
      placa.position.x = aproximar(placa.position.x, this.xPlacaAlvo, VELOCIDADE_PLACA * delta);
      if (placa.position.x === this.xPlacaAlvo) placa.userData.emMovimento = false;
    }

    for (const modulo of this.montagem.modulos) deslizar(modulo, VELOCIDADE_PECA * delta);
  }
}

function aproximar(atual: number, alvo: number, passo: number): number {
  const falta = alvo - atual;
  return Math.abs(falta) <= passo ? alvo : atual + Math.sign(falta) * passo;
}

/** Leva o módulo até `userData.destino`, nas coordenadas do pai atual. */
function deslizar(modulo: Modulo, passo: number): void {
  const destino = modulo.raiz.userData.destino as THREE.Vector3 | undefined;
  if (!destino) return;
  const posicao = modulo.raiz.position;
  const falta = posicao.distanceTo(destino);
  if (falta <= passo) {
    posicao.copy(destino);
    delete modulo.raiz.userData.destino;
  } else {
    posicao.addScaledVector(direcao.subVectors(destino, posicao), passo / falta);
  }
}

const direcao = new THREE.Vector3();
