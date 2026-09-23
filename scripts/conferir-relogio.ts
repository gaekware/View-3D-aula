/**
 * Confere que o laço avança por tempo: a mesma animação (a placa andando
 * 100 mm a 50 mm/s) em duas máquinas simuladas, uma a 144 e outra a 27
 * quadros por segundo — os dois números medidos no painel. Por tempo, as
 * duas levam 2 s; por quadros, cada uma leva um tempo diferente.
 */
import { Relogio, type ModoDeAvanco } from '../src/cena/relogio.ts';

const DISTANCIA = 0.1; // m
const VELOCIDADE = 0.05; // m/s, a mesma de src/scene.ts
let falhas = 0;

function segundosAteChegar(quadrosPorSegundo: number, modo: ModoDeAvanco): number {
  const relogio = new Relogio();
  relogio.modo = modo;
  const intervaloMs = 1000 / quadrosPorSegundo;
  let posicao = 0;
  let t = 0;
  relogio.avancar(t);
  while (posicao < DISTANCIA) {
    t += intervaloMs;
    posicao += VELOCIDADE * relogio.avancar(t);
  }
  return t / 1000;
}

for (const modo of ['tempo', 'quadros'] as const) {
  const rapida = segundosAteChegar(144, modo);
  const lenta = segundosAteChegar(27, modo);
  const iguais = Math.abs(rapida - lenta) < 0.05;
  console.log(`avanço por ${modo.padEnd(7)}  144 q/s: ${rapida.toFixed(2)} s   27 q/s: ${lenta.toFixed(2)} s   ${iguais ? 'iguais' : 'DIFERENTES'}`);
  if (modo === 'tempo' && !iguais) falhas++;
  if (modo === 'quadros' && iguais) falhas++;
}

// Fronteira: aba em segundo plano por 5 s. Sem o limite, a placa saltaria
// 250 mm num quadro; com ele, anda no máximo 5 mm.
{
  const relogio = new Relogio();
  relogio.avancar(0);
  relogio.avancar(16.7);
  const salto = VELOCIDADE * relogio.avancar(5016.7);
  const ok = salto <= 0.0050001;
  console.log(`aba parada 5 s: a placa avança ${(salto * 1000).toFixed(1)} mm no quadro da volta ${ok ? '(limitado)' : '(SALTOU)'}`);
  if (!ok) falhas++;
}

console.log(falhas === 0 ? '\nO relógio conferiu.' : `\n${falhas} caso(s) falharam.`);
if (falhas > 0) throw new Error('Relógio não conferiu.');
