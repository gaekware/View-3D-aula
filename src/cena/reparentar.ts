import * as THREE from 'three';

/**
 * O que uma troca de pai registra: de onde para onde, e a posição no mundo
 * antes e depois. O desvio é o que prova que a troca não moveu nada.
 */
export interface TrocaDePai {
  objeto: string;
  de: string;
  para: string;
  mundoAntes: THREE.Vector3;
  mundoDepois: THREE.Vector3;
  /** Distância entre antes e depois, em metros. Deve ser ~0. */
  desvio: number;
}

const inversaDoPai = new THREE.Matrix4();
const localNovo = new THREE.Matrix4();
const recomposta = new THREE.Matrix4();

/**
 * Prende `objeto` a `novoPai` preservando a pose que ele ocupa no mundo.
 *
 * A conta é uma só. O mundo do objeto é o produto das matrizes da raiz até
 * ele: M_mundo = M_pai_mundo × M_local. Para o mundo não mudar quando o pai
 * muda, a nova matriz local tem de ser
 *
 *     M_local_novo = inversa(M_novoPai_mundo) × M_objeto_mundo
 *
 * Feita uma vez, no instante da troca. Depois disso quem mantém o objeto no
 * lugar é a própria árvore, a cada quadro, sem ninguém somar coordenada.
 */
export function trocarDePai(objeto: THREE.Object3D, novoPai: THREE.Object3D): TrocaDePai {
  // Fronteira 1: pai que é o próprio objeto, ou um descendente dele, fecharia
  // um ciclo na árvore. O three.js não impede; a travessia entraria em laço.
  for (let ancestral: THREE.Object3D | null = novoPai; ancestral; ancestral = ancestral.parent) {
    if (ancestral === objeto) {
      throw new Error(`"${objeto.name}" não pode virar filho de "${novoPai.name}": fecharia um ciclo.`);
    }
  }

  // Fronteira 2: matriz de mundo desatualizada. Se o pai se moveu neste quadro
  // e a árvore ainda não foi percorrida, a conta usaria a pose do quadro
  // anterior e o objeto saltaria exatamente o que o pai andou.
  objeto.updateWorldMatrix(true, false);
  novoPai.updateWorldMatrix(true, false);

  // Fronteira 3: pai com escala zero não tem inversa. Não existe local que
  // ponha o objeto de volta no mundo, então a troca é recusada.
  if (Math.abs(novoPai.matrixWorld.determinant()) < 1e-12) {
    throw new Error(`"${novoPai.name}" tem escala nula: não há como preservar a posição sob ele.`);
  }

  const mundoAntes = new THREE.Vector3().setFromMatrixPosition(objeto.matrixWorld);
  const de = objeto.parent?.name || '(sem pai)';

  inversaDoPai.copy(novoPai.matrixWorld).invert();
  localNovo.multiplyMatrices(inversaDoPai, objeto.matrixWorld);
  localNovo.decompose(objeto.position, objeto.quaternion, objeto.scale);

  // Fronteira 4: pai com escala não uniforme e rotação gera cisalhamento, que
  // posição + rotação + escala não representam. A posição sobrevive, a forma
  // não: o aviso diz que a troca ficou aproximada em vez de fingir que fechou.
  recomposta.compose(objeto.position, objeto.quaternion, objeto.scale);
  if (!matrizesIguais(recomposta, localNovo)) {
    console.warn(`Troca de pai de "${objeto.name}" com cisalhamento: forma aproximada.`);
  }

  novoPai.add(objeto); // add() já remove do pai anterior
  objeto.updateWorldMatrix(false, true);

  const mundoDepois = new THREE.Vector3().setFromMatrixPosition(objeto.matrixWorld);
  return {
    objeto: objeto.name,
    de,
    para: novoPai.name,
    mundoAntes,
    mundoDepois,
    desvio: mundoAntes.distanceTo(mundoDepois),
  };
}

function matrizesIguais(a: THREE.Matrix4, b: THREE.Matrix4, tolerancia = 1e-9): boolean {
  for (let i = 0; i < 16; i++) {
    if (Math.abs(a.elements[i] - b.elements[i]) > tolerancia) return false;
  }
  return true;
}
