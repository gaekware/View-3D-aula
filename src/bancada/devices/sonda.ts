import {
  consultarRegimes,
  modosSustentados,
  regimeDoModo,
  temApiXr,
  type LeituraDeRegime,
} from '../regimes';
import {
  classificarAparelho,
  grausDeLiberdade,
  type ClasseDeAparelho,
  type GrausDeLiberdade,
} from './graus';
import {
  algumaComPoseDePunho,
  lerEntradas,
  type LeituraDeEntrada,
} from './entradas';
import {
  lerRecursos,
  RECURSOS_PEDIDOS,
  type LeituraDeRecurso,
} from './recursos';

export type ModoSondavel = 'immersive-vr' | 'immersive-ar';

export interface LeituraDeAmbiente {
  readonly temApiXr: boolean;
  readonly contextoSeguro: boolean;
  readonly origem: string;
  readonly cadeiaDeIdentificacao: string;
}

export type EstadoDeEspaco = 'concedido' | 'recusado';

export interface LeituraDeEspaco {
  readonly tipo: XRReferenceSpaceType;
  readonly estado: EstadoDeEspaco;
  readonly evidencia: string;
}

export interface Observacao {
  readonly quadros: number;
  readonly duracaoMs: number;
  readonly vistas: number | null;
  readonly poseDisponivel: boolean;
  readonly deslocamentoMaximoM: number | null;
  readonly impedimento: string | null;
}

export type ConferenciaDeComposicao = 'confere' | 'discorda' | 'sem-declaracao';

export interface LeituraDeSessao {
  readonly modo: ModoSondavel;
  readonly recursosPedidos: readonly string[];
  readonly recursos: readonly LeituraDeRecurso[];
  readonly listaDeRecursosExiste: boolean;
  readonly espacos: readonly LeituraDeEspaco[];
  readonly espacosConcedidos: readonly string[];
  readonly entradas: readonly LeituraDeEntrada[];
  readonly composicao: XREnvironmentBlendMode;
  readonly composicaoConfere: ConferenciaDeComposicao;
  readonly interacao: XRInteractionMode | 'indeterminado';
  readonly visibilidade: XRVisibilityState;
  readonly observacao: Observacao;
  readonly graus: GrausDeLiberdade;
}

export interface Relatorio {
  readonly momento: string;
  readonly ambiente: LeituraDeAmbiente;
  readonly regimes: readonly LeituraDeRegime[];
  readonly sessoes: readonly LeituraDeSessao[];
  readonly graus: GrausDeLiberdade;
  readonly classe: ClasseDeAparelho;
}

const ESPACOS_CANDIDATOS: readonly XRReferenceSpaceType[] = [
  'viewer',
  'local',
  'local-floor',
  'bounded-floor',
  'unbounded',
];

const LIMITE_DE_OBSERVACAO_MS = 1500;
const LIMITE_DE_QUADROS = 90;

export function lerAmbiente(): LeituraDeAmbiente {
  return {
    temApiXr: temApiXr(),
    contextoSeguro: window.isSecureContext,
    origem: window.location.origin,
    cadeiaDeIdentificacao: navigator.userAgent,
  };
}

export async function sondarSemSessao(): Promise<Relatorio> {
  const ambiente: LeituraDeAmbiente = lerAmbiente();
  const regimes: readonly LeituraDeRegime[] = await consultarRegimes();
  const graus: GrausDeLiberdade = 'indeterminado';

  return {
    momento: new Date().toISOString(),
    ambiente,
    regimes,
    sessoes: [],
    graus,
    classe: classificarAparelho(modosSustentados(regimes), graus, ambiente.temApiXr),
  };
}

export async function sondarSessao(modo: ModoSondavel): Promise<LeituraDeSessao> {
  if (!temApiXr()) {
    throw new Error('navigator.xr não existe: não há sessão a abrir.');
  }

  const pedidos: readonly string[] = RECURSOS_PEDIDOS;
  const sessao: XRSession = await navigator.xr!.requestSession(modo, {
    requiredFeatures: [],
    optionalFeatures: [...pedidos],
    domOverlay: { root: document.body },
  });

  try {
    const concedidos: readonly string[] | undefined = sessao.enabledFeatures;
    const recursos: readonly LeituraDeRecurso[] = lerRecursos(pedidos, concedidos);

    const espacos: readonly LeituraDeEspaco[] = await sondarEspacos(sessao);
    const espacosConcedidos: readonly string[] = espacos
      .filter((espaco) => espaco.estado === 'concedido')
      .map((espaco) => espaco.tipo);

    let observacao: Observacao = semObservacao('a janela de observação não chegou a abrir.');
    try {
      await prepararSuperficieDeComposicao(sessao);
      const espacoDeObservacao: XRReferenceSpace | null = await escolherEspacoDeObservacao(
        sessao,
        espacosConcedidos,
      );
      observacao = await observar(sessao, espacoDeObservacao);
    } catch (erro: unknown) {
      const nome: string = erro instanceof DOMException ? erro.name : 'Error';
      const detalhe: string = erro instanceof Error ? erro.message : String(erro);
      observacao = semObservacao(`${nome} ao preparar a superfície de composição: ${detalhe}`);
    }

    const entradas: readonly LeituraDeEntrada[] = lerEntradas(
      Array.from(sessao.inputSources),
    );

    const graus: GrausDeLiberdade = grausDeLiberdade({
      concedidos: espacosConcedidos,
      modo,
      comPoseDePunho: algumaComPoseDePunho(entradas),
    });

    return {
      modo,
      recursosPedidos: pedidos,
      recursos,
      listaDeRecursosExiste: Array.isArray(concedidos),
      espacos,
      espacosConcedidos,
      entradas,
      composicao: sessao.environmentBlendMode,
      composicaoConfere: conferirComposicao(modo, sessao.environmentBlendMode),
      interacao: sessao.interactionMode ?? 'indeterminado',
      visibilidade: sessao.visibilityState,
      observacao,
      graus,
    };
  } finally {
    await sessao.end().catch(() => undefined);
  }
}

function semObservacao(impedimento: string): Observacao {
  return {
    quadros: 0,
    duracaoMs: 0,
    vistas: null,
    poseDisponivel: false,
    deslocamentoMaximoM: null,
    impedimento,
  };
}

async function sondarEspacos(sessao: XRSession): Promise<readonly LeituraDeEspaco[]> {
  const leituras: LeituraDeEspaco[] = [];

  for (const tipo of ESPACOS_CANDIDATOS) {
    try {
      await sessao.requestReferenceSpace(tipo);
      leituras.push({
        tipo,
        estado: 'concedido',
        evidencia: `requestReferenceSpace('${tipo}') devolveu um espaço.`,
      });
    } catch (erro: unknown) {
      const nome: string = erro instanceof DOMException ? erro.name : 'Error';
      leituras.push({
        tipo,
        estado: 'recusado',
        evidencia: `requestReferenceSpace('${tipo}') lançou ${nome}.`,
      });
    }
  }

  return leituras;
}

async function prepararSuperficieDeComposicao(sessao: XRSession): Promise<void> {
  const tela: HTMLCanvasElement = document.createElement('canvas');
  const contexto: WebGL2RenderingContext | WebGLRenderingContext | null =
    tela.getContext('webgl2', { xrCompatible: true }) ??
    tela.getContext('webgl', { xrCompatible: true });

  if (contexto == null) {
    throw new Error('Sem contexto WebGL: a sessão não teria onde compor quadro algum.');
  }

  await contexto.makeXRCompatible();
  sessao.updateRenderState({ baseLayer: new XRWebGLLayer(sessao, contexto) });
}

async function escolherEspacoDeObservacao(
  sessao: XRSession,
  concedidos: readonly string[],
): Promise<XRReferenceSpace | null> {
  const preferencia: readonly XRReferenceSpaceType[] = ['local-floor', 'local', 'viewer'];
  for (const tipo of preferencia) {
    if (!concedidos.includes(tipo)) {
      continue;
    }
    try {
      return await sessao.requestReferenceSpace(tipo);
    } catch {
      continue;
    }
  }
  return null;
}

function observar(sessao: XRSession, espaco: XRReferenceSpace | null): Promise<Observacao> {
  return new Promise<Observacao>((resolver) => {
    const inicio: number = performance.now();
    let quadros = 0;
    let vistas: number | null = null;
    let poseDisponivel = false;
    let primeiraPosicao: DOMPointReadOnly | null = null;
    let deslocamentoMaximo: number | null = null;
    let encerrado = false;

    const terminar = (): void => {
      if (encerrado) {
        return;
      }
      encerrado = true;
      sessao.removeEventListener('end', terminar);
      resolver({
        quadros,
        duracaoMs: Math.round(performance.now() - inicio),
        vistas,
        poseDisponivel,
        deslocamentoMaximoM: deslocamentoMaximo,
        impedimento: null,
      });
    };

    sessao.addEventListener('end', terminar);

    const passo = (_tempo: number, quadro: XRFrame): void => {
      if (encerrado) {
        return;
      }
      quadros += 1;

      if (espaco != null) {
        const pose: XRViewerPose | undefined = quadro.getViewerPose(espaco);
        if (pose != null) {
          poseDisponivel = true;
          vistas = pose.views.length;
          const posicao: DOMPointReadOnly = pose.transform.position;
          if (primeiraPosicao == null) {
            primeiraPosicao = posicao;
            deslocamentoMaximo = 0;
          } else {
            const distancia: number = Math.hypot(
              posicao.x - primeiraPosicao.x,
              posicao.y - primeiraPosicao.y,
              posicao.z - primeiraPosicao.z,
            );
            deslocamentoMaximo = Math.max(deslocamentoMaximo ?? 0, distancia);
          }
        }
      }

      const esgotou: boolean =
        quadros >= LIMITE_DE_QUADROS ||
        performance.now() - inicio >= LIMITE_DE_OBSERVACAO_MS;

      if (esgotou) {
        terminar();
        return;
      }
      sessao.requestAnimationFrame(passo);
    };

    sessao.requestAnimationFrame(passo);
  });
}

function conferirComposicao(
  modo: ModoSondavel,
  composicao: XREnvironmentBlendMode,
): ConferenciaDeComposicao {
  const declaracao = regimeDoModo(modo);
  if (declaracao == null) {
    return 'sem-declaracao';
  }
  return declaracao.composicaoEsperada.includes(composicao) ? 'confere' : 'discorda';
}

export function acrescentarSessao(base: Relatorio, leitura: LeituraDeSessao): Relatorio {
  const sessoes: readonly LeituraDeSessao[] = [
    ...base.sessoes.filter((anterior) => anterior.modo !== leitura.modo),
    leitura,
  ];
  const graus: GrausDeLiberdade = consolidarGraus(sessoes);

  return {
    ...base,
    momento: new Date().toISOString(),
    sessoes,
    graus,
    classe: classificarAparelho(
      modosSustentados(base.regimes),
      graus,
      base.ambiente.temApiXr,
    ),
  };
}

function consolidarGraus(sessoes: readonly LeituraDeSessao[]): GrausDeLiberdade {
  if (sessoes.some((sessao) => sessao.graus === 'seis')) {
    return 'seis';
  }
  if (sessoes.some((sessao) => sessao.graus === 'tres')) {
    return 'tres';
  }
  return 'indeterminado';
}
