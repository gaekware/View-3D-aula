import * as THREE from 'three';
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { MEDIDAS as M } from '../cena/medidas';
import type { Tarefa } from '../cena/tarefa';
import { ArrastoPorRaio } from './arrasto';

/**
 * O regime de tela (seção 9): cursor, arrastar com o botão esquerdo, girar a
 * peça com a roda / dois dedos no trackpad ou com a tecla R, e o comando de
 * vista inferior — que é justamente o que o visor dispensa.
 *
 * Os eventos são ouvidos na fase de captura do contêiner, antes de chegarem
 * à órbita: quando o clique cai numa peça, a órbita nem fica sabendo.
 */
export function configurarTela(opcoes: {
  container: HTMLElement;
  renderer: THREE.WebGLRenderer;
  camera: THREE.PerspectiveCamera;
  orbit: OrbitControls;
  tarefa: Tarefa;
  trilho: THREE.Object3D;
}) {
  const { container, renderer, camera, orbit, tarefa, trilho } = opcoes;
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const arrasto = new ArrastoPorRaio(tarefa, trilho);
  const toques = new Map<number, THREE.Vector2>();
  let anguloDosDedos: number | null = null;
  let ponteiroDoArrasto = -1;

  const emXR = () => renderer.xr.isPresenting;

  function raioDe(e: PointerEvent | WheelEvent): THREE.Ray {
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    return raycaster.ray;
  }

  function atingido(e: PointerEvent): THREE.Intersection | null {
    raioDe(e);
    return raycaster.intersectObjects(tarefa.alvos(), true)[0] ?? null;
  }

  container.addEventListener(
    'pointerdown',
    (e) => {
      if (emXR()) return;
      toques.set(e.pointerId, new THREE.Vector2(e.clientX, e.clientY));

      // Segundo dedo com a peça na mão: começa o giro de dois dedos.
      if (arrasto.peca && toques.size === 2) {
        anguloDosDedos = anguloEntreDedos();
        e.stopPropagation();
        return;
      }
      if (e.button !== 0 || arrasto.peca) return;

      const hit = atingido(e);
      const peca = hit ? tarefa.pecaDe(hit.object) : null;
      if (!peca) return; // deixa a órbita girar a câmera

      e.stopPropagation();
      if (hit && tarefa.ehAlavanca(hit.object) && tarefa.alternarAlavanca(peca)) return;
      if (arrasto.comecar(peca, raycaster.ray)) {
        ponteiroDoArrasto = e.pointerId;
        container.setPointerCapture(e.pointerId);
        container.style.cursor = 'grabbing';
      }
    },
    { capture: true },
  );

  container.addEventListener(
    'pointermove',
    (e) => {
      if (emXR()) return;
      toques.get(e.pointerId)?.set(e.clientX, e.clientY);

      if (arrasto.peca) {
        e.stopPropagation();
        if (anguloDosDedos !== null && toques.size >= 2) {
          const angulo = anguloEntreDedos();
          const graus = THREE.MathUtils.radToDeg(angulo - anguloDosDedos);
          if (Math.abs(graus) >= 15) {
            arrasto.girar(-Math.sign(graus) * 15);
            anguloDosDedos = angulo;
          }
          return;
        }
        if (e.pointerId === ponteiroDoArrasto) arrasto.mover(raioDe(e));
        return;
      }

      if (e.pointerType === 'mouse') {
        const hit = atingido(e);
        const peca = hit ? tarefa.pecaDe(hit.object) : null;
        tarefa.mirar('mouse', peca);
        container.style.cursor = peca ? (hit && tarefa.ehAlavanca(hit.object) && tarefa.noTrilho(peca) ? 'pointer' : 'grab') : '';
      }
    },
    { capture: true },
  );

  const terminar = (e: PointerEvent) => {
    toques.delete(e.pointerId);
    if (toques.size < 2) anguloDosDedos = null;
    if (e.pointerId !== ponteiroDoArrasto) return;
    e.stopPropagation();
    arrasto.soltar();
    ponteiroDoArrasto = -1;
    container.style.cursor = '';
  };
  container.addEventListener('pointerup', terminar, { capture: true });
  container.addEventListener('pointercancel', terminar, { capture: true });

  // Roda do mouse ou dois dedos no trackpad, com a peça na mão: gira 15°.
  container.addEventListener(
    'wheel',
    (e) => {
      if (!arrasto.peca) return;
      e.preventDefault();
      e.stopPropagation();
      arrasto.girar(e.deltaY > 0 ? -15 : 15);
    },
    { capture: true, passive: false },
  );

  function anguloEntreDedos(): number {
    const [a, b] = [...toques.values()];
    return Math.atan2(b.y - a.y, b.x - a.x);
  }

  // --- Vista inferior ---------------------------------------------------------
  let vistaInferior: { posicao: THREE.Vector3; alvo: THREE.Vector3 } | null = null;
  const destino = { posicao: new THREE.Vector3(), alvo: new THREE.Vector3(), ativo: false };

  function alternarVistaInferior(): boolean {
    if (emXR()) return false;
    if (vistaInferior) {
      destino.posicao.copy(vistaInferior.posicao);
      destino.alvo.copy(vistaInferior.alvo);
      vistaInferior = null;
      orbit.minDistance = 0.4;
    } else {
      vistaInferior = { posicao: camera.position.clone(), alvo: orbit.target.clone() };
      const trilhoNoMundo = new THREE.Vector3().setFromMatrixPosition(trilho.matrixWorld);
      // Da altura do tampo, à frente da placa, olhando para cima: é de onde se vê o clipe.
      const baixo = M.modulo.altura / 2 + M.clipe.altura;
      destino.alvo.set(trilhoNoMundo.x, trilhoNoMundo.y - baixo, trilhoNoMundo.z + 0.035);
      destino.posicao.set(trilhoNoMundo.x + 0.05, trilhoNoMundo.y - M.alturaTrilhoSobreTampo + 0.018, trilhoNoMundo.z + 0.24);
      orbit.minDistance = 0.12;
    }
    destino.ativo = true;
    return vistaInferior !== null;
  }

  return {
    alternarVistaInferior,
    get vistaInferior() {
      return vistaInferior !== null;
    },
    girar(graus: number): void {
      arrasto.girar(graus);
    },
    get segurando() {
      return arrasto.peca !== null;
    },
    /** Anima a câmera até a vista pedida; a órbita continua valendo depois. */
    update(delta: number): void {
      if (!destino.ativo || emXR()) return;
      const k = 1 - Math.exp(-delta * 8);
      camera.position.lerp(destino.posicao, k);
      orbit.target.lerp(destino.alvo, k);
      if (camera.position.distanceTo(destino.posicao) < 0.001) destino.ativo = false;
      orbit.update();
    },
    cancelar(): void {
      if (arrasto.peca) arrasto.soltar();
      ponteiroDoArrasto = -1;
    },
  };
}
