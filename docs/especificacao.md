# Especificação do projeto — Quadro elétrico em trilho

## 1. Identificação do grupo e da cena

| Campo | Valor |
| --- | --- |
| Grupo | Projeto 6 |
| Integrantes | Eduardo Menezes; Gustavo Leite; Adrian Wilmer; Kauê França |
| Cena escolhida | Quadro elétrico em trilho |
| Repositório | `gaekware/View-3D-aula` |

**A cena em uma frase:** uma placa de fundo de 30 cm com um trilho DIN, sobre a
qual a pessoa encaixa dez módulos elétricos nas posições corretas e fecha o quadro.

**Por que esta cena.** Ela endurece o encaixe com tolerância medida: o módulo DIN
tem passo de 17,5 mm, então existe um número certo para acertar e um vão errado
ao lado dele, e a diferença entre "assentou" e "quase assentou" é de milímetros
verificáveis. O grupo topa esse custo porque é a parte do trabalho que não dá
para resolver com adjetivo — ou o número está calibrado, ou a montagem não
funciona no aparelho.

**A armadilha desta cena.** Os módulos são quase idênticos entre si, e o encaixe
tende a virar a mesma operação repetida dez vezes ao longo de uma reta. Duas
medidas contra isso, ambas especificadas adiante: os módulos ocupam larguras
diferentes (1 ou 2 passos), o que faz o vão disponível importar; e o barramento
pente da seção 6 é um encaixe de natureza distinta, que atravessa oito módulos de
uma vez e só aceita depois que todos os oito estiverem no lugar.

## 2. O que a pessoa faz ali

A pessoa chega diante de uma placa de fundo apoiada em uma bancada. Na placa há
um trilho metálico horizontal, vazio, com uma marca de origem na extremidade
esquerda. Ao lado, uma bandeja com dez módulos elétricos soltos: um disjuntor
geral largo, um dispositivo diferencial igualmente largo, oito disjuntores
estreitos — e, ao lado deles, o barramento pente, os bornes e o espelho.
Os dez módulos ocupam doze posições no trilho: o geral e o DR são largos e
valem duas posições cada.

Ela pega um módulo. O módulo tem um clipe de mola embaixo, e só entra no trilho
com o clipe voltado para baixo — pegar de cabeça para baixo é o erro mais comum,
e a peça recusa. Encostada no trilho na orientação certa, a peça assenta com um
clique curto e passa a deslizar ao longo dele, até parar no vão livre mais
próximo. A pessoa empurra os módulos uns contra os outros até não sobrar folga
entre eles.

A ordem não é totalmente livre. O disjuntor geral ocupa as duas primeiras
posições à esquerda, o diferencial vem logo depois, e os oito disjuntores
estreitos ocupam o resto — entre eles, tanto faz qual vai primeiro. Com os oito
disjuntores estreitos no trilho, um barramento pente assenta sobre os bornes
superiores dos oito de uma vez, distribuindo a fase que sai do diferencial;
tentar assentá-lo antes disso é recusado com uma explicação. Por último a pessoa
encaixa os bornes na ponta direita e fecha o espelho frontal.

Está cumprida quando o espelho fecha e as dez alavancas sobem em sequência.

**O que se faz com as mãos, que não é apertar botão.** Pega-se um objeto de
17,5 mm de largura, gira-se o pulso para descobrir de que lado está o clipe, e
desliza-se a peça ao longo de um trilho até encostar na anterior. A rotação do
pulso é parte da tarefa, não enfeite: metade das recusas vem de orientação.

**O que muda com o visor.** O clipe fica na face inferior do módulo, e no visor a
pessoa abaixa a cabeça até a altura do trilho para ver de baixo se ele engatou.
Na tela isso não existe — lá é preciso um comando de troca de vista, que é
justamente a coisa que o visor dispensa.

**O que a câmera precisa provar contra uma mesa de verdade.** O quadro é ancorado
na superfície detectada da mesa, e a pessoa dá a volta na mesa: o trilho continua
na mesma posição e orientação em relação à borda real, e o clipe só aparece
quando a câmera desce até a altura do tampo. Papel de parede giraria junto com a
câmera e nunca mostraria a face de baixo.

## 3. Inventário de objetos

| Objeto | Quantos | Origem | Move? | Observação |
| --- | --- | --- | --- | --- |
| Placa de fundo | 1 | construída por código | não | 300 × 250 × 15 mm, apoio de tudo |
| Trilho DIN 35 mm | 1 | construída por código | não | 280 mm úteis, marca de origem à esquerda |
| Disjuntor unipolar | 8 | modelo importado, com bornes superiores por código | sim, apanhado pela pessoa | mesma malha nos oito; muda a etiqueta |
| Disjuntor geral bipolar | 1 | modelo importado | sim | 2 passos de largura |
| Dispositivo diferencial (DR) | 1 | modelo importado | sim | 2 passos de largura |
| Borne de terminal | 6 | construída por código | sim | 6 mm cada, encaixe simplificado |
| Barramento pente | 1 | construída por código | sim | atravessa as 8 posições dos unipolares de uma vez |
| Espelho frontal | 1 | construída por código | sim | último encaixe da montagem |
| Etiqueta de circuito | 10 | construída por código | não, acompanha o módulo | uma por módulo, plano com textura de atlas |
| Bandeja de peças | 1 | construída por código | não | existe na tela e no visor; some na câmera |
| Bancada de apoio | 1 | modelo importado | não | some no regime de câmera, a mesa real a substitui |

**Total de instâncias: 32, em 12 posições de trilho. Malhas distintas: 11.**

Quatro tipos vêm importados e sete são construídos por código. A divisão é
proposital: o corpo dos módulos tem chanfros, gravações e alavanca, que não
compensa modelar por código; o trilho, a placa, o pente e os bornes são prismas e
extrusões, que não compensa importar.

Os bornes superiores que a seção 12 acrescenta por código — dois prismas de
5 × 4 mm em cada um dos dez módulos — entram no composto do próprio módulo, e não
como linha desta tabela. É por isso que o total continua em 32 instâncias e 11
malhas depois daquele acréscimo; eles aparecem na soma de triângulos da seção 12,
que é onde importam.

## 4. O espaço e as escalas

| Elemento | Medida real |
| --- | --- |
| Placa de fundo | 300 × 250 mm |
| Trilho DIN, largura | 35 mm |
| Trilho DIN, comprimento útil | 280 mm |
| Passo de módulo | 17,5 mm |
| Disjuntor unipolar | 17,5 × 85 × 68 mm |
| Disjuntor bipolar e DR | 35 × 85 × 68 mm |
| Borne de terminal | 6 × 50 × 45 mm |
| Bancada de apoio | 1200 × 600 mm, tampo a 900 mm do chão |
| Altura do trilho em relação ao tampo | 120 mm |

A cena fica apoiada sobre uma superfície horizontal: a bancada modelada, nos
regimes de tela e visor; a mesa real detectada, no regime de câmera. Não fica no
chão nem presa à parede em nenhum dos três.

**A cena tem uma escala só, 1:1, nos três regimes.** As doze posições ocupam
210 mm de trilho, e a placa inteira mede 300 mm: a cena já nasce do tamanho de
uma mesa, então a redução que outras cenas precisam fazer para caber na câmera
aqui não tem função. Reduzir levaria o passo de 17,5 mm para baixo do que o dedo
consegue mirar na tela do celular, e é justamente esse passo que a tarefa cobra.

Consequência a registrar: no visor a pessoa precisa de 0,6 m livres à frente e
alcance de braço até 0,8 m, e nada mais. A cena não exige espaço para caminhar.

**Medidas acrescentadas no Módulo 03.** Montar a cena como árvore obrigou a dar
tamanho a peças que a tabela acima não media. Os valores abaixo são propostos a
partir do que já estava fixado e estão em `src/cena/medidas.ts`, que é o único
lugar do código onde se escreve tamanho:

| Elemento | Medida | De onde saiu |
| --- | --- | --- |
| Trilho DIN, profundidade do perfil | 7,5 mm | perfil padrão 35 × 7,5 |
| Recuo da marca de origem | 10 mm da extremidade esquerda | as 12 posições (210 mm) e os 6 bornes (36 mm) cabem nos 280 mm úteis |
| Barramento pente | 140 × 10 × 5 mm | 8 posições × 17,5 mm |
| Espelho frontal | 280 × 230 × 3 mm | cobre o trilho e cabe na placa de 300 × 250 |
| Aba do clipe de mola | 10 mm abaixo do corpo | tem de aparecer na vista inferior |
| Bandeja de peças | 360 × 260 × 12 mm | os 10 módulos em fila, com 12 mm entre eles |

## 5. As ações do usuário

| Ação | O que a pessoa faz | O que o sistema faz | Se não puder |
| --- | --- | --- | --- |
| Apontar | mira um módulo, na bandeja ou no trilho | o módulo ganha contorno claro e a etiqueta dele fica legível | nada acontece, sem contorno |
| Apanhar | aciona sobre o módulo mirado | o módulo passa a acompanhar a mão, na orientação em que estava | módulo já montado e travado pelo pente: halo âmbar e aviso de que o pente prende |
| Girar na mão | gira o pulso ou arrasta com dois dedos | o módulo gira junto; o clipe fica destacado em outra cor | sem limite: girar é sempre permitido |
| Encostar no trilho | aproxima o módulo do trilho | uma silhueta translúcida mostra o vão em que ele cairia | além de 10 mm do plano do trilho: nenhuma silhueta aparece |
| Encaixar | solta o módulo dentro da tolerância | a peça assenta no passo mais próximo, com clique curto | recusa e volta para a mão, com o motivo (ver seção 8) |
| Deslizar | arrasta um módulo já encaixado ao longo do trilho | o módulo desliza em passos de 17,5 mm até esbarrar no vizinho | esbarrou: para e não atravessa |
| Retirar | aciona e puxa perpendicular ao trilho | o módulo solta e volta para a mão | pente assentado por cima: recusa e explica |
| Assentar o pente | aproxima o barramento dos bornes superiores dos unipolares | o pente assenta cobrindo as posições 5 a 12 e trava os oito módulos | faltam unipolares: recusa e diz quantos faltam |
| Fechar o espelho | aproxima o espelho da placa | o espelho fecha e as alavancas sobem em sequência | pente ausente: recusa e explica |
| Acionar a alavanca | aciona sobre a alavanca de um módulo montado | a alavanca desce ou sobe | módulo não montado: nada acontece |

Dez ações, nenhuma delas de menu.

## 6. A tarefa e sua validação

**Estado inicial.** Trilho vazio. Doze módulos e o conjunto de bornes na bandeja,
em posições fixas e sempre as mesmas. Pente e espelho na bandeja. Alavancas todas
para baixo.

**Estado final que conta como sucesso.** As sete condições abaixo, todas
verdadeiras ao mesmo tempo:

1. As doze posições de módulo estão ocupadas, contíguas, começando na marca de
   origem do trilho — nenhum vão entre módulos.
2. O disjuntor geral ocupa as posições 1 e 2.
3. O DR ocupa as posições 3 e 4.
4. Os oito disjuntores unipolares ocupam as posições 5 a 12, em qualquer ordem
   entre si.
5. Todos os módulos estão com o clipe voltado para o trilho.
6. O barramento pente está assentado cobrindo exatamente as posições 5 a 12 —
   os oito unipolares, a jusante do diferencial.
7. Os seis bornes estão à direita da posição 12, e o espelho está fechado.

**Ordem: mista, e a distinção é proposital.**

Rígida por posição: geral, depois DR, depois unipolares, da esquerda para a
direita. Isso não é ordem de tempo — a pessoa pode colocar o último unipolar
antes do geral, desde que o resultado respeite as faixas de posição.

Rígida por tempo, em dois pontos apenas: o pente só assenta com as oito posições
de unipolar ocupadas; o espelho só fecha com o pente assentado.

Livre: a ordem entre os oito unipolares.

O sistema declara sucesso quando as sete condições valem. Não há verificação
genérica de "está tudo certo": cada condição é uma comparação entre a posição
ocupada e a faixa esperada, e o relatório de fim de tarefa lista qual delas
falhou quando alguma falha.

## 7. Regras de encaixe e tolerâncias

Valores provisórios, para haver o que testar. O que decide o valor final é o
teste no aparelho, e o registro do que foi testado vale tanto quanto o número
escolhido.

| Encaixe | Folga de posição | Folga de ângulo | Observação |
| --- | --- | --- | --- |
| Módulo no trilho, ao longo do trilho | sem limite | 12° | não há recusa nesta direção; ver o raciocínio abaixo |
| Módulo no trilho, perpendicular ao trilho | 10 mm | 12° | é esta folga que recusa, e por isso ela aperta |
| Orientação do clipe | — | 35° do eixo vertical | acima disso é a recusa de orientação, e ela é intencional |
| Barramento pente sobre os bornes | 8 mm | 8° | apertada: assentar o pente torto é o erro que a cena quer ensinar |
| Borne de terminal | 6 mm | 10° | peça pequena, encaixe simples |
| Espelho frontal | 25 mm | 15° | grosseira: é o passo final e não tem valor didático |

**O raciocínio, e por que uma das folgas não é um número.** Ao longo do trilho
não existe recusa, e isso é decisão, não descuido. O trilho DIN aceita o módulo
em qualquer ponto do comprimento — é depois, deslizando, que ele encosta no
vizinho —, então um limite ali estaria inventando uma regra que a peça real não
tem.

Escrever um número nessa linha seria pior do que não escrever. O passo é
17,5 mm, meio passo é 8,75 mm, e qualquer folga acima disso faz a zona de uma
posição invadir a da vizinha: a peça cairia sempre dentro da tolerância de
alguma posição, e o número apareceria no documento fingindo recusar o que na
prática nunca recusa. A versão anterior desta seção dizia 15 mm, que é
exatamente esse caso.

O que recusa, então, são as outras duas colunas, e é por isso que elas apertaram.
A distância perpendicular ao trilho caiu de 20 para 10 mm: é ela que separa
"encostou no trilho" de "soltou no ar na frente da placa", e 20 mm num módulo de
68 mm de profundidade era folgado demais para fazer esse trabalho. A orientação
do clipe continua em 35°, e é a recusa mais frequente da cena.

Consequência para o teste do bloco 5: o que será medido não é mais a folga ao
longo do trilho, e sim a perpendicular. Três valores — 6, 10 e 16 mm — com cinco
pessoas, contando quantas tentativas cada uma precisa para montar quatro
módulos.

A folga do pente é a mais apertada da lista pelo motivo oposto. Ele atravessa dez
módulos de uma vez, e um pente assentado 8 mm fora do lugar num quadro real
apoia em um dente errado. Uma folga generosa aqui faria a peça saltar sozinha
para a posição certa, e a montagem perderia justamente a parte que ensina.

A folga de orientação é a única que existe para recusar, e não para aceitar: os
35° são o limite acima do qual a peça está claramente de cabeça para baixo, e a
recusa correspondente é a mensagem mais frequente da cena.

**O que será testado antes de fixar.** Os três valores de folga perpendicular
descritos acima, com registro em `docs/testes-tolerancia.md`.

## 8. Retorno ao usuário

| Situação | Forma do retorno |
| --- | --- |
| Objeto mirado | contorno claro de 2 mm em volta da silhueta; a etiqueta do módulo fica legível |
| Objeto apanhado | a peça acompanha a mão; o clipe muda de cor; uma sombra de contato aparece no trilho, abaixo dela |
| Destino válido à vista | silhueta translúcida do módulo no vão em que ele cairia, e o vão vizinho escurece |
| Encaixe aceito | movimento de assentamento de 3 mm; som de clique de 80 ms; a silhueta some |
| Encaixe recusado, peça errada para o vão | a peça volta para a mão; halo âmbar; etiqueta presa ao trilho: "dois passos, vão de um" |
| Encaixe recusado, orientação errada | a peça volta para a mão; o clipe pisca; etiqueta presa à peça: "o clipe fica embaixo" |
| Encaixe recusado, ordem errada | a peça volta para a mão; as posições vazias ganham contorno; etiqueta: "faltam N disjuntores" |
| Tarefa concluída | as dez alavancas sobem em sequência, uma a cada 120 ms; a luz da placa acende |

Nenhum destes retornos é texto flutuando na tela. As etiquetas de recusa são
objetos de 40 mm de largura presos ao trilho ou à peça, lidos de perto, com no
máximo cinco palavras — dentro do visor, um painel de texto a distância
indefinida é a pior opção disponível, e na câmera do celular ele cobre a mesa.

As três recusas têm mensagens diferentes de propósito. Um ambiente que responde
"não" às três é tecnicamente correto e didaticamente mudo: quem errou a
orientação e quem errou a ordem precisam saber coisas diferentes.

## 9. Os três regimes

| Aspecto | Na tela | No visor | Pela câmera |
| --- | --- | --- | --- |
| Como se olha | órbita com o mouse em volta da placa, de 0,4 a 1,2 m; há um comando de vista inferior | a cabeça, 1:1; para ver o clipe a pessoa abaixa até a altura do trilho | o celular apontado para a mesa real; para ver o clipe, desce até o tampo |
| Como se aponta e age | cursor; arrastar com o botão esquerdo; girar a peça com dois dedos no trackpad ou tecla | raio do controle até 1,2 m; apanha, gira o pulso e desliza com a mão | toque na tela: um dedo escolhe, arrasto desliza, dois dedos giram |
| Escala da cena | 1:1 | 1:1 | 1:1 |
| O que a cena faz de diferente | a bandeja de peças flutua ao lado da placa, sempre visível | a bandeja fica a 0,6 m à direita, dentro do alcance do braço | não há bandeja: as peças saem de um ponto fixo na borda detectada da mesa |
| O que não existe neste regime | não existe abaixar a cabeça: a vista inferior é um comando, e é a diferença que o visor apaga | não existe o comando de vista inferior, e não existe zoom | não existe alcançar por trás da placa (a mesa limita o giro), não existe oclusão pela mão, e sem ancoragem não há cena |

**Espaço de referência, rastreio e registro.** Acrescentado no Módulo 03 porque
a tabela acima descreve o que a pessoa faz, mas não declara o que o ambiente
pede ao aparelho:

| | Na tela | No visor | Pela câmera |
| --- | --- | --- | --- |
| O que faz com o mundo de quem observa | mostra a cena por uma janela, sem tocar no mundo | substitui o mundo por inteiro | mantém o mundo e deposita a cena sobre ele |
| Espaço de referência pretendido | nenhum espaço XR: câmera virtual em órbita, com o chão da cena em y = 0 | `local-floor`: a origem fica no chão real, então o tampo modelado a 0,9 m fica a 0,9 m do chão de verdade | `local`, com a cena posta no ponto de *hit-test* sobre a mesa |
| O que se rastreia | nada; o mouse move a câmera | cabeça e dois controles, com posição (seis graus) | o celular, com posição, e os planos da mesa |
| Contra o que a cena se registra | a própria janela | o chão do espaço físico | o tampo da mesa real, por âncora |
| Estado no Módulo 03 | roda | promessa, a provar no bloco 5 | promessa, a provar no bloco 6 |

O regime de tela é o caso base. Ele funciona em qualquer máquina do laboratório,
sem equipamento nenhum, e é o que garante que o trabalho avance nas semanas em
que o visor estiver com outro grupo. Toda regra das seções 5 a 8 é definida
primeiro nele.

## 10. Orçamento e desempenho

**Contagem.** 32 instâncias em 12 posições de trilho, 11 malhas distintas, 6
materiais com textura. As 32 instâncias foram reconferidas linha a linha contra a
tabela da seção 3 e fecham; os materiais eram declarados como 4 e não fechavam —
a lista está na seção 12 e tem seis entradas com textura própria.

**Metas de fluidez.** 60 quadros por segundo no regime de tela, na máquina do
laboratório com vídeo integrado; 72 no visor; nunca abaixo de 45 sustentados por
mais de meio segundo em nenhum dos três. Travamento dentro do visor produz
mal-estar físico, e não incômodo: esta é a única meta da seção que não é
negociável para baixo.

**Teto de geometria.**

| Item | Teto |
| --- | --- |
| Cena inteira | 150 mil triângulos |
| Disjuntor unipolar, cada | 3 mil triângulos |
| Bipolar e DR, cada | 5 mil triângulos |
| Placa, trilho, pente, bornes, espelho | 1 mil triângulos cada |
| Etiqueta, bandeja, bornes superiores | 200 triângulos cada |
| Bancada de apoio | 2.150 triângulos (modelo "Wooden Table 01", medido) |
| Texturas | 1024 × 1024 por mapa; até 6 conjuntos de textura, somando no máximo 12 mapas, mais o HDRI de ambiente |

**Por que o teto de textura mudou.** Ele dizia "no máximo 4 mapas distintos", e
não cabia — o número contava materiais e escrevia mapas, que não é a mesma coisa.
Um material PBR do ambientCG já chega com três mapas sozinho (cor, normal e
rugosidade), e a cena tem seis conjuntos: os dois do ambientCG, o atlas de
etiquetas do grupo, a textura embutida de cada um dos dois disjuntores importados
e a da bancada. Somam doze mapas, mais o HDRI de ambiente, que é textura mas não
compete com esses. O teto acima é a realidade medida, com a folga de sempre; o
que não muda é a resolução de 1024 × 1024, que continua sendo o limite por mapa.

**Repetição barata e repetição cara.** Os oito disjuntores unipolares são a mesma
malha com o mesmo material, diferindo apenas na etiqueta — são desenhados como
instâncias de um só objeto, e as dez etiquetas vêm de um único atlas de textura.
Essa é a repetição barata, e é o que permite oito peças custarem perto do preço
de uma. A repetição cara seria oito modelos distintos com oito materiais, e é
exatamente o que a coluna "Origem" da seção 3 evita.

**Ordem de degradação, se não couber.**

1. Sombras dinâmicas saem; fica só a sombra de contato sob a peça na mão (maior alívio de preenchimento e shading).
2. Resolução dos mapas de textura da bancada e fundo cai para 512 × 512.
3. As etiquetas viram um plano único com atlas, em vez de dez planos.
4. Os disjuntores importados são desligados e no lugar deles entram prismas
   construídos por código, com as medidas da seção 4 — o ganho maior nem é de
   triângulos (visto que 24,5k está bem longe do teto de 150k), mas sim a remoção das
   texturas embutidas dos modelos importados.
5. Por último, e só por último, o trilho vai de dez módulos para seis: geral, DR
   e quatro unipolares, em oito posições.

O item 5 é o último porque muda a tarefa, e não o desenho. Os quatro primeiros
mudam o que se vê; esse muda o que se faz.

**Teto do custo do quadro.** Declarado no Módulo 03, antes de haver conteúdo
pesado, em `src/cena/orcamento.ts`, e exibido dentro da cena pelo painel de custo:

| Regime | Teto entre quadros | De onde sai |
| --- | --- | --- |
| Tela | 16,7 ms | 60 quadros por segundo |
| Visor | 13,9 ms | 72 quadros por segundo |
| Câmera | 16,7 ms | provisório: esta seção não fixava meta própria para a câmera |
| Qualquer um | piso de 22,2 ms | nunca abaixo de 45 quadros por segundo |

O painel mostra duas medidas, e elas não dizem a mesma coisa. O **intervalo** é o
tempo entre um quadro e o seguinte: é o que a pessoa sente, mas fica preso à taxa
do monitor. O **trabalho** é o tempo de CPU gasto em atualizar a cena e mandar
desenhar: é a folga que de fato sobra dentro do teto. O trabalho não inclui o
tempo da placa de vídeo.

**Medido no Módulo 03**, com a cena em geometria crua (as 32 instâncias da seção 3):

| Item | Valor |
| --- | --- |
| Máquina | notebook Acer Nitro ANV15-51, Intel Core i5-13420H, 24 GB |
| Placa de vídeo usada pelo navegador | Intel UHD Graphics integrada (ANGLE, Direct3D 11) — a condição mais próxima da do laboratório |
| Navegador e janela | Chromium 153, janela de 1280 × 800, monitor de 144 Hz |
| Intervalo entre quadros | 6,9 ms (144 quadros por segundo, preso ao monitor); pior quadro na janela de 60: de 7,2 a 7,7 ms |
| Trabalho de CPU por quadro | de 0,9 a 1,4 ms |
| Triângulos | 826, contra o teto de 150.000 |
| Chamadas de desenho | 79 |
| Com a máquina lenta simulada (35 ms de atraso por quadro) | intervalo de 36,6 ms, pior de 41,9 ms, 27 quadros por segundo; o painel fica vermelho |

As 79 chamadas são o número a vigiar. Hoje cada malha tem material próprio, para
o realce de mira acender só a peça mirada. É a "repetição cara" descrita acima, e
a troca por instâncias ainda não foi feita. A medição na máquina do laboratório
ainda não foi feita.

## 11. Erros, limites e degradação

**O aparelho não suporta o regime pedido.** O ambiente abre no regime de tela e
mostra, na própria página, o que foi perguntado ao aparelho e o que ele
respondeu — inclusive a diferença entre o aparelho ter recusado e a pergunta ter
sido barrada antes de chegar nele. A sonda de capacidades entregue no bloco 1 já
faz essa consulta, e é ela que alimenta esta tela. Nunca se abre uma tela em
branco nem um botão morto sem explicação ao lado.

**A permissão de câmera é negada.** A cena cai para o regime de tela sem perder o
estado da montagem: os módulos já encaixados continuam encaixados. Um botão
oferece pedir a permissão de novo. Se a pessoa negar duas vezes, o botão some e
uma linha explica que a permissão precisa ser reativada nas configurações do
navegador, porque insistir a partir daí não funciona.

**O rastreamento se perde.** O quadro congela na última posição conhecida e
escurece 40%, com um aro na borda da tela. Ele não some e não passa a acompanhar
a câmera — acompanhar a câmera é o comportamento que faz o objeto parecer papel
de parede, e é o pior dos três. Se o rastreamento voltar em até 10 segundos, a
cena retoma na mesma âncora. Passados os 10 segundos, o ambiente oferece
reancorar: a pessoa aponta de novo para a mesa e o quadro é reposicionado, com a
montagem preservada.

**A pessoa sai do espaço útil ou tenta alcançar o que não alcança.** No visor, a
peça na mão fica presa a no máximo 0,7 m do ombro; soltar além disso devolve a
peça à bandeja em vez de deixá-la cair fora do alcance. Se a pessoa se afastar
mais de 1,5 m da placa, a bandeja de peças se reposiciona junto dela. Na câmera,
tentar alcançar atrás da placa não é possível e o toque simplesmente não
seleciona nada — a mesa real limita o giro, e a cena não finge o contrário.

## 12. Ativos, formatos e licenças

| Arquivo | Origem | Licença | Endereço |
| --- | --- | --- | --- |
| Disjuntor unipolar (`.glb`) | "Miniature Circuit Breaker", de GeniusPilot2016 | CC BY 4.0, exige atribuição | sketchfab.com/3d-models/miniature-circuit-breaker-495b1a72038846b99286f7b96a157c1d |
| Disjuntor bipolar e DR (`.glb`) | "Molded Case Circuit Breaker", de GeniusPilot2016 | CC BY 4.0, exige atribuição | sketchfab.com/3d-models/molded-case-circuit-breaker-0fad56b7b6e747f38338b5988e3863c0 |
| Bancada de apoio (`.glb`) | "Wooden Table 01", de Poly Haven | CC0 | polyhaven.com/a/wooden_table_01 |
| Material de metal escovado (trilho) | ambientCG | CC0 | ambientcg.com |
| Material de plástico fosco (módulos) | ambientCG | CC0 | ambientcg.com |
| Iluminação de ambiente (`.hdr`) | Poly Haven | CC0 | polyhaven.com/hdris |
| Som de clique de encaixe | Freesound, com filtro CC0 | CC0 | freesound.org |
| Etiquetas de circuito (atlas) | construído pelo grupo | próprio | — |

**Regra de aceitação de ativo:** só entra no repositório arquivo cuja licença
permita redistribuição. Em consequência, o GrabCAD está fora, apesar de ser a
fonte mais farta de modelos elétricos, e a regra foi conferida na fonte: pelos
*GrabCAD® Website Terms of Use*, um arquivo CAD publicado por um membro é uma
*User Submission*, e a única licença concedida a quem baixa é a *Cross License*
da seção 6.2 — `non-sublicensable, non-assignable, and non-transferable`, válida
para `use, reproduce, copy, modify, adapt, arrange, translate, and create
derivative works (...) for such user's own benefit and non-commercial, internal
use`. Direito de distribuir ou exibir publicamente não é concedido, e a seção 4
proíbe expressamente `otherwise distribute to any third party, or publicly
perform, display or communicate` o material `(for example, by uploading another
user's User Submission to another website or application)` — que é exatamente o
que seria publicar o arquivo neste repositório.

Ativo cuja licença exija atribuição entra com a atribuição escrita nesta tabela e
no [`README.md`](../README.md) da raiz, que existe desde esta rodada e traz, para
cada ativo CC-BY, os quatro elementos que a licença cobra — título, autor,
endereço de origem e a licença nomeada com link — mais a indicação das alterações
feitas. Título, autor e versão da licença dos dois modelos do Sketchfab foram
conferidos na página de origem: ambos são de GeniusPilot2016 e ambos estão sob
CC BY 4.0. A bancada é CC0 e não exige atribuição; o crédito que ela recebe no
`README.md` é cortesia do grupo, não obrigação de licença.

**Contagem dos modelos escolhidos, contra o teto da seção 10.** O unipolar tem
2.000 triângulos e o corpo largo tem 2.700 — números conferidos na página de
origem, ambos abaixo dos tetos de 3.000 e 5.000. A soma da cena inteira, refeita
instância por instância a partir da tabela da seção 3 e já com os bornes
superiores que esta seção acrescenta:

| Peça | Instâncias | Triângulos cada | Subtotal |
| --- | --- | --- | --- |
| Disjuntor unipolar (importado, medido) | 8 | 2.000 | 16.000 |
| Disjuntor geral bipolar (importado, medido) | 1 | 2.700 | 2.700 |
| Dispositivo diferencial (importado, medido) | 1 | 2.700 | 2.700 |
| Bancada de apoio (importado, medido) | 1 | 2.150 | 2.150 |
| Placa de fundo (prisma) | 1 | 12 | 12 |
| Trilho DIN (perfil extrudado) | 1 | 120 | 120 |
| Borne de terminal (prisma simplificado) | 6 | 40 | 240 |
| Barramento pente (espinha e oito dentes) | 1 | 150 | 150 |
| Espelho frontal (moldura com vão) | 1 | 60 | 60 |
| Etiqueta de circuito (plano) | 10 | 2 | 20 |
| Bandeja de peças | 1 | 50 | 50 |
| Bornes superiores (2 prismas × 10 módulos) | 20 | 12 | 240 |
| **Total** | **32 instâncias** | | **24.442** |

São **cerca de 24,5 mil triângulos**, e não os "perto de 30 mil" que esta seção
declarava antes de a soma ser feita peça a peça. Os importados respondem por
23.550 e tudo o que é construído por código cabe em menos de 900 — a geometria
própria desta cena é barata a ponto de não disputar o orçamento, e quem o gasta
são os três arquivos que vêm de fora — o bipolar e o DR saem do mesmo `.glb`.

Duas ressalvas honestas sobre a tabela. A bancada entra com 2.150 triângulos medidos
diretamente do modelo "Wooden Table 01" do Poly Haven, fechando o orçamento real da cena.
As peças por código continuam em 892 triângulos por estimativa de projeto lida da seção 4,
pois ainda serão construídas. Levando tudo ao pior caso, com cada peça encostada no seu
teto da seção 10, a cena chegaria a 52.350 triângulos: ainda pouco mais de um terço do
teto de 150 mil. A folga é grande de propósito, e é ela que permite sobreviver a
uma troca de modelo no meio do caminho.

**A ressalva que o modelo escolhido traz, e o que ela obriga.** O autor declara,
na página dos **dois** modelos, que os terminais de conexão e as faces laterais
não estão modelados. Isso não é detalhe cosmético nesta cena: o barramento pente
assenta justamente sobre os bornes superiores, e sem eles não há sobre o que
assentar.
Decisão tomada: os bornes superiores entram como geometria construída por código
— são dois prismas de 5 × 4 mm por módulo — acrescentados ao modelo importado.
O custo é desprezível e o encaixe do pente ganha uma superfície de verdade.

**Plano B, se as duas peças largas não servirem.** O corpo do "Molded Case" é de
um disjuntor de caixa moldada, e não de um DR de dois módulos: ele serve pela
proporção, não pela fidelidade. Se na montagem ele destoar, os dois módulos
largos passam a ser construídos por código a partir das medidas da seção 4, e a
coluna "Origem" da seção 3 muda de 4 para 2 tipos importados.

**Sobre usar o objeto de demonstração da ferramenta.** O cubo, o macaco e o
avião que acompanham as bibliotecas podem aparecer em teste, e não contam como
composição de cena. Nenhum deles entra na entrega.

## 13. Plano de construção por blocos

Cada linha diz o que estará **funcionando** ao fim do bloco.

| Bloco | O que roda ao fim dele |
| --- | --- |
| 1 — entregue | A sonda de capacidades e o relatório que se lê no próprio aparelho: o ambiente já sabe dizer em que regimes aquele aparelho entra e o que ele concedeu. |
| Módulo 03 — entregue | As 32 instâncias da seção 3 em geometria crua e escala em metros, montadas como árvore; a troca de pai que preserva a posição no mundo, conferida em números (`npm run conferir`); o laço por tempo transcorrido e o painel de custo do quadro dentro da cena. Não é o bloco 2 como escrito: ver "Decisões que mudaram" na seção 14. |
| 2 | Placa, trilho e um disjuntor na tela, com órbita do mouse. Nada de interação; o que se testa é o orçamento e a escala em metros. |
| 3 | Apanhar, girar e encaixar um módulo, com o passo de 17,5 mm e as três recusas da seção 8 já distintas. |
| 4 | Os dez módulos nas doze posições, as sete condições de sucesso da seção 6, e o retorno completo. A tarefa fecha na tela, do início ao fim. |
| 5 | A mesma tarefa dentro do visor, com raio de controle e a vista inferior por movimento de cabeça. |
| 6 | A mesma tarefa pela câmera, ancorada na mesa real, com a perda de rastreamento tratada como na seção 11. |
| 7 | Orçamento medido nos três regimes, ordem de degradação implementada e tolerâncias fixadas com o registro dos testes. |

A regra que organiza a tabela: sempre existe algo que roda. Ao fim de qualquer
bloco, o ambiente abre e responde — pobre, mas de pé. Nada do que importa está
concentrado no bloco 7; o que está lá é medição e ajuste do que já funciona.

## 14. Riscos, decisões em aberto e declarações

### Riscos

| Risco | O que será feito | Quando |
| --- | --- | --- |
| A folga perpendicular de 10 mm pode ser insuportável com raio de controle no visor | testar 6, 10 e 16 mm com cinco pessoas e registrar tentativas por montagem | bloco 5 |
| O corpo largo escolhido é um disjuntor de caixa moldada, e não um DR: pode destoar ao lado dos unipolares | montar os dois lado a lado no bloco 3 e olhar; se destoar, plano B da seção 12 | bloco 3 |
| Um visor para vários grupos: pode não haver aparelho na semana necessária | o regime de tela é o caminho crítico e não depende de visor; o bloco 5 pode trocar de lugar com o 6 | contínuo |
| A mesa do laboratório é clara e lisa, e o rastreamento se perde nela | testar com uma folha de jornal sobre o tampo e medir em quantos segundos perde | bloco 6 |
| O passo de 17,5 mm pode ser fino demais para o toque no celular | medir a área de toque necessária; se não couber, aumentar só a zona de toque, nunca a escala da cena | bloco 6 |
| O orçamento de 150 mil triângulos pode não se sustentar com vídeo integrado | medir no bloco 2, com um módulo, e extrapolar antes de importar os dez | bloco 2 |

### Decisões em aberto

| Decisão | Como será tomada | Quando |
| --- | --- | --- |
| Valor final da folga perpendicular ao trilho | medindo, com o teste de três valores descrito na seção 7 | bloco 5 |
| Se o giro da peça na tela usa tecla ou dois dedos | testando com quem nunca viu a cena | bloco 3 |
| Se a etiqueta de recusa fica presa ao trilho ou à peça | testando as duas dentro do visor: a presa ao trilho pode ficar fora do campo de visão | bloco 5 |
| Se os bornes entram nesta versão ou saem do escopo | depende da medição de orçamento do bloco 2 | bloco 4 |
| Meta de quadros própria do regime de câmera | medindo no celular, no bloco 6; até lá o teto é o da tela | bloco 6 |

### Decisões que mudaram desde o Módulo 01

| Decisão | Antes | Agora | Motivo | Seção |
| --- | --- | --- | --- | --- |
| Folga ao longo do trilho | 15 mm | sem limite | acima de meio passo (8,75 mm) a zona de uma posição invade a da vizinha, e o número fingia recusar o que nunca recusava | 7 |
| Folga perpendicular ao trilho | 20 mm | 10 mm | passou a ser ela quem recusa; 20 mm num módulo de 68 mm de profundidade era folgado demais | 7 |
| Materiais contados | 4 | 6 com textura | a lista da seção 12 tem seis entradas; 4 não fechava | 10 |
| Teto de textura | 4 mapas | 12 mapas em 6 conjuntos, 1024 × 1024 por mapa | o número contava materiais e escrevia mapas; um material PBR já traz três mapas | 10 |
| Soma de triângulos | "perto de 30 mil" | 24.442 | a soma foi refeita peça por peça | 12 |
| Bancada de apoio | teto de 4.000 triângulos, modelo a escolher | "Wooden Table 01" do Poly Haven, 2.150 medidos | modelo escolhido e contado | 10, 12 |
| Ordem de degradação | a bancada saía no item 4 | a bancada não sai; entrou a redução das texturas da bancada e do fundo para 512 × 512 como item 2 | *a registrar por quem decidiu (commit 3af17de)* | 10 |
| Geometria dos módulos neste módulo | modelos importados a partir do bloco 2 | geometria crua por código em todos os objetos | o enunciado do Módulo 03 pede formas primitivas, sem importar nada, para que a estrutura não fique escondida atrás de peças bonitas | 3, 13 |
| Medição de orçamento com o modelo importado | no bloco 2, com um módulo | adiada para o módulo de ativos externos | não há modelo importado na cena ainda; o risco da tabela acima continua aberto | 13, 14 |
| Medidas de pente, espelho, clipe, bandeja e perfil do trilho | ausentes | fixadas | a árvore precisa de tamanho para todo objeto | 4 |
| Declaração dos três regimes | só o comportamento de cada regime | também o espaço de referência, o que se rastreia e contra o que se registra | o passo 3 do Módulo 01 pede os três itens por regime, e a seção 9 não os tinha | 9 |
| Teto do custo do quadro | só em quadros por segundo | também em milissegundos por regime, exibido na cena | o teto tem de existir no código antes do conteúdo pesado | 10 |

### Tentado e abandonado

| O que foi tentado | Por que saiu |
| --- | --- |
| Avançar a cena com `THREE.Clock` (código inicial) | está obsoleto desde a r183 e mede com um relógio próprio, que não é o do quadro; hoje o avanço sai do `timestamp` do `setAnimationLoop`, que no visor é o do quadro XR |
| Apanhar e soltar com `controller.attach` / `scene.attach` direto | a conta ficava escondida e a posição antes e depois não era conferida; hoje as duas passam por `trocarDePai`, que registra os números e recusa ciclo e escala nula |
| Cena de exemplo com cinco cubos com coordenadas absolutas | não tinha tarefa nem os objetos do inventário; foi substituída pela árvore da seção 3 |

### Declaração de uso de ferramentas de inteligência artificial

Este documento foi redigido com apoio do Claude (Anthropic), usado para
estruturar as quatorze seções, propor os valores iniciais de tolerância e de
orçamento, e revisar a coerência entre o inventário, as escalas e o orçamento.

O que o grupo verificou depois, e assume: as medidas da seção 4 foram conferidas
contra a norma do trilho DIN (passo de 17,5 mm, trilho de 35 mm); os valores de
tolerância da seção 7 são propostas provisórias e estão marcados como tais, com
teste previsto; as fontes de ativo da seção 12 foram conferidas quanto à licença,
e os modelos da seção 12 foram abertos um a um para conferir licença e contagem
de triângulos, em vez de preenchidos com um endereço plausível — foi assim que
apareceu a ressalva dos bornes não modelados, que virou decisão de projeto.

A escolha da cena, as regras de ordem da seção 6 e a ordem de degradação da
seção 10 são decisões do grupo, e são as que o grupo precisa saber defender.
