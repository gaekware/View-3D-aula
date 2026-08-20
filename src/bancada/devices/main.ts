import { desenharRelatorio } from './relatorio';
import {
  acrescentarSessao,
  sondarSemSessao,
  sondarSessao,
  type ModoSondavel,
  type Relatorio,
} from './sonda';

const destino = document.getElementById('relatorio') as HTMLElement | null;
const aviso = document.getElementById('aviso') as HTMLElement | null;
const botaoVr = document.getElementById('sondar-vr') as HTMLButtonElement | null;
const botaoAr = document.getElementById('sondar-ar') as HTMLButtonElement | null;

if (destino == null || aviso == null || botaoVr == null || botaoAr == null) {
  throw new Error('A página não tem os elementos de que o relatório precisa.');
}

function anunciar(texto: string, tom: 'neutro' | 'erro' = 'neutro'): void {
  aviso!.textContent = texto;
  aviso!.className = `aviso aviso-${tom}`;
}

function explicarFalha(nome: string, modo: ModoSondavel, detalhe: string): string {
  switch (nome) {
    case 'NotSupportedError':
      return `O aparelho recusou ${modo}: ele respondeu que não faz este regime. (${detalhe})`;
    case 'SecurityError':
      return `O pedido de ${modo} foi barrado antes de chegar ao aparelho: contexto inseguro ou política de permissões. Isso não diz nada sobre o que o aparelho faz. (${detalhe})`;
    case 'NotAllowedError':
      return `A sessão de ${modo} não foi autorizada: pode ter faltado o gesto de quem usa, ou a permissão foi negada. (${detalhe})`;
    case 'InvalidStateError':
      return `Já havia uma sessão aberta quando esta foi pedida. Feche a anterior e tente de novo. (${detalhe})`;
    case 'AbortError':
      return `A sessão de ${modo} foi cancelada antes de abrir. (${detalhe})`;
    default:
      return `Sondagem em ${modo} não completou: ${nome}, ${detalhe}`;
  }
}

async function iniciar(): Promise<void> {
  let relatorio: Relatorio = await sondarSemSessao();
  desenharRelatorio(destino!, relatorio);

  function ajustarBotoes(): void {
    const pares: ReadonlyArray<readonly [HTMLButtonElement, ModoSondavel]> = [
      [botaoVr!, 'immersive-vr'],
      [botaoAr!, 'immersive-ar'],
    ];

    for (const [botao, modo] of pares) {
      const podeAbrir: boolean = relatorio.regimes.some(
        (leitura) => leitura.declaracao.modo === modo && leitura.suporte === 'sustentado',
      );
      botao.disabled = !podeAbrir;
      botao.title = podeAbrir
        ? 'Abre a sessão por instantes, lê o que o aparelho concede e fecha sozinha.'
        : 'A consulta grossa diz que este aparelho não entra neste regime; a evidência está no relatório abaixo.';
    }
  }

  async function sondar(modo: ModoSondavel, botao: HTMLButtonElement): Promise<void> {
    const rotuloOriginal: string = botao.textContent ?? '';
    botao.disabled = true;
    botao.textContent = 'sondando...';
    anunciar('A sessão vai abrir por um instante e fechar sozinha. O relatório fica nesta página.');

    try {
      const leitura = await sondarSessao(modo);
      relatorio = acrescentarSessao(relatorio, leitura);
      desenharRelatorio(destino!, relatorio);
      anunciar(`Sondagem em ${modo} concluída: ${leitura.observacao.quadros} quadros observados.`);
    } catch (erro: unknown) {
      const nome: string = erro instanceof DOMException ? erro.name : 'Error';
      const detalhe: string = erro instanceof Error ? erro.message : String(erro);
      anunciar(explicarFalha(nome, modo, detalhe), 'erro');
    } finally {
      botao.textContent = rotuloOriginal;
      ajustarBotoes();
    }
  }

  botaoVr!.addEventListener('click', () => void sondar('immersive-vr', botaoVr!));
  botaoAr!.addEventListener('click', () => void sondar('immersive-ar', botaoAr!));

  ajustarBotoes();
  anunciar(
    relatorio.ambiente.temApiXr
      ? 'Consulta grossa feita. Para a pergunta fina, use um dos botões acima.'
      : 'Este navegador não expõe a API XR nesta página. O relatório abaixo mostra o que dá para dizer mesmo assim.',
  );
}

void iniciar();
