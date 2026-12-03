import * as THREE from 'three';
import type { Peca } from '../cena/montagem';
import type { Tarefa } from '../cena/tarefa';

/**
 * Arrastar uma peça com um raio que não tem profundidade própria — o cursor
 * do mouse na tela, o dedo na tela do celular no regime de câmera.
 *
 * O raio é levado para as coordenadas do trilho e cortado por um plano
 * paralelo à placa, na profundidade da face da frente da peça encaixada.
 * Assim a distância perpendicular que a seção 7 mede passa a ser a distância
 * na altura, que é a que o ponteiro controla.
 */
export class ArrastoPorRaio {
  peca: Peca | null = null;

  private readonly inversa = new THREE.Matrix4();
  private readonly raio = new THREE.Ray();
  private readonly plano = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  private readonly ponto = new THREE.Vector3();
  /**
   * Distância, no plano, entre o ponto agarrado e a raiz da peça. Sem ela,
   * agarrar um módulo encaixado pelo alto do corpo levaria a raiz até o
   * cursor — 36 mm acima do trilho — e a peça sairia na hora.
   */
  private readonly pegada = new THREE.Vector3();

  constructor(
    private readonly tarefa: Tarefa,
    private readonly trilho: THREE.Object3D,
  ) {}

  /** Tenta apanhar `peca`. Devolve falso se ela está presa (o aviso já apareceu). */
  comecar(peca: Peca, raioNoMundo: THREE.Ray): boolean {
    const r = this.tarefa.apanhar(peca);
    if (!r.ok) return false;
    this.peca = peca;
    this.pegada.set(0, 0, 0);
    if (r.modo === 'livre') this.tarefa.segurarPeloPonteiro(peca);
    else if (this.cortar(raioNoMundo)) this.pegada.set(peca.raiz.position.x - this.ponto.x, peca.raiz.position.y - this.ponto.y, 0);
    this.mover(raioNoMundo);
    return true;
  }

  /** Corta o raio pelo plano de arrasto da peça; o ponto fica em coordenadas do trilho. */
  private cortar(raioNoMundo: THREE.Ray): boolean {
    const { z, recuo } = this.tarefa.planoDeArrasto(this.peca!);
    this.trilho.updateWorldMatrix(true, false);
    this.inversa.copy(this.trilho.matrixWorld).invert();
    this.raio.copy(raioNoMundo).applyMatrix4(this.inversa);
    this.plano.constant = -z;
    if (!this.raio.intersectPlane(this.plano, this.ponto)) return false;
    this.ponto.z -= recuo;
    return true;
  }

  mover(raioNoMundo: THREE.Ray): void {
    const peca = this.peca;
    if (!peca || !this.cortar(raioNoMundo)) return;
    this.ponto.add(this.pegada);

    if (this.tarefa.estaDeslizando(peca)) {
      if (this.tarefa.deslizar(peca, this.ponto) === 'deslizando') return;
      // Puxado para fora do trilho: segue como peça solta na mão.
      this.tarefa.segurarPeloPonteiro(peca);
    }
    this.tarefa.posicionarNoTrilho(peca, this.ponto);
  }

  soltar(): void {
    if (this.peca) this.tarefa.soltar(this.peca);
    this.peca = null;
  }

  girar(graus: number): void {
    if (this.peca) this.tarefa.girar(this.peca, graus);
  }
}
