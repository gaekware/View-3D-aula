# Bancada - Módulo 02: dispositivos, rastreamento e graus de liberdade

Duas tarefas: uma sonda que interroga o aparelho e um relatório que se lê no
próprio aparelho interrogado. Nenhuma das duas desenha nada.

## Como rodar

```bash
cd standalone/ts
npm install
npm run dev
```

O Vite sobe em `https://localhost:5173/` e imprime também os endereços de rede.
O relatório está em `/dispositivos.html`; a bancada com renderização continua em
`/`, e as duas páginas se apontam uma para a outra.

O HTTPS é obrigatório: fora de contexto seguro a API XR desaparece inteira, e a
ausência se parece com aparelho incapaz. O certificado é autoassinado
(`@vitejs/plugin-basic-ssl`), então todo aparelho vai avisar que a conexão não é
confiável na primeira visita.

### Abrir no visor ou no celular

Use o endereço de rede que o Vite imprimiu
(`https://SEU-IP:5173/dispositivos.html`), com o aparelho na mesma rede. Se a
rede do laboratório isolar os clientes entre si, use um túnel e libere o host em
`vite.config.ts`:

```ts
server: { allowedHosts: ['.trycloudflare.com'] }
```

### Conferir o build

```bash
npm run typecheck
npm run build
```

São duas páginas independentes de propósito: a sonda não importa o three.js
(17 kB contra 642 kB), então ela carrega em aparelho onde a bancada não sobe, e
o aparelho que não renderiza é o que mais interessa diagnosticar.

## O que foi feito

### Tarefa 1: a sonda de capacidades

A sonda trabalha em duas alturas.

**Sem sessão** (`regimes.ts`, reaproveitado do módulo anterior): a consulta
grossa, `isSessionSupported` por regime. Roda sozinha quando a página carrega,
sem gesto de ninguém. Distingue três respostas, e não duas: `nao-sustentado` é o
aparelho dizendo que não faz; `barrado` é `SecurityError`, alguém entre a página
e o aparelho impedindo a pergunta de chegar. Tratar o segundo como o primeiro é
a primeira falha silenciosa que este módulo evita.

**Com sessão** (`devices/sonda.ts`): a pergunta fina. Abre `immersive-vr` ou
`immersive-ar` com `requiredFeatures` vazio, lê `enabledFeatures`, pede os cinco
espaços de referência um a um, monta a superfície de composição só para o laço de
quadros rodar, observa por até 1,5 s e fecha.

Decisões que valem defender:

- Nada em `requiredFeatures`. Um recurso exigido que o aparelho não tem derruba a
  sessão inteira, e o que sobra é uma falha sem informação. Como opcional, a
  sessão sobe e a ausência vira dado.
- Os espaços são pedidos um a um. `enabledFeatures` é uma declaração;
  `requestReferenceSpace` atendido é um fato. A inferência de graus de liberdade
  se apoia no fato, e o relatório mostra os dois para quem quiser comparar.
- `depth-sensing` ficou fora da lista. Pedi-lo exige um dicionário de
  configuração no mesmo `XRSessionInit`, e um pedido malformado rejeita a criação
  da sessão em vez de apenas negar o recurso.
- A janela de observação pode falhar sozinha. Sem camada base não há quadro, sem
  quadro não há pose, e nada disso invalida os espaços e recursos já lidos. O
  relatório sai parcial, com o buraco declarado.
- O deslocamento observado não promove ninguém a seis graus. Visor de três graus
  com modelo de pescoço também produz translação. O número fica registrado como
  observação, nunca como conclusão.

### A distinção que o enunciado cobra (`devices/recursos.ts`)

A API não entrega pronta: recurso que o aparelho não conhece e recurso que o
aparelho recusou passam pelo mesmo canal e os dois simplesmente não aparecem
depois. Construída à mão, em três estados:

| situação | estado | o que significa |
| --- | --- | --- |
| nome presente em `enabledFeatures` | `concedido` | o aparelho entregou |
| nome ausente de uma lista que existe | `recusado` | o aparelho respondeu não |
| a lista não existe | `indeterminado` | ninguém respondeu |

Navegador que não implementa `enabledFeatures` não está negando nada; está
calado. Escrever `false` aí é inventar uma resposta que ninguém deu, e é assim
que o resto do ambiente passa a acreditar num "não", ou num "sim", que o
aparelho nunca disse.

### Graus de liberdade (`devices/graus.ts`)

A API não expõe número de graus de liberdade, e isso não é omissão: o navegador
não conversa com o sensor, conversa com o runtime, e o que o runtime entrega são
espaços de referência. A inferência é conservadora de propósito: chão concedido é
evidência forte de posição rastreada, `viewer` sozinho é evidência forte da
ausência, e `local` no meio é genuinamente ambíguo, então devolve
`indeterminado` em vez de apostar.

A classificação do aparelho não olha para a cadeia de identificação do navegador
em momento nenhum. Ela aparece no relatório num bloco rotulado "o que este
relatório não usou para decidir", para quem quiser medir a diferença entre o que
o aparelho diz ser e o que ele concedeu.

### Tarefa 2: o relatório visível (`devices/relatorio.ts`)

HTML comum na mesma página que fez a pergunta: uma coluna, texto grande,
contraste alto, nenhuma biblioteca. As marcas de estado repetem o significado por
escrito, então quem não distingue as cores lê a mesma informação.

A regra da apresentação é a mesma da sonda: não existe célula vazia. Existe
célula que diz "ninguém respondeu". Botão desabilitado carrega a evidência ao
lado, porque botão morto sem explicação parece defeito da página quando é
resposta do aparelho.

O mesmo endereço, aberto em aparelhos de classes diferentes, produz relatórios
diferentes:

| aparelho | classe | o que muda no relatório |
| --- | --- | --- |
| desktop do laboratório | `somente-janela` | os dois botões imersivos desabilitados, com a evidência ao lado |
| celular com câmera | `aparelho-de-mao-com-camera` | só o regime aumentado sustentado; mira `screen` |
| visor de três graus | `visor-sem-posicao` | só `viewer` concedido; chão recusado |
| visor de seis graus | `visor-com-posicao` | `local-floor` concedido; duas vistas por quadro |

## Onde cada coisa mora

```
src/bancada/
  regimes.ts                módulo 01 reaproveitado: domínio + consulta grossa
  devices/
    recursos.ts             concedido / recusado / indeterminado
    graus.ts                inferência de graus e classe do aparelho
    entradas.ts             fontes de entrada e tipo de mira
    sonda.ts                Tarefa 1: a consulta contra o aparelho
    relatorio.ts            Tarefa 2: o relatório em HTML
    main.ts                 a página: liga sonda e relatório
```

`sonda.ts` interroga e `relatorio.ts` mostra; a separação é o que permite testar
a inferência sem abrir navegador nenhum.

## Ponto em aberto

`classificarAparelho` devolve `visor-com-posicao` quando os graus são
`indeterminado`, no ternário do fim da função. Um aparelho que só concedeu
`local` acaba classificado com posição sem que a evidência decida, e essa é a
única saída do arquivo onde há aposta em vez de recuo. Fica anotado para a
discussão.
