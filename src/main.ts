import * as THREE from 'three';
import { VRButton } from 'three/addons/webxr/VRButton.js';
import { ARButton } from 'three/addons/webxr/ARButton.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { XRScene } from './scene';
import { setupControllers } from './controllers';
import { setupARHitTest } from './ar';
import { Relogio } from './cena/relogio';
import type { Regime } from './cena/orcamento';

/** Quanto a "máquina lenta" gasta de propósito em cada quadro. */
const ATRASO_MAQUINA_LENTA_MS = 35;

// --- Renderer ---
const container = document.getElementById('app') as HTMLDivElement;

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(window.devicePixelRatio);
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.xr.enabled = true; // habilita o loop WebXR
container.appendChild(renderer.domElement);

// --- Cena ---
const xr = new XRScene();

// Órbita com o mouse no desktop, de 0,4 a 1,2 m da placa (seção 9)
const orbit = new OrbitControls(xr.camera, renderer.domElement);
orbit.target.copy(xr.alvo);
orbit.minDistance = 0.4;
orbit.maxDistance = 1.2;
orbit.update();

// --- Controllers XR ---
const controllers = setupControllers(renderer, xr.scene, xr.interactive);

// --- AR hit-test ---
const arHitTest = setupARHitTest(renderer, xr.scene);

// --- Botões VR e AR ---
document.body.appendChild(VRButton.createButton(renderer));
document.body.appendChild(
  ARButton.createButton(renderer, {
    // Nada em requiredFeatures: uma feature exigida que o aparelho não tem
    // desabilita o botão inteiro, e o aluno vê um botão morto sem saber por quê.
    // Como opcional, a sessão sobe e a ausência fica observável.
    requiredFeatures: [],
    optionalFeatures: ['hit-test', 'local-floor', 'bounded-floor', 'dom-overlay'],
    domOverlay: { root: document.body },
  }),
);

// --- Comandos da demonstração (regime de tela) ---
const relogio = new Relogio();
let maquinaLenta = false;

const comandos: Record<string, () => void> = {
  placa: () => xr.alternarPlaca(),
  encaixar: () => xr.encaixarProximo(),
  devolver: () => xr.devolverTodos(),
  lenta: () => {
    maquinaLenta = !maquinaLenta;
    xr.painel.lenta = maquinaLenta;
  },
  modo: () => {
    relogio.modo = relogio.modo === 'tempo' ? 'quadros' : 'tempo';
    xr.painel.modo = relogio.modo;
  },
};
const teclas: Record<string, string> = { p: 'placa', e: 'encaixar', d: 'devolver', l: 'lenta', q: 'modo' };

document.querySelectorAll<HTMLButtonElement>('[data-comando]').forEach((botao) => {
  botao.addEventListener('click', () => comandos[botao.dataset.comando!]?.());
});
window.addEventListener('keydown', (e) => comandos[teclas[e.key.toLowerCase()]]?.());

function regimeAtual(): Regime {
  const sessao = renderer.xr.getSession();
  if (!sessao) return 'tela';
  return sessao.environmentBlendMode === 'opaque' ? 'visor' : 'camera';
}

// --- Loop de animação (use setAnimationLoop, NÃO requestAnimationFrame) ---
// O timestamp do quadro é a única fonte de tempo: a cena avança pelo que
// passou no relógio, e não pelo número de quadros desenhados.
renderer.setAnimationLoop((timestamp, frame) => {
  const inicio = performance.now();
  const delta = relogio.avancar(timestamp);

  if (maquinaLenta) while (performance.now() - inicio < ATRASO_MAQUINA_LENTA_MS);

  xr.update(delta);
  controllers.update();
  if (frame) arHitTest.update(frame);
  renderer.render(xr.scene, xr.camera);

  const fim = performance.now();
  xr.painel.regime = regimeAtual();
  // O atraso artificial entra no trabalho de propósito: é custo de quadro.
  xr.painel.registrar(relogio.intervaloMs, fim - inicio, renderer.info.render, fim);
});

// --- Responsividade ---
window.addEventListener('resize', () => {
  xr.camera.aspect = window.innerWidth / window.innerHeight;
  xr.camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
