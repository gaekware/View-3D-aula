# Como complementar a especificação — Adrian e Kauê

Este documento é o mesmo para os dois. Leiam inteiro, cada um faz a sua parte, e
cada um comita a sua.

## A regra que vale para tudo aqui

**Complementar, não reescrever.** A especificação em
[`docs/especificacao.md`](especificacao.md) já está completa nas quatorze seções
e já foi decidida — cena, escalas, ordem de montagem, regimes, orçamento,
tolerâncias. Nada disso está aberto para revisão de estilo.

O que falta são **duas lacunas concretas**, descritas abaixo. Cada uma é um lugar
onde o documento promete algo que não existe, ou afirma um número que não fecha.
Mexam nesses pontos e no que eles obrigam a ajustar — em mais nada.

Se discordarem de alguma decisão já tomada, escrevam a discordância aqui no
grupo antes de editar. Decisão trocada no meio, sem aviso, é exatamente o que a
especificação existe para evitar.

## O estado atual, para vocês não precisarem ler tudo

A cena é um **quadro elétrico em trilho**: uma placa de fundo de 300 × 250 mm com
um trilho DIN, sobre a qual a pessoa encaixa **dez módulos elétricos ocupando doze
posições** — um disjuntor geral e um dispositivo diferencial, largos, valendo duas
posições cada, mais oito disjuntores estreitos. O passo do módulo é 17,5 mm. Com
os oito estreitos no lugar, um barramento pente assenta sobre os bornes
superiores dos oito de uma vez; depois vêm os bornes de terminal e o espelho
frontal.

Escala 1:1 nos três regimes — tela, visor e câmera. Laboratório com vídeo
integrado, sem placa dedicada, e menos visores que grupos: o regime de tela é o
caso base e não depende de equipamento.

Já resolvido nesta rodada, para não refazerem: a seção 7 passou a declarar que
**não há recusa ao longo do trilho** (o trilho DIN aceita o módulo em qualquer
ponto do comprimento), e quem recusa virou a folga perpendicular, que caiu de 20
para 10 mm.

---

## Lacuna 1 — Adrian Wilmer: o orçamento não fecha

### Onde

Seções 3 (inventário), 10 (orçamento) e 12 (ativos).

### O que está escrito hoje

A seção 3 declara **32 instâncias em 11 malhas**. A seção 10 põe o teto em
**150 mil triângulos** para a cena inteira, 3 mil por disjuntor unipolar, 5 mil
por peça larga, 4 mil para a bancada e 1 mil para cada peça construída por
código. A seção 12 já tem os modelos escolhidos, com contagem conferida na
fonte: o unipolar tem **2.000 triângulos**, o corpo largo tem **2.700**.

### O problema

**Primeiro: o item 3 da ordem de degradação aponta para um arquivo que não
existe.** A seção 10 diz:

> 3. Os modelos de disjuntor caem para a versão de 800 triângulos.

Não existe versão de 800 triângulos em lugar nenhum do projeto. A seção 12 lista
um modelo só por peça, e nenhuma linha diz quem faria a reduzida nem quando. O
item promete um degrau que o projeto não tem — e degradação prometida é a coisa
que só se descobre quando a cena já está travando.

Três saídas, escolha uma:

- Alguém gera a versão reduzida, e isso vira uma linha na seção 13, com bloco
  definido. Sem bloco definido continua sendo promessa.
- O item 3 sai, e a degradação passa a ter quatro passos.
- O item 3 vira algo que o projeto consegue fazer sem trabalho novo — por
  exemplo, desligar o modelo importado e pôr um bloco simples no lugar.

**Segundo: refaça a soma.** A seção 12 afirma "cerca de 30 mil triângulos".
Confira instância por instância a partir da tabela da seção 3, e lembre de somar
o que a seção 12 acrescentou depois: os **bornes superiores por código**, dois
prismas de 5 × 4 mm por módulo, em dez módulos. Se der outro número, corrija o
texto.

**Terceiro: os quatro mapas de textura.** A seção 10 limita a 4 mapas distintos.
Some os da seção 12 — dois materiais do ambientCG, o atlas de etiquetas feito
pelo grupo, e as texturas que vêm dentro dos dois modelos importados. Se não
couber em quatro, o número da seção 10 é que está errado; corrija ele, não a
realidade.

### O que você entrega

Edições em `docs/especificacao.md`, nas seções 10 e 12 (e na 13, se escolher a
primeira saída).

---

## Lacuna 2 — Kauê França: a atribuição prometida não existe

### Onde

Seção 12, e a raiz do repositório.

### O que está escrito hoje

A tabela da seção 12 registra origem, licença e endereço de cada ativo:

| Arquivo | Origem | Licença |
| --- | --- | --- |
| Disjuntor unipolar | "Miniature Circuit Breaker", de GeniusPilot2016 | CC-BY |
| Disjuntor bipolar e DR | "Molded Case Circuit Breaker", de GeniusPilot2016 | CC-BY |
| Bancada de apoio | Poly Haven, categoria de mesas | CC0 |

E o texto abaixo da tabela promete:

> Ativo cuja licença exija atribuição entra com a atribuição escrita nesta tabela
> e no `README`.

### O problema

**Não existe `README.md` na raiz do repositório.** Existe um em
`src/bancada/README.md`, que documenta o módulo 02 e não fala de ativos. A seção
12 promete uma coisa que não está em lugar nenhum.

E não é formalidade: CC-BY não é licença livre de obrigação. Ela permite usar,
inclusive comercialmente, **desde que a atribuição esteja escrita**. Sem ela, o
uso é irregular — e são dois dos três modelos da cena.

### O que você entrega

**1. Crie o `README.md` na raiz**, ao lado de `package.json`. Um parágrafo
dizendo o que é o projeto, e uma seção de créditos. A atribuição CC-BY exige
quatro coisas por ativo, nenhuma opcional:

- título da obra
- autor
- endereço de onde veio
- licença, nomeada e com link

Não copie texto pronto: escreva o seu com esses quatro elementos. A página
oficial da licença é `creativecommons.org/licenses/by/4.0/`.

O modelo do Poly Haven é CC0 e **não exige** atribuição. Creditar mesmo assim é
costume, e cabe a você decidir — se entrar, marque que é cortesia e não
obrigação. A diferença entre o que a licença exige e o que o grupo escolheu fazer
é o tipo de coisa que a arguição pergunta.

**2. Confira a tabela contra a fonte.** Abra os dois endereços do Sketchfab e
veja se autor e título estão escritos certo no documento.

**3. Confira a regra de exclusão.** A seção 12 diz que o GrabCAD está fora porque
os termos de lá não permitem republicar o arquivo. Confira se continua verdade.
Se achar que está errado, corrija — com o trecho dos termos citado.

---

## Como comitar sem atropelar o outro

Os dois mexem no **mesmo arquivo**, `docs/especificacao.md`, mas em seções
diferentes — o git costuma juntar isso sozinho. O que não pode é trabalhar sobre
uma cópia velha.

Antes de começar:

```bash
cd standalone/ts
git pull
```

Depois de editar:

```bash
git add docs/especificacao.md          # o Kauê acrescenta README.md
git commit -m "docs: <o que voce fez> (<seu nome>)"
git pull --rebase
git push
```

O `git pull --rebase` antes do push é o que evita o encontrão: se o outro já
enviou, o seu commit é recolocado em cima do dele. Se o git reclamar de conflito,
não force nada — avise no grupo.

Confira que você aparece no histórico:

```bash
git shortlog -sne
```

## Por que cada um comita o seu

O enunciado do trabalho é explícito: cada integrante registra ao menos uma
contribuição no histórico de versões, e diz que documento inteiro enviado por uma
pessoa só "descreve, com precisão, como o grupo trabalhou". É esse histórico que
a arguição individual abre — e a pergunta que ela faz sai de uma decisão
específica do documento. Se te perguntarem sobre a ordem de degradação ou sobre a
licença dos modelos, a resposta precisa ser de quem decidiu.
