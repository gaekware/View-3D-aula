# Quadro elétrico em trilho

Ambiente WebXR escrito em TypeScript sobre Three.js, entregue como Projeto
Integrador do Grupo 6 (Eduardo Menezes, Gustavo Leite, Adrian Wilmer e Kauê
França). A cena reproduz em escala 1:1 um quadro elétrico de 300 × 250 mm com
trilho DIN: a pessoa apanha dez módulos elétricos — um disjuntor geral e um
dispositivo diferencial, largos, mais oito disjuntores unipolares —, encaixa cada
um nas doze posições do trilho respeitando o passo de 17,5 mm, assenta o
barramento pente sobre os bornes superiores dos oito unipolares e fecha a
montagem com os bornes de terminal e o espelho frontal. A mesma tarefa roda nos
três regimes previstos em [`docs/especificacao.md`](docs/especificacao.md) — tela,
visor e câmera —, sendo o regime de tela o caso base, que não depende de
equipamento dedicado.

## Como rodar

```bash
npm install
npm run dev
```

O Vite sobe em HTTPS (certificado autoassinado), porque fora de contexto seguro a
API WebXR simplesmente não existe. O navegador avisa que a conexão não é confiável
na primeira visita: aceite para continuar. Se a porta 5173 estiver ocupada, o Vite
usa a seguinte e imprime o endereço certo no terminal. Para abrir no visor ou no
celular, use o endereço `Network` que o terminal imprime, na mesma rede Wi-Fi.
Detalhes de rede e de acesso pelo visor estão em
[`src/bancada/README.md`](src/bancada/README.md).

Duas páginas:

- `/` — a cena e a tarefa (regime de tela; **ENTER VR** e **START AR** abrem os
  outros dois quando o aparelho os sustenta, e dizem por que quando não).
- `/dispositivos.html` — a sonda de capacidades: o que este aparelho oferece,
  lido no próprio aparelho.

### A tarefa, no regime de tela

| O que fazer | Como |
| --- | --- |
| Apanhar e levar uma peça | arrastar com o botão esquerdo, da bandeja até o trilho |
| Girar a peça na mão | `R` (90°), ou roda do mouse / dois dedos no trackpad (15°) |
| Ver o clipe por baixo | `V` liga e desliga a vista inferior |
| Deslizar um módulo encaixado | arrastar ao longo do trilho; ele esbarra no vizinho |
| Retirar um módulo | arrastar para longe do trilho (mais de 25 mm) |
| Acionar uma alavanca | clicar na alavanca de um módulo montado |
| Orbitar | arrastar o fundo, fora das peças |

Quatro módulos estão de cabeça para baixo na bandeja (clipe laranja em cima):
solte um assim no trilho para ver a recusa de orientação, e gire com `R` duas
vezes para encaixar. O relatório à direita da placa lista as sete condições da
seção 6; o painel à esquerda mostra o custo do quadro.

| Tecla | Para conferir |
| --- | --- |
| `E` | encaixa a próxima peça na ordem certa (atalho de demonstração; não conta no teste) |
| `D` | devolve tudo à bandeja e zera a tarefa |
| `T` | folga perpendicular em teste: 6 / 10 / 16 mm ([protocolo](docs/testes-tolerancia.md)) |
| `X` | copia os registros do teste de tolerância em CSV |
| `G` | percorre os níveis 0 a 5 da ordem de degradação (o automático sobe sozinho até o 4) |
| `L` / `Q` | máquina lenta simulada / avanço por quadros (demonstração do Módulo 03) |
| `P` | move a placa: o que está encaixado vai junto (demonstração do Módulo 03) |

### Conferir sem navegador

```bash
npm run typecheck   # tipos
npm run conferir    # troca de pai, relógio, regras de encaixe e as sete condições
npm run build       # as duas páginas
```

## Aparelhos testados

| Aparelho | Regime que abriu | O que não abriu |
| --- | --- | --- |
| Notebook Acer Nitro ANV15-51 (i5-13420H, Intel UHD integrada), Windows 11, Chromium 153 e 158 | tela (`/` e `/dispositivos.html`, classe `somente-janela`); tarefa completa no Módulo 04 | visor e câmera: `isSessionSupported` devolveu `false` para `immersive-vr` e `immersive-ar`, e os botões mostram `VR NOT SUPPORTED` e `CÂMERA INDISPONÍVEL` |

Cada integrante acrescenta aqui os aparelhos em que abriu o ambiente,
incluindo o que não abriu. Uma linha só entra depois que alguém abriu o
ambiente naquele aparelho.

## Créditos e licenças dos ativos

A regra de aceitação do projeto é simples: só entra no repositório ativo cuja
licença permita redistribuição, e ativo cuja licença exija atribuição só é usado
com a atribuição publicada aqui.

### Ativos no repositório

Os dois arquivos de terceiros que a cena carrega estão em **CC0 1.0** (domínio
público), que **dispensa** atribuição. O grupo credita mesmo assim, por costume
da área e para deixar a procedência rastreável. A diferença é real: crédito de
CC0 é **escolha do grupo**, e retirá-lo não tornaria o uso irregular.

- **Bancada de apoio** — *Wooden Table 01*, Poly Haven,
  <https://polyhaven.com/a/WoodenTable_01> — CC0 1.0,
  <https://creativecommons.org/publicdomain/zero/1.0/>. Em
  `public/modelos/bancada/`. Alteração: escala não uniforme para a medida da
  seção 4 (tampo de 1,2 × 0,6 m a 0,9 m).
- **Iluminação de ambiente** — *Studio Small 09*, Poly Haven,
  <https://polyhaven.com/a/studio_small_09> — CC0 1.0. Em `public/ambiente/`,
  versão de 1k.

Todo o resto é do grupo e construído por código: módulos, trilho, placa, pente,
bornes, espelho e bandeja (`src/cena/modelos.ts`), as texturas de metal
escovado, chapa pintada e plástico, o atlas de etiquetas (`src/cena/texturas.ts`)
e o clique de encaixe (`src/cena/som.ts`).

### Avaliados e não usados (CC BY 4.0)

Os dois modelos abaixo foram escolhidos no Módulo 01 e substituídos por modelagem
própria no Módulo 04 (seções 3 e 12 da especificação). **Nenhum arquivo deles
está no repositório**, então a CC BY 4.0 não impõe obrigação aqui; a atribuição
fica como registro do que foi avaliado. Se algum deles voltar a ser usado, os
quatro elementos abaixo voltam a ser obrigatórios, mais a indicação das
alterações.

- *Miniature Circuit Breaker*, de GeniusPilot2016 —
  <https://sketchfab.com/3d-models/miniature-circuit-breaker-495b1a72038846b99286f7b96a157c1d>
  — CC BY 4.0, <https://creativecommons.org/licenses/by/4.0/>
- *Molded Case Circuit Breaker*, de GeniusPilot2016 —
  <https://sketchfab.com/3d-models/molded-case-circuit-breaker-0fad56b7b6e747f38338b5988e3863c0>
  — CC BY 4.0, <https://creativecommons.org/licenses/by/4.0/>

### Por que o GrabCAD ficou de fora

O GrabCAD é a fonte mais farta de modelos elétricos, e ainda assim nenhum arquivo
de lá entra neste repositório. O motivo está nos próprios *GrabCAD® Website Terms
of Use*: arquivos CAD publicados por membros são *User Submissions*, e a única
licença que o site concede a quem baixa é a **Cross License** da seção 6.2, que é
`non-sublicensable, non-assignable, and non-transferable` e cobre apenas
`use, reproduce, copy, modify, adapt, arrange, translate, and create derivative
works of such User Submissions for such user's own benefit and non-commercial,
internal use`. Não há aí direito de distribuir nem de exibir publicamente. A
seção 4, de restrições, fecha a porta com um exemplo que descreve exatamente o
caso: é vedado `otherwise distribute to any third party, or publicly perform,
display or communicate` o material `(for example, by uploading another user's
User Submission to another website or application)`. Publicar o arquivo num
repositório público é justamente isso — logo, GrabCAD fora.
