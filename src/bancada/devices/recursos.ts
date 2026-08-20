export type EstadoDeRecurso = 'concedido' | 'recusado' | 'indeterminado' | 'nao-pedido';

export interface LeituraDeRecurso {
  readonly nome: string;
  readonly estado: EstadoDeRecurso;
  readonly evidencia: string;
}

export const RECURSOS_PEDIDOS: readonly string[] = [
  'viewer',
  'local',
  'local-floor',
  'bounded-floor',
  'unbounded',
  'hit-test',
  'anchors',
  'hand-tracking',
  'layers',
  'light-estimation',
  'dom-overlay',
];

export function lerRecursos(
  pedidos: readonly string[],
  concedidos: readonly string[] | undefined,
): readonly LeituraDeRecurso[] {
  const listaExiste: boolean = Array.isArray(concedidos);

  const nomes: readonly string[] = Array.from(
    new Set<string>([...pedidos, ...(concedidos ?? [])]),
  ).sort();

  return nomes.map((nome): LeituraDeRecurso => {
    const foiPedido: boolean = pedidos.includes(nome);

    if (!listaExiste) {
      return {
        nome,
        estado: 'indeterminado',
        evidencia:
          'A sessão não expõe enabledFeatures: não há lista para consultar, e ausência de lista não é negativa.',
      };
    }

    if (concedidos!.includes(nome)) {
      return {
        nome,
        estado: 'concedido',
        evidencia: foiPedido
          ? 'Pedido como opcional e presente em enabledFeatures.'
          : 'Não foi pedido e mesmo assim aparece em enabledFeatures.',
      };
    }

    if (!foiPedido) {
      return {
        nome,
        estado: 'nao-pedido',
        evidencia: 'Não foi pedido nesta sessão; ausência não diz nada sobre o aparelho.',
      };
    }

    return {
      nome,
      estado: 'recusado',
      evidencia: 'Pedido como opcional e ausente de uma enabledFeatures que existe: o aparelho respondeu não.',
    };
  });
}

export function estadoDe(
  leituras: readonly LeituraDeRecurso[],
  nome: string,
): EstadoDeRecurso {
  return leituras.find((leitura) => leitura.nome === nome)?.estado ?? 'nao-pedido';
}

export function descreverEstado(estado: EstadoDeRecurso): string {
  switch (estado) {
    case 'concedido':
      return 'o aparelho entregou';
    case 'recusado':
      return 'o aparelho respondeu não';
    case 'indeterminado':
      return 'ninguém respondeu';
    case 'nao-pedido':
      return 'não foi perguntado';
  }
}
