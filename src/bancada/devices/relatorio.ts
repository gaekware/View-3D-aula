import { descreverLado, descreverMira, type LeituraDeEntrada } from './entradas';
import { descreverClasse, descreverGraus } from './graus';
import { descreverEstado, type EstadoDeRecurso, type LeituraDeRecurso } from './recursos';
import type {
  ConferenciaDeComposicao,
  LeituraDeEspaco,
  LeituraDeSessao,
  Relatorio,
} from './sonda';
import type { LeituraDeRegime, SuporteDeRegime } from '../regimes';

function elem<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  classe?: string,
  texto?: string,
): HTMLElementTagNameMap[K] {
  const no = document.createElement(tag);
  if (classe != null) {
    no.className = classe;
  }
  if (texto != null) {
    no.textContent = texto;
  }
  return no;
}

function secao(titulo: string, subtitulo?: string): HTMLElement {
  const bloco = elem('section', 'bloco');
  bloco.appendChild(elem('h2', undefined, titulo));
  if (subtitulo != null) {
    bloco.appendChild(elem('p', 'nota', subtitulo));
  }
  return bloco;
}

function linha(rotulo: string, valor: HTMLElement | string, evidencia?: string): HTMLElement {
  const item = elem('div', 'linha');
  item.appendChild(elem('span', 'rotulo', rotulo));

  const corpo = elem('div', 'corpo');
  if (typeof valor === 'string') {
    corpo.appendChild(elem('span', 'valor', valor));
  } else {
    corpo.appendChild(valor);
  }
  if (evidencia != null) {
    corpo.appendChild(elem('p', 'evidencia', evidencia));
  }
  item.appendChild(corpo);
  return item;
}

function marca(tom: 'sim' | 'nao' | 'duvida' | 'neutro', texto: string): HTMLElement {
  return elem('span', `marca marca-${tom}`, texto);
}

function marcaDeRecurso(estado: EstadoDeRecurso): HTMLElement {
  switch (estado) {
    case 'concedido':
      return marca('sim', 'concedido');
    case 'recusado':
      return marca('nao', 'recusado');
    case 'indeterminado':
      return marca('duvida', 'indeterminado');
    case 'nao-pedido':
      return marca('neutro', 'não pedido');
  }
}

function marcaDeSuporte(suporte: SuporteDeRegime): HTMLElement {
  switch (suporte) {
    case 'sustentado':
      return marca('sim', 'sustentado');
    case 'nao-sustentado':
      return marca('nao', 'não sustentado');
    case 'barrado':
      return marca('duvida', 'barrado antes de chegar');
    case 'sem-api':
      return marca('neutro', 'sem API para perguntar');
  }
}

function blocoVeredito(relatorio: Relatorio): HTMLElement {
  const bloco = elem('section', 'bloco veredito');
  bloco.appendChild(elem('p', 'veredito-rotulo', 'Classe do aparelho, deduzida do que ele concedeu'));
  bloco.appendChild(elem('h1', undefined, relatorio.classe));
  bloco.appendChild(elem('p', 'veredito-frase', descreverClasse(relatorio.classe)));
  bloco.appendChild(elem('p', 'veredito-graus', descreverGraus(relatorio.graus)));

  if (relatorio.sessoes.length === 0) {
    bloco.appendChild(
      elem(
        'p',
        'nota',
        'Nenhuma sessão foi aberta ainda. Tudo acima veio da consulta grossa, que não precisa de sessão, e por isso os graus de liberdade continuam indeterminados. Use os botões abaixo para fazer a pergunta fina.',
      ),
    );
  }
  return bloco;
}

function blocoAmbiente(relatorio: Relatorio): HTMLElement {
  const bloco = secao('Ambiente', 'O que existe entre a página e o aparelho.');
  const ambiente = relatorio.ambiente;

  bloco.appendChild(
    linha(
      'API XR',
      ambiente.temApiXr ? marca('sim', 'presente') : marca('nao', 'ausente'),
      'navigator.xr é o único ponto de entrada; sem ele não há pergunta a fazer.',
    ),
  );
  bloco.appendChild(
    linha(
      'Contexto seguro',
      ambiente.contextoSeguro ? marca('sim', 'sim') : marca('nao', 'não'),
      'Fora de contexto seguro a API some inteira, e a ausência se parece com aparelho incapaz.',
    ),
  );
  bloco.appendChild(linha('Origem', ambiente.origem));
  bloco.appendChild(linha('Momento da leitura', relatorio.momento));
  return bloco;
}

function blocoRegimes(regimes: readonly LeituraDeRegime[]): HTMLElement {
  const bloco = secao(
    'Consulta grossa: em que regimes este aparelho entra',
    'A pergunta do módulo anterior, reaproveitada inteira. Não abre sessão e não pede gesto de ninguém.',
  );

  for (const leitura of regimes) {
    const item = elem('div', 'regime');
    const cabeca = elem('div', 'regime-cabeca');
    cabeca.appendChild(elem('h3', undefined, leitura.declaracao.nome));
    cabeca.appendChild(marcaDeSuporte(leitura.suporte));
    item.appendChild(cabeca);
    item.appendChild(elem('p', 'pretensao', leitura.declaracao.pretensao));
    item.appendChild(elem('p', 'evidencia', leitura.evidencia));
    bloco.appendChild(item);
  }
  return bloco;
}

function blocoEspacos(espacos: readonly LeituraDeEspaco[]): HTMLElement {
  const bloco = elem('div', 'sub');
  bloco.appendChild(elem('h3', undefined, 'Espaços de referência'));
  bloco.appendChild(
    elem(
      'p',
      'nota',
      'Pedidos um a um, dentro da sessão. Esta é a evidência direta: a lista de recursos é uma declaração, o pedido atendido é um fato, e é sobre estes que a inferência de graus de liberdade se apoia.',
    ),
  );

  for (const espaco of espacos) {
    bloco.appendChild(
      linha(
        espaco.tipo,
        espaco.estado === 'concedido' ? marca('sim', 'concedido') : marca('nao', 'recusado'),
        espaco.evidencia,
      ),
    );
  }
  return bloco;
}

function blocoRecursos(
  recursos: readonly LeituraDeRecurso[],
  listaExiste: boolean,
): HTMLElement {
  const bloco = elem('div', 'sub');
  bloco.appendChild(elem('h3', undefined, 'Recursos opcionais'));
  bloco.appendChild(
    elem(
      'p',
      'nota',
      listaExiste
        ? 'A sessão expõe a lista do que concedeu. Nome ausente de uma lista que existe é recusa: o aparelho respondeu não.'
        : 'A sessão não expõe enabledFeatures. Não há lista para consultar, e ausência de lista não é negativa: todo recurso abaixo fica indeterminado, e escrever "não" aqui seria inventar uma resposta que ninguém deu.',
    ),
  );

  for (const recurso of recursos) {
    bloco.appendChild(
      linha(
        recurso.nome,
        marcaDeRecurso(recurso.estado),
        `${descreverEstado(recurso.estado)}: ${recurso.evidencia}`,
      ),
    );
  }
  return bloco;
}

function blocoEntradas(entradas: readonly LeituraDeEntrada[]): HTMLElement {
  const bloco = elem('div', 'sub');
  bloco.appendChild(elem('h3', undefined, 'Fontes de entrada declaradas'));

  if (entradas.length === 0) {
    bloco.appendChild(
      elem(
        'p',
        'nota',
        'Nenhuma fonte declarada na janela de observação. Isso não quer dizer que o aparelho não tenha controle: muitos runtimes só declaram a fonte depois do primeiro gesto, e a janela desta sonda dura pouco mais de um segundo.',
      ),
    );
    return bloco;
  }

  entradas.forEach((entrada, indice) => {
    const item = elem('div', 'entrada');
    item.appendChild(elem('h4', undefined, `Fonte ${indice + 1}: ${descreverLado(entrada.lado)}`));
    item.appendChild(linha('Mira', entrada.mira, descreverMira(entrada.mira)));
    item.appendChild(
      linha(
        'Pose de punho',
        entrada.comPoseDePunho ? marca('sim', 'declarada') : marca('nao', 'não declarada'),
        'Sem pose de punho não há onde desenhar o controle: só existe o raio, não a mão.',
      ),
    );
    item.appendChild(
      linha(
        'Mão articulada',
        entrada.comMaoArticulada
          ? marca('sim', `${entrada.quantidadeDeArticulacoes ?? 0} articulações`)
          : marca('nao', 'não'),
      ),
    );
    item.appendChild(
      linha('Perfis', entrada.perfis.length > 0 ? entrada.perfis.join(', ') : '(nenhum declarado)'),
    );
    bloco.appendChild(item);
  });
  return bloco;
}

function marcaDeConferencia(conferencia: ConferenciaDeComposicao): HTMLElement {
  switch (conferencia) {
    case 'confere':
      return marca('sim', 'confere com o declarado');
    case 'discorda':
      return marca('duvida', 'o aparelho discorda do declarado');
    case 'sem-declaracao':
      return marca('neutro', 'sem declaração a conferir');
  }
}

function blocoObservacao(sessao: LeituraDeSessao): HTMLElement {
  const bloco = elem('div', 'sub');
  const observacao = sessao.observacao;
  bloco.appendChild(elem('h3', undefined, 'Janela de observação'));

  if (observacao.impedimento != null) {
    bloco.appendChild(
      linha(
        'Janela',
        marca('duvida', 'não rodou'),
        `${observacao.impedimento} Nada abaixo desta linha foi medido, e janela que não rodou não é aparelho sem pose. Tudo o que está acima, nos espaços e nos recursos, continua valendo.`,
      ),
    );
    return bloco;
  }

  bloco.appendChild(
    linha('Quadros observados', `${observacao.quadros} em ${observacao.duracaoMs} ms`),
  );
  bloco.appendChild(
    linha(
      'Vistas por quadro',
      observacao.vistas == null
        ? marca('duvida', 'não foi possível ler')
        : marca('neutro', `${observacao.vistas}`),
      observacao.vistas === 2
        ? 'Duas vistas: o aparelho compõe uma imagem por olho.'
        : observacao.vistas === 1
          ? 'Uma vista: composição mono, típica de tela que não se veste.'
          : 'Sem pose de quem observa, não há vistas a contar.',
    ),
  );
  bloco.appendChild(
    linha(
      'Deslocamento observado',
      observacao.deslocamentoMaximoM == null
        ? marca('duvida', 'não medido')
        : marca('neutro', `${(observacao.deslocamentoMaximoM * 100).toFixed(1)} cm`),
      'Observação, não conclusão: visor de três graus com modelo de pescoço também produz translação, e por isso este número não promove ninguém a seis graus.',
    ),
  );
  return bloco;
}

function blocoSessao(sessao: LeituraDeSessao): HTMLElement {
  const bloco = secao(
    `Pergunta fina: sessão ${sessao.modo}`,
    'O que só a sessão aberta responde. A sessão subiu, foi lida e fechou sozinha.',
  );

  bloco.appendChild(
    linha(
      'Composição de fundo',
      marca('neutro', sessao.composicao),
      'É aqui que o aparelho pode contradizer o que a Bancada declarou no módulo anterior.',
    ),
  );
  bloco.appendChild(linha('Conferência', marcaDeConferencia(sessao.composicaoConfere)));
  bloco.appendChild(
    linha(
      'Modo de interação',
      sessao.interacao === 'indeterminado'
        ? marca('duvida', 'indeterminado')
        : marca('neutro', sessao.interacao),
    ),
  );
  bloco.appendChild(linha('Visibilidade no fim da leitura', marca('neutro', sessao.visibilidade)));
  bloco.appendChild(
    linha(
      'Graus de liberdade nesta sessão',
      marca(
        sessao.graus === 'indeterminado' ? 'duvida' : 'neutro',
        sessao.graus,
      ),
      descreverGraus(sessao.graus),
    ),
  );

  bloco.appendChild(blocoEspacos(sessao.espacos));
  bloco.appendChild(blocoRecursos(sessao.recursos, sessao.listaDeRecursosExiste));
  bloco.appendChild(blocoEntradas(sessao.entradas));
  bloco.appendChild(blocoObservacao(sessao));
  return bloco;
}

function blocoNaoUsado(relatorio: Relatorio): HTMLElement {
  const bloco = secao(
    'O que este relatório não usou para decidir',
    'A cadeia de identificação do navegador é a informação mais fácil de obter e a mais confortável de ler. Ela também é editável por quem usa, imitada por outros aparelhos e envelhece a cada versão. Está aqui para comparação, e não entrou em nenhuma decisão acima.',
  );
  const caixa = elem('pre', 'cadeia', relatorio.ambiente.cadeiaDeIdentificacao);
  bloco.appendChild(caixa);
  return bloco;
}

function blocoBruto(relatorio: Relatorio): HTMLElement {
  const detalhes = elem('details', 'bloco');
  detalhes.appendChild(elem('summary', undefined, 'Relatório bruto (a mesma estrutura que o resto do ambiente consulta)'));
  detalhes.appendChild(elem('pre', 'bruto', JSON.stringify(relatorio, null, 2)));
  return detalhes;
}

export function desenharRelatorio(destino: HTMLElement, relatorio: Relatorio): void {
  destino.replaceChildren();
  destino.appendChild(blocoVeredito(relatorio));
  destino.appendChild(blocoAmbiente(relatorio));
  destino.appendChild(blocoRegimes(relatorio.regimes));
  for (const sessao of relatorio.sessoes) {
    destino.appendChild(blocoSessao(sessao));
  }
  destino.appendChild(blocoNaoUsado(relatorio));
  destino.appendChild(blocoBruto(relatorio));
}
