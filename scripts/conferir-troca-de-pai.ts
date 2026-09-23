/**
 * Confere a troca de pai em números, sem navegador: `npm run conferir`.
 * Cada caso imprime a posição no mundo antes e depois e falha se o desvio
 * passar de um micrômetro.
 */
import * as THREE from 'three';
import { trocarDePai } from '../src/cena/reparentar.ts';

const TOLERANCIA = 1e-6; // m
let falhas = 0;

function conferir(nome: string, ok: boolean, detalhe: string): void {
  console.log(`${ok ? 'ok  ' : 'FALHA'} ${nome}\n      ${detalhe}`);
  if (!ok) falhas++;
}

const mm = (v: THREE.Vector3) => `(${[v.x, v.y, v.z].map((n) => (n * 1000).toFixed(3)).join(', ')}) mm`;

/** Uma cópia pequena da árvore da cena, com as medidas da especificação. */
function arvore() {
  const cena = new THREE.Object3D();
  cena.name = 'cena';
  const bancada = new THREE.Object3D();
  bancada.name = 'bancada';
  const placa = new THREE.Object3D();
  placa.name = 'placa';
  placa.position.set(0, 0.9, -0.15);
  const trilho = new THREE.Object3D();
  trilho.name = 'trilho';
  trilho.position.set(0, 0.12, 0);
  const bandeja = new THREE.Object3D();
  bandeja.name = 'bandeja';
  bandeja.position.set(0.42, 0.9, 0.02);
  const modulo = new THREE.Object3D();
  modulo.name = 'DR';
  modulo.position.set(-0.1245, 0.0645, -0.11);
  cena.add(bancada);
  bancada.add(placa, bandeja);
  placa.add(trilho);
  bandeja.add(modulo);
  cena.updateMatrixWorld(true);
  return { cena, bancada, placa, trilho, bandeja, modulo };
}

// 1. O caso da cena: módulo sai da bandeja para o trilho.
{
  const { trilho, modulo } = arvore();
  const t = trocarDePai(modulo, trilho);
  conferir('bandeja -> trilho preserva a posição', t.desvio < TOLERANCIA,
    `antes ${mm(t.mundoAntes)}  depois ${mm(t.mundoDepois)}  |Δ| ${(t.desvio * 1000).toExponential(2)} mm`);
}

// 2. O erro que a conta evita: trocar o pai sem recalcular o local.
{
  const { trilho, modulo } = arvore();
  const antes = new THREE.Vector3().setFromMatrixPosition(modulo.matrixWorld);
  trilho.add(modulo); // só troca o pai, sem a conta
  modulo.updateWorldMatrix(true, false);
  const depois = new THREE.Vector3().setFromMatrixPosition(modulo.matrixWorld);
  conferir('sem a conta, o módulo salta (esperado: salto grande)', antes.distanceTo(depois) > 0.1,
    `antes ${mm(antes)}  depois ${mm(depois)}  salto ${(antes.distanceTo(depois) * 1000).toFixed(1)} mm`);
}

// 3. Depois da troca, mover o pai move o filho, sem ninguém somar coordenada.
{
  const { placa, trilho, modulo, cena } = arvore();
  trocarDePai(modulo, trilho);
  const antes = new THREE.Vector3().setFromMatrixPosition(modulo.matrixWorld);
  placa.position.x -= 0.1;
  cena.updateMatrixWorld(true);
  const depois = new THREE.Vector3().setFromMatrixPosition(modulo.matrixWorld);
  const andou = depois.clone().sub(antes);
  conferir('placa anda 100 mm, módulo encaixado anda 100 mm', Math.abs(andou.x + 0.1) < TOLERANCIA && andou.y === 0,
    `deslocamento do módulo ${mm(andou)}`);
}

// 4. Fronteira: pai com rotação e escala uniforme.
{
  const { cena, trilho, modulo } = arvore();
  trilho.rotation.set(0.3, -0.7, 0.2);
  trilho.scale.setScalar(2.5);
  cena.updateMatrixWorld(true);
  const qAntes = modulo.getWorldQuaternion(new THREE.Quaternion());
  const t = trocarDePai(modulo, trilho);
  const qDepois = modulo.getWorldQuaternion(new THREE.Quaternion());
  conferir('pai girado e escalado preserva posição e orientação', t.desvio < TOLERANCIA && qAntes.angleTo(qDepois) < 1e-9,
    `|Δ| ${(t.desvio * 1000).toExponential(2)} mm, giro ${qAntes.angleTo(qDepois).toExponential(2)} rad`);
}

// 5. Fronteira: o pai se moveu e ninguém atualizou as matrizes de mundo.
{
  const { cena, placa, trilho, modulo } = arvore();
  placa.position.x += 0.2; // sem updateMatrixWorld
  const t = trocarDePai(modulo, trilho);
  // Mede depois que a cena inteira se atualiza, como no quadro seguinte: se a
  // conta tivesse usado a matriz velha do trilho, o salto de 200 mm aparece aqui.
  cena.updateMatrixWorld(true);
  const noQuadroSeguinte = new THREE.Vector3().setFromMatrixPosition(modulo.matrixWorld);
  const desvio = t.mundoAntes.distanceTo(noQuadroSeguinte);
  conferir('matriz de mundo desatualizada no novo pai', desvio < TOLERANCIA,
    `antes ${mm(t.mundoAntes)}  no quadro seguinte ${mm(noQuadroSeguinte)}  |Δ| ${(desvio * 1000).toExponential(2)} mm`);
}

// 6. Fronteira: ciclo.
{
  const { bandeja, modulo } = arvore();
  let recusou = false;
  try {
    trocarDePai(bandeja, modulo);
  } catch {
    recusou = true;
  }
  conferir('pai descendente do objeto é recusado', recusou, 'bandeja -> filha do próprio módulo');
}

// 7. Fronteira: pai com escala nula.
{
  const { cena, trilho, modulo } = arvore();
  trilho.scale.set(0, 1, 1);
  cena.updateMatrixWorld(true);
  let recusou = false;
  try {
    trocarDePai(modulo, trilho);
  } catch {
    recusou = true;
  }
  conferir('pai com escala nula é recusado', recusou, 'escala (0, 1, 1)');
}

// 8. Fronteira: escala não uniforme com rotação (cisalhamento). A posição fecha;
//    a forma não, e a função avisa em vez de fingir.
{
  const { cena, trilho, modulo } = arvore();
  modulo.rotation.z = 0.5;
  trilho.scale.set(1, 3, 1);
  cena.updateMatrixWorld(true);
  const avisoOriginal = console.warn;
  let avisou = false;
  console.warn = () => (avisou = true);
  const t = trocarDePai(modulo, trilho);
  console.warn = avisoOriginal;
  conferir('cisalhamento: posição preservada e aviso emitido', t.desvio < TOLERANCIA && avisou,
    `|Δ| ${(t.desvio * 1000).toExponential(2)} mm, aviso ${avisou ? 'emitido' : 'ausente'}`);
}

console.log(falhas === 0 ? '\nTodos os casos fecharam.' : `\n${falhas} caso(s) falharam.`);
if (falhas > 0) throw new Error('Troca de pai não conferiu.');
