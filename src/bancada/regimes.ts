export type Regime = 'janela' | 'imersivo' | 'aumentado';

export interface DeclaracaoDeRegime {
  readonly regime: Regime;
  readonly modo: XRSessionMode;
  readonly nome: string;
  readonly pretensao: string;
  readonly composicaoEsperada: readonly XREnvironmentBlendMode[];
}

export const REGIMES: readonly DeclaracaoDeRegime[] = [
  {
    regime: 'janela',
    modo: 'inline',
    nome: 'Regime de janela',
    pretensao:
      'O mundo de quem observa continua inteiro; a Bancada ocupa um retângulo da tela e nada mais.',
    composicaoEsperada: ['opaque'],
  },
  {
    regime: 'imersivo',
    modo: 'immersive-vr',
    nome: 'Regime imersivo',
    pretensao:
      'O mundo de quem observa é substituído; a composição é opaca e nada do ambiente atravessa.',
    composicaoEsperada: ['opaque'],
  },
  {
    regime: 'aumentado',
    modo: 'immersive-ar',
    nome: 'Regime aumentado',
    pretensao:
      'O mundo de quem observa permanece; a composição de fundo é mesclada por transparência.',
    composicaoEsperada: ['alpha-blend', 'additive'],
  },
];

export type SuporteDeRegime = 'sustentado' | 'nao-sustentado' | 'barrado' | 'sem-api';

export interface LeituraDeRegime {
  readonly declaracao: DeclaracaoDeRegime;
  readonly suporte: SuporteDeRegime;
  readonly evidencia: string;
}

export function temApiXr(): boolean {
  return typeof navigator !== 'undefined' && 'xr' in navigator && navigator.xr != null;
}

export async function consultarRegimes(): Promise<readonly LeituraDeRegime[]> {
  if (!temApiXr()) {
    return REGIMES.map((declaracao) => ({
      declaracao,
      suporte: 'sem-api' as const,
      evidencia: 'navigator.xr não existe: não há a quem perguntar.',
    }));
  }

  const xr: XRSystem = navigator.xr!;

  return Promise.all(
    REGIMES.map(async (declaracao): Promise<LeituraDeRegime> => {
      try {
        const sustentado: boolean = await xr.isSessionSupported(declaracao.modo);
        return {
          declaracao,
          suporte: sustentado ? 'sustentado' : 'nao-sustentado',
          evidencia: `navigator.xr.isSessionSupported('${declaracao.modo}') devolveu ${sustentado}.`,
        };
      } catch (erro: unknown) {
        const nome: string = erro instanceof DOMException ? erro.name : 'Error';
        return {
          declaracao,
          suporte: 'barrado',
          evidencia: `isSessionSupported('${declaracao.modo}') lançou ${nome}: a pergunta não chegou ao aparelho.`,
        };
      }
    }),
  );
}

export function modosSustentados(leituras: readonly LeituraDeRegime[]): readonly string[] {
  return leituras
    .filter((leitura) => leitura.suporte === 'sustentado')
    .map((leitura) => leitura.declaracao.modo);
}

export function regimeDoModo(modo: XRSessionMode): DeclaracaoDeRegime | undefined {
  return REGIMES.find((declaracao) => declaracao.modo === modo);
}
