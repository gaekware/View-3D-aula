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
usa a seguinte e imprime o endereço certo no terminal. Detalhes de rede, acesso
pelo visor e conferência de build estão em
[`src/bancada/README.md`](src/bancada/README.md).

Duas páginas:

- `/` — a bancada, com a cena desenhada (regime de tela; **ENTER VR** e
  **START AR** abrem os outros dois quando o aparelho os sustenta).
- `/dispositivos.html` — a sonda de capacidades: o que este aparelho oferece,
  lido no próprio aparelho.

### A demonstração do Módulo 03

No regime de tela, arrastando com o mouse para orbitar em volta da placa:

| Passo | Como | O que conferir |
| --- | --- | --- |
| 1. A cena abre com os objetos prometidos | abrir `/` | placa, trilho, 10 módulos com etiqueta, pente, 6 bornes, espelho, bandeja e bancada; o painel diz `instâncias 32` |
| 2. Um objeto se move junto com outro porque está preso a ele | `E` duas ou três vezes, depois `P` | os módulos encaixados andam com a placa; os que estão na bandeja ficam parados |
| 3. Um objeto troca de pai e continua onde estava no mundo | `E` | o painel e o console mostram a posição no mundo antes e depois, e `\|Δ\|` de 0,0000 mm |
| 4. O custo do quadro está visível dentro da cena | o painel à esquerda da placa | intervalo, pior quadro, trabalho de CPU, triângulos, contra o teto |

`L` simula uma máquina lenta e `Q` troca o avanço por tempo pelo avanço por
quadros, que é a alternativa descartada: com as duas ligadas, a placa passa a
levar outro tempo para andar. `D` devolve todos os módulos à bandeja.

### Conferir sem navegador

```bash
npm run typecheck   # tipos
npm run conferir    # troca de pai (8 casos, incluindo os de fronteira) e relógio
npm run build       # as duas páginas
```

## Aparelhos testados

| Aparelho | Regime que abriu | O que não abriu |
| --- | --- | --- |
| Notebook Acer Nitro ANV15-51 (i5-13420H, Intel UHD integrada), Windows 11, Chromium 153 | tela (`/` e `/dispositivos.html`, classe `somente-janela`) | visor e câmera: `isSessionSupported` devolveu `false` para `immersive-vr` e `immersive-ar`, e o botão mostra `VR NOT SUPPORTED` |

Cada integrante acrescenta aqui os aparelhos em que abriu o ambiente,
incluindo o que não abriu. Uma linha só entra depois que alguém abriu o
ambiente naquele aparelho.

## Créditos e licenças dos ativos

Esta seção é a atribuição escrita que a seção 12 da especificação exige. A regra
de aceitação do projeto é simples: só entra no repositório ativo cuja licença
permita redistribuição, e ativo cuja licença exija atribuição só é usado com a
atribuição publicada aqui.

### Ativos sob CC BY 4.0 — atribuição obrigatória

Os dois modelos abaixo estão sob **CC BY 4.0**, que autoriza usar, modificar e
redistribuir a obra, inclusive comercialmente, **sob a condição** de creditar o
autor, apontar a origem, nomear a licença e sinalizar as alterações feitas. Sem
esses quatro elementos escritos, o uso fica irregular — por isso eles não são
opcionais e não saem daqui.

**1. Disjuntor unipolar da cena**

- **Título:** *Miniature Circuit Breaker*
- **Autor:** GeniusPilot2016
- **Origem:** <https://sketchfab.com/3d-models/miniature-circuit-breaker-495b1a72038846b99286f7b96a157c1d>
- **Licença:** Creative Commons Atribuição 4.0 Internacional (CC BY 4.0) —
  <https://creativecommons.org/licenses/by/4.0/>
- **Alterações:** sim. O autor declara que os terminais de conexão e as faces
  laterais não foram modelados; como o barramento pente da cena precisa assentar
  exatamente sobre os bornes superiores, o grupo acrescenta esses bornes por
  código — dois prismas de 5 × 4 mm por módulo — ao modelo importado.

**2. Corpo dos dois módulos largos (disjuntor geral e dispositivo diferencial)**

- **Título:** *Molded Case Circuit Breaker*
- **Autor:** GeniusPilot2016
- **Origem:** <https://sketchfab.com/3d-models/molded-case-circuit-breaker-0fad56b7b6e747f38338b5988e3863c0>
- **Licença:** Creative Commons Atribuição 4.0 Internacional (CC BY 4.0) —
  <https://creativecommons.org/licenses/by/4.0/>
- **Alterações:** sim, quando usado. O modelo é de um disjuntor de caixa moldada
  e serve à cena pela proporção, não pela fidelidade; recebe o mesmo acréscimo de
  bornes por código. Se na montagem ele destoar, o plano B da seção 12 substitui
  as duas peças largas por geometria construída a partir das medidas da seção 4 —
  e então esta entrada sai daqui.

### Ativos sob CC0 — crédito por cortesia

Os ativos a seguir estão em **CC0 1.0** (domínio público), que **dispensa**
atribuição. O grupo credita mesmo assim, por costume da área e para deixar a
procedência de cada peça rastreável. Registre-se a diferença, porque ela é real:
o bloco anterior cumpre uma **obrigação de licença**; este é uma **escolha do
grupo**, e retirá-lo não tornaria o uso irregular.

- **Bancada de apoio** — modelo de mesa do acervo Poly Haven, categoria *table*:
  <https://polyhaven.com/models?c=table> — CC0 1.0,
  <https://creativecommons.org/publicdomain/zero/1.0/>
- **Iluminação de ambiente (`.hdr`)** — Poly Haven: <https://polyhaven.com/hdris>
  — CC0 1.0
- **Material de metal escovado (trilho) e material de plástico fosco (módulos)** —
  ambientCG: <https://ambientcg.com> — CC0 1.0
- **Som de clique de encaixe** — Freesound, com o filtro de licença em CC0:
  <https://freesound.org> — CC0 1.0

O atlas de etiquetas de circuito é construído pelo grupo e não depende de
atribuição de terceiros.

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
