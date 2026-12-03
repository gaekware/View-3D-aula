/**
 * Confere as regras de encaixe e as sete condições da seção 6, sem navegador:
 * `npm run conferir`. Cada caso diz o que se esperava e o que saiu.
 */
import {
  CONFIG_PADRAO,
  condicoes,
  escolherVao,
  estadoVazio,
  faltamParaOPente,
  limitesDeDeslize,
  liberar,
  ocupar,
  orientacaoDoModulo,
  tarefaCumprida,
  type ConfigTarefa,
  type EstadoQuadro,
  type Quat,
  type TipoModulo,
} from '../src/cena/regras.ts';

let falhas = 0;
function conferir(nome: string, ok: boolean, detalhe: string): void {
  console.log(`${ok ? 'ok  ' : 'FALHA'} ${nome}\n      ${detalhe}`);
  if (!ok) falhas++;
}

const tipos = new Map<string, TipoModulo>([
  ['geral', 'geral'],
  ['DR', 'dr'],
  ...Array.from({ length: 8 }, (_, i) => [`U${i + 1}`, 'unipolar'] as [string, TipoModulo]),
]);

function montado(config: ConfigTarefa = CONFIG_PADRAO): EstadoQuadro {
  const e = estadoVazio(config, tipos);
  ocupar(e.posicoes, 'geral', 0, 2);
  ocupar(e.posicoes, 'DR', 2, 2);
  for (let i = 0; i < config.unipolares; i++) ocupar(e.posicoes, `U${i + 1}`, 4 + i, 1);
  for (const id of e.posicoes) if (id) e.clipeCerto.add(id);
  return e;
}

// --- Vão ---------------------------------------------------------------------
{
  const e = estadoVazio(CONFIG_PADRAO, tipos);
  const r = escolherVao(e.posicoes, 4.3, 1);
  conferir('trilho vazio: assenta no passo mais próximo', r.ok && r.inicio === 4, JSON.stringify(r));

  const r2 = escolherVao(e.posicoes, 10.9, 2);
  conferir('peça larga na ponta: não passa da posição 12', r2.ok && r2.inicio === 10, JSON.stringify(r2));
}
{
  const e = estadoVazio(CONFIG_PADRAO, tipos);
  ocupar(e.posicoes, 'U1', 0, 1);
  ocupar(e.posicoes, 'U2', 2, 1);
  const r = escolherVao(e.posicoes, 0.6, 2);
  conferir(
    'peça de dois passos num vão de um: recusa "vao"',
    !r.ok && r.motivo === 'vao' && r.livres === 1,
    JSON.stringify(r),
  );
}
{
  const e = estadoVazio(CONFIG_PADRAO, tipos);
  ocupar(e.posicoes, 'geral', 0, 2);
  const r = escolherVao(e.posicoes, 0.2, 1);
  conferir('posição ocupada: desliza até o vão livre mais próximo', r.ok && r.inicio === 2, JSON.stringify(r));
}
{
  const e = montado();
  const r = escolherVao(e.posicoes, 5, 1);
  conferir('trilho cheio: recusa "cheio"', !r.ok && r.motivo === 'cheio', JSON.stringify(r));
}

// --- Deslizar ----------------------------------------------------------------
{
  const e = estadoVazio(CONFIG_PADRAO, tipos);
  ocupar(e.posicoes, 'geral', 0, 2);
  ocupar(e.posicoes, 'U1', 6, 1);
  ocupar(e.posicoes, 'U2', 9, 1);
  liberar(e.posicoes, 'U1');
  const [min, max] = limitesDeDeslize(e.posicoes, 6, 1);
  conferir('deslizar esbarra nos vizinhos', min === 2 && max === 8, `faixa [${min}, ${max}], esperado [2, 8]`);
}

// --- Pente -------------------------------------------------------------------
{
  const e = montado();
  liberar(e.posicoes, 'U3');
  liberar(e.posicoes, 'U7');
  conferir('pente com dois unipolares faltando', faltamParaOPente(e, CONFIG_PADRAO) === 2, `faltam ${faltamParaOPente(e, CONFIG_PADRAO)}`);
  conferir('pente com os oito no lugar', faltamParaOPente(montado(), CONFIG_PADRAO) === 0, 'faltam 0');
}
{
  // DR nas posições 5 e 6: estão ocupadas, mas não por unipolares.
  const e = estadoVazio(CONFIG_PADRAO, tipos);
  ocupar(e.posicoes, 'DR', 4, 2);
  for (let i = 0; i < 6; i++) ocupar(e.posicoes, `U${i + 1}`, 6 + i, 1);
  conferir('pente recusa posição ocupada por peça larga', faltamParaOPente(e, CONFIG_PADRAO) === 2, `faltam ${faltamParaOPente(e, CONFIG_PADRAO)}`);
}

// --- Sete condições ----------------------------------------------------------
{
  const e = montado();
  const antes = condicoes(e, CONFIG_PADRAO).filter((c) => !c.ok).map((c) => c.numero);
  conferir('sem pente, bornes e espelho: falham 6 e 7', antes.join() === '6,7', `falham ${antes.join(', ')}`);

  e.pente = true;
  for (let i = 0; i < 6; i++) ocupar(e.bornes, `B${i + 1}`, i, 1);
  e.espelho = true;
  conferir('tudo no lugar: tarefa cumprida', tarefaCumprida(e, CONFIG_PADRAO), 'as sete valem');
}
{
  const e = estadoVazio(CONFIG_PADRAO, tipos);
  ocupar(e.posicoes, 'DR', 0, 2);
  ocupar(e.posicoes, 'geral', 2, 2);
  for (let i = 0; i < 8; i++) ocupar(e.posicoes, `U${i + 1}`, 4 + i, 1);
  for (const id of e.posicoes) if (id) e.clipeCerto.add(id);
  const falham = condicoes(e, CONFIG_PADRAO).filter((c) => !c.ok).map((c) => c.numero);
  conferir('geral e DR trocados: falham 2 e 3', falham.includes(2) && falham.includes(3) && !falham.includes(1), `falham ${falham.join(', ')}`);
}
{
  const config: ConfigTarefa = { unipolares: 4 };
  const e = montado(config);
  e.pente = true;
  for (let i = 0; i < 6; i++) ocupar(e.bornes, `B${i + 1}`, i, 1);
  e.espelho = true;
  conferir('degradação 5: seis módulos em oito posições', e.posicoes.length === 8 && tarefaCumprida(e, config), `${e.posicoes.length} posições`);
}

// --- Orientação --------------------------------------------------------------
{
  const eixoAngulo = (eixo: [number, number, number], graus: number): Quat => {
    const r = ((graus / 2) * Math.PI) / 180;
    return [eixo[0] * Math.sin(r), eixo[1] * Math.sin(r), eixo[2] * Math.sin(r), Math.cos(r)];
  };
  const casos: [string, Quat, string][] = [
    ['sem giro', [0, 0, 0, 1], 'certa'],
    ['10° de rolagem', eixoAngulo([0, 0, 1], 10), 'certa'],
    ['20° de rolagem', eixoAngulo([0, 0, 1], 20), 'torta'],
    ['40° de rolagem', eixoAngulo([0, 0, 1], 40), 'clipe'],
    ['de cabeça para baixo', eixoAngulo([0, 0, 1], 180), 'clipe'],
    ['de costas (180° em y)', eixoAngulo([0, 1, 0], 180), 'frente'],
  ];
  for (const [nome, q, esperado] of casos) {
    const r = orientacaoDoModulo(q);
    conferir(`orientação: ${nome}`, r === esperado, `deu "${r}", esperado "${esperado}"`);
  }
}

console.log(falhas ? `\n${falhas} caso(s) falharam.` : '\nTodas as regras conferem.');
if (falhas) throw new Error(`${falhas} regra(s) não conferem.`);
