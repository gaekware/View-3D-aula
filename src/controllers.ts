import * as THREE from 'three';
import { XRControllerModelFactory } from 'three/addons/webxr/XRControllerModelFactory.js';
import { MEDIDAS as M } from './cena/medidas';
import type { Peca } from './cena/montagem';
import type { Regime } from './cena/orcamento';
import { trocarDePai } from './cena/reparentar';
import type { Tarefa } from './cena/tarefa';
import { ArrastoPorRaio } from './interacao/arrasto';

/**
 * As entradas dos regimes imersivos.
 *
 * No visor, cada controle é uma mão com seis graus: o gatilho apanha, a peça
 * vira filha do controle (troca de pai) e acompanha o pulso — girar é girar a
 * mão. Uma peça já encaixada, apanhada, desliza ao longo do trilho seguindo o
 * ponto mirado, e sai dele quando puxada mais de 25 mm para fora.
 *
 * Na câmera, a entrada é o dedo na tela: o raio que sai do toque não tem
 * profundidade própria, e a peça corre num plano paralelo à placa, como o
 * mouse no regime de tela.
 */
export function setupControllers(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  tarefa: Tarefa,
  trilho: THREE.Object3D,
  regime: () => Regime,
  podeInteragir: () => boolean,
) {
  const raycaster = new THREE.Raycaster();
  raycaster.far = 1.2; // alcance do raio do controle (seção 9)
  const modelFactory = new XRControllerModelFactory();

  const rayGeometry = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, -1)]);
  const rayLine = new THREE.Line(rayGeometry, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 }));
  rayLine.name = 'raio';
  rayLine.scale.z = raycaster.far;

  interface Mao {
    controle: THREE.XRTargetRaySpace;
    raio: THREE.Line;
    peca: Peca | null;
    /** Distância ao longo do raio do ponto agarrado, para deslizar no visor. */
    distancia: number;
    /** Raiz da peça menos o ponto agarrado, no trilho: agarrar pela borda não arranca a peça. */
    pegada: THREE.Vector3;
    arrasto: ArrastoPorRaio;
  }
  const maos: Mao[] = [];

  for (let i = 0; i < 2; i++) {
    const controle = renderer.xr.getController(i);
    const raio = rayLine.clone();
    controle.add(raio);
    scene.add(controle);
    const mao: Mao = { controle, raio, peca: null, distancia: 0, pegada: new THREE.Vector3(), arrasto: new ArrastoPorRaio(tarefa, trilho) };
    controle.addEventListener('selectstart', () => comecar(mao));
    controle.addEventListener('selectend', () => terminar(mao));
    maos.push(mao);

    const grip = renderer.xr.getControllerGrip(i);
    grip.add(modelFactory.createControllerModel(grip));
    scene.add(grip);
  }

  const raioDoControle = (controle: THREE.Object3D): THREE.Ray => {
    controle.updateWorldMatrix(true, false);
    raycaster.ray.origin.setFromMatrixPosition(controle.matrixWorld);
    raycaster.ray.direction.set(0, 0, -1).transformDirection(controle.matrixWorld);
    return raycaster.ray;
  };

  function mirar(controle: THREE.Object3D): THREE.Intersection | null {
    raioDoControle(controle);
    return raycaster.intersectObjects(tarefa.alvos(), true)[0] ?? null;
  }

  function comecar(mao: Mao): void {
    if (!podeInteragir()) return;
    const hit = mirar(mao.controle);
    const peca = hit ? tarefa.pecaDe(hit.object) : null;
    if (!hit || !peca || tarefa.estaNaMao(peca)) return;
    if (tarefa.ehAlavanca(hit.object) && tarefa.alternarAlavanca(peca)) return;

    if (regime() === 'camera') {
      if (mao.arrasto.comecar(peca, raycaster.ray)) mao.peca = peca;
      return;
    }

    const r = tarefa.apanhar(peca);
    if (!r.ok) return;
    mao.peca = peca;
    mao.distancia = hit.distance;
    if (r.modo === 'livre') prenderNaMao(mao, peca);
    else mao.pegada.copy(peca.raiz.position).sub(noTrilho(hit.point));
  }

  /** A peça vem para a mão: no máximo a 7 cm do controle, sem girar. */
  function prenderNaMao(mao: Mao, peca: Peca): void {
    trocarDePai(peca.raiz, mao.controle);
    if (peca.raiz.position.length() > 0.07) peca.raiz.position.setLength(0.07);
  }

  const inversa = new THREE.Matrix4();
  const ponto = new THREE.Vector3();
  function noTrilho(mundo: THREE.Vector3): THREE.Vector3 {
    trilho.updateWorldMatrix(true, false);
    return mundo.clone().applyMatrix4(inversa.copy(trilho.matrixWorld).invert());
  }

  function terminar(mao: Mao): void {
    const peca = mao.peca;
    if (!peca) return;
    mao.peca = null;
    if (regime() === 'camera') {
      mao.arrasto.soltar();
      return;
    }
    // Soltar além do alcance do braço devolve a peça à bandeja (seção 11).
    const cabeca = renderer.xr.getCamera().getWorldPosition(new THREE.Vector3());
    const ombro = cabeca.sub(new THREE.Vector3(0, 0.2, 0));
    if (tarefa.estaNaMao(peca) && !tarefa.estaDeslizando(peca) && peca.raiz.getWorldPosition(new THREE.Vector3()).distanceTo(ombro) > M.alcance.ombro) {
      tarefa.devolver(peca);
      return;
    }
    tarefa.soltar(peca);
  }


  return {
    /** A peça que o dedo segura no regime de câmera, para o giro por botão ou dois dedos. */
    girarNaCamera(graus: number): void {
      for (const mao of maos) mao.arrasto.girar(graus);
    },
    soltarTudo(): void {
      for (const mao of maos) if (mao.peca) terminar(mao);
    },
    update(): void {
      if (!renderer.xr.isPresenting) return;
      const camera = regime() === 'camera';
      for (const [i, mao] of maos.entries()) {
        mao.raio.visible = !camera;
        const fonte = `controle ${i}`;

        if (mao.peca) {
          tarefa.mirar(fonte, null);
          if (camera) {
            mao.arrasto.mover(raioDoControle(mao.controle));
          } else if (tarefa.estaDeslizando(mao.peca)) {
            const raio = raioDoControle(mao.controle);
            raio.at(mao.distancia, ponto);
            ponto.copy(noTrilho(ponto)).add(mao.pegada);
            if (tarefa.deslizar(mao.peca, ponto) === 'retirada') prenderNaMao(mao, mao.peca);
          }
          continue;
        }

        if (camera) continue; // no toque não há mira contínua: só o dedo na tela
        const hit = mirar(mao.controle);
        tarefa.mirar(fonte, hit ? tarefa.pecaDe(hit.object) : null);
        mao.raio.scale.z = hit ? hit.distance : raycaster.far;
      }
    },
  };
}
