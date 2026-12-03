import * as THREE from 'three';
import { VRButton } from 'three/addons/webxr/VRButton.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { XRScene } from './scene';
import { setupControllers } from './controllers';
import { criarBotaoCamera, RegimeCamera } from './ar';
import { Relogio } from './cena/relogio';
import { TETO_QUADRO_MS, type Regime } from './cena/orcamento';
import { Degradacao } from './cena/degradacao';
import { contarInstancias } from './cena/montagem';
import { FOLGAS_EM_TESTE } from './cena/regras';
import { configurarTela } from './interacao/tela';

/** Quanto a "máquina lenta" gasta de propósito em cada quadro. */
const ATRASO_MAQUINA_LENTA_MS = 35;

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

// --- Renderer ---
const container = $<HTMLDivElement>('app');

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.xr.enabled = true; // habilita o loop WebXR
renderer.xr.setReferenceSpaceType('local-floor');
container.appendChild(renderer.domElement);

// --- Cena e tarefa ---
const xr = new XRScene();
const { tarefa, montagem } = xr;
xr.carregarAmbiente(renderer);
const degradacao = new Degradacao(renderer, xr.scene, montagem, tarefa, xr.luz);

// Órbita com o mouse no desktop, de 0,4 a 1,2 m da placa (seção 9)
const orbit = new OrbitControls(xr.camera, renderer.domElement);
orbit.target.copy(xr.alvo).add(new THREE.Vector3(0.12, -0.04, 0.1));
orbit.minDistance = 0.4;
orbit.maxDistance = 1.2;
orbit.update();

const tela = configurarTela({ container, renderer, camera: xr.camera, orbit, tarefa, trilho: montagem.trilho });

// --- Regimes imersivos ---
let regime: Regime = 'tela';
let regimePedido: Regime = 'tela';

const cameraAR = new RegimeCamera(renderer, xr.scene, montagem, {
  raiz: $('sobreposicao'),
  dica: $('ar-dica'),
  aro: $('ar-aro'),
  reancorar: $<HTMLButtonElement>('ar-reancorar'),
});
cameraAR.mesa = [...montagem.mesaSimples];

xr.carregarBancada((raiz) => {
  degradacao.registrarBancada(raiz);
  cameraAR.mesa.push(raiz);
  if (regime === 'camera') raiz.visible = false;
});

const controles = setupControllers(
  renderer,
  xr.scene,
  tarefa,
  montagem.trilho,
  () => regime,
  () => regime !== 'camera' || cameraAR.ancorado,
);

const botaoVR = VRButton.createButton(renderer);
botaoVR.id = 'botao-vr';
$('regimes').prepend(botaoVR);

criarBotaoCamera({
  botao: $<HTMLButtonElement>('botao-camera'),
  nota: $('nota-regimes'),
  sobreposicao: $('sobreposicao'),
  iniciar: async (sessao) => {
    regimePedido = 'camera';
    renderer.xr.setReferenceSpaceType('local');
    await renderer.xr.setSession(sessao);
  },
});

renderer.xr.addEventListener('sessionstart', () => {
  regime = regimePedido === 'camera' ? 'camera' : 'visor';
  tela.cancelar();
  orbit.enabled = false;
  xr.entrarNoRegime(regime);
  if (regime === 'camera') cameraAR.iniciar(renderer.xr.getSession()!);
  document.body.classList.add('imersivo');
});

renderer.xr.addEventListener('sessionend', () => {
  controles.soltarTudo();
  if (regime === 'camera') cameraAR.terminar();
  regime = 'tela';
  regimePedido = 'tela';
  renderer.xr.setReferenceSpaceType('local-floor');
  // A montagem continua como estava: só a cena volta para a janela.
  xr.entrarNoRegime('tela');
  orbit.enabled = true;
  document.body.classList.remove('imersivo');
});

// Sobreposição do regime de câmera: girar a peça segurada e sair.
$('ar-girar').addEventListener('click', () => controles.girarNaCamera(90));
$('ar-sair').addEventListener('click', () => renderer.xr.getSession()?.end());
{
  // Dois dedos na tela giram a peça que o primeiro dedo segura.
  let anterior: number | null = null;
  const raiz = $('sobreposicao');
  raiz.addEventListener('touchmove', (e) => {
    if (e.touches.length < 2) return void (anterior = null);
    const [a, b] = [e.touches[0], e.touches[1]];
    const angulo = Math.atan2(b.clientY - a.clientY, b.clientX - a.clientX);
    if (anterior === null) anterior = angulo;
    const graus = THREE.MathUtils.radToDeg(angulo - anterior);
    if (Math.abs(graus) >= 15) {
      controles.girarNaCamera(-Math.sign(graus) * 15);
      anterior = angulo;
    }
  });
  raiz.addEventListener('touchend', () => (anterior = null));
}

// --- Comandos (regime de tela) ---
const relogio = new Relogio();
let maquinaLenta = false;

const comandos: Record<string, () => void> = {
  encaixar: () => tarefa.encaixarProxima(),
  reiniciar: () => tarefa.reiniciar(),
  girar: () => tela.girar(90),
  vista: () => tela.alternarVistaInferior(),
  placa: () => xr.alternarPlaca(),
  lenta: () => {
    maquinaLenta = !maquinaLenta;
    xr.painel.lenta = maquinaLenta;
  },
  modo: () => {
    relogio.modo = relogio.modo === 'tempo' ? 'quadros' : 'tempo';
    xr.painel.modo = relogio.modo;
  },
  folga: () => {
    const i = FOLGAS_EM_TESTE.indexOf(tarefa.folgaPerpMm as (typeof FOLGAS_EM_TESTE)[number]);
    tarefa.definirFolga(FOLGAS_EM_TESTE[(i + 1) % FOLGAS_EM_TESTE.length]);
  },
  degradar: () => {
    degradacao.proximo();
    xr.painel.instancias = contarInstancias(xr.scene);
  },
  exportar: () => {
    const csv = tarefa.exportarTestes();
    console.info(`[teste de tolerância]\n${csv}`);
    navigator.clipboard?.writeText(csv).then(
      () => avisoDom('Registros do teste de tolerância copiados (CSV).'),
      () => avisoDom('Registros no console (a área de transferência foi recusada).'),
    );
  },
};
const teclas: Record<string, string> = {
  e: 'encaixar',
  d: 'reiniciar',
  r: 'girar',
  v: 'vista',
  p: 'placa',
  l: 'lenta',
  q: 'modo',
  t: 'folga',
  g: 'degradar',
  x: 'exportar',
};

document.querySelectorAll<HTMLButtonElement>('[data-comando]').forEach((botao) => {
  botao.addEventListener('click', () => comandos[botao.dataset.comando!]?.());
});
window.addEventListener('keydown', (e) => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  comandos[teclas[e.key.toLowerCase()]]?.();
});

let avisoTimer = 0;
function avisoDom(texto: string): void {
  const el = $('nota-regimes');
  el.textContent = texto;
  clearTimeout(avisoTimer);
  avisoTimer = window.setTimeout(() => (el.textContent = ''), 4000);
}

// --- Loop de animação (use setAnimationLoop, NÃO requestAnimationFrame) ---
// O timestamp do quadro é a única fonte de tempo: a cena avança pelo que
// passou no relógio, e não pelo número de quadros desenhados.
const cabeca = new THREE.Vector3();
const frente = new THREE.Vector3();

renderer.setAnimationLoop((timestamp, frame) => {
  const inicio = performance.now();
  const delta = relogio.avancar(timestamp);

  if (maquinaLenta) while (performance.now() - inicio < ATRASO_MAQUINA_LENTA_MS);

  xr.update(delta, inicio);
  tela.update(delta);
  controles.update();
  if (frame && regime === 'camera') cameraAR.update(frame);
  if (regime === 'visor') {
    const cam = renderer.xr.getCamera();
    cam.getWorldPosition(cabeca);
    cam.getWorldDirection(frente);
    xr.acompanharPessoa(cabeca, frente);
  }
  renderer.render(xr.scene, xr.camera);

  const fim = performance.now();
  xr.painel.regime = regime;
  degradacao.observar(relogio.intervaloMs, TETO_QUADRO_MS[regime], fim);
  xr.painel.degradacao = `degradação ${degradacao.nivel}${degradacao.motivo ? ` · ${degradacao.motivo}` : ''}`;
  // O atraso artificial entra no trabalho de propósito: é custo de quadro.
  xr.painel.registrar(relogio.intervaloMs, fim - inicio, renderer.info.render, fim);
  xr.relatorio.atualizar(
    tarefa.versao,
    () => tarefa.resumo(),
    tarefa.config.unipolares === 4 ? 'degradação 5: seis módulos em oito posições' : tela.vistaInferior ? 'vista inferior (V volta)' : '',
  );
});

// --- Responsividade ---
window.addEventListener('resize', () => {
  xr.camera.aspect = window.innerWidth / window.innerHeight;
  xr.camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// Acesso para conferência pelo console do navegador.
Object.assign(window, { quadro: { xr, tarefa, degradacao, renderer } });
