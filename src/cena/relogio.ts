/**
 * O laço avança a cena pelo tempo transcorrido, e não pelo número de quadros.
 *
 * O `timestamp` que o `setAnimationLoop` entrega (e, no visor, o do quadro
 * XR) é a fonte única de tempo. O THREE.Clock ficou de fora: está obsoleto
 * desde a r183 e mede com um relógio próprio, que não é o do quadro.
 */

/**
 * Maior avanço aceito num quadro, em segundos. Aba em segundo plano, pausa no
 * depurador ou a troca de sessão XR produzem um intervalo de vários segundos;
 * sem limite, a cena daria um salto desse tamanho no quadro seguinte.
 */
export const AVANCO_MAXIMO = 0.1;

/**
 * Passo fixo do modo 'quadros', que existe só para mostrar a alternativa
 * descartada: supõe 60 quadros por segundo em qualquer máquina.
 */
export const PASSO_POR_QUADRO = 1 / 60;

export type ModoDeAvanco = 'tempo' | 'quadros';

export class Relogio {
  modo: ModoDeAvanco = 'tempo';
  /** Intervalo real entre os dois últimos quadros, em milissegundos. */
  intervaloMs = 0;
  private anterior: number | null = null;

  /** Devolve quantos segundos a cena deve avançar neste quadro. */
  avancar(timestamp: number): number {
    if (this.anterior === null) {
      this.anterior = timestamp;
      return 0;
    }
    // Intervalo negativo acontece quando a base de tempo muda (entrada ou
    // saída de sessão XR): trata-se como quadro parado, não como volta no tempo.
    this.intervaloMs = Math.max(0, timestamp - this.anterior);
    this.anterior = timestamp;

    if (this.modo === 'quadros') return PASSO_POR_QUADRO;
    return Math.min(this.intervaloMs / 1000, AVANCO_MAXIMO);
  }
}
