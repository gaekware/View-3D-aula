# Teste de tolerância — folga perpendicular ao trilho

Este é o registro que a seção 7 da [especificação](especificacao.md) promete. Ele
decide o valor final da folga perpendicular de encaixe de módulo, hoje provisória
em 10 mm.

**Estado: protocolo pronto, teste não realizado.** As tabelas abaixo estão vazias
de propósito. Linha só entra depois que alguém montou de verdade.

## O que se mede

Quantas tentativas uma pessoa precisa para encaixar **quatro módulos** no trilho,
com cada um dos três valores de folga: **6, 10 e 16 mm**. Cinco pessoas, três
valores, quinze rodadas.

Tentativa é toda soltura a até 60 mm do trilho — encaixe aceito, recusa, ou
peça largada fora da folga. Soltar longe (a peça volta para a bandeja) não conta.

## Como o ambiente ajuda

| Tecla | O que faz |
| --- | --- |
| `T` | alterna a folga entre 6, 10 e 16 mm; o valor aparece no relatório da tarefa, à direita da placa |
| `D` | devolve tudo à bandeja e zera tentativas e tempo |
| `X` | copia todos os registros em CSV (`folga_mm;tentativas;segundos;quando`) |

Ao quarto módulo encaixado pela pessoa, o ambiente grava sozinho folga,
tentativas e tempo, e mostra o último registro no relatório. O atalho `E` não
conta. Os registros ficam no navegador da máquina em que o teste rodou: copie
com `X` antes de trocar de máquina.

## Protocolo

1. Regime em que o teste vale: **visor** (o risco da seção 14 é o raio do
   controle). Se não houver visor na semana, rodar na tela e marcar o regime na
   tabela — o resultado da tela não fixa a folga do visor.
2. Para cada pessoa, sortear a ordem dos três valores (para o aprendizado não
   favorecer sempre o último).
3. Antes de cada rodada: `D`, depois `T` até o valor sorteado.
4. Instrução única, igual para todos: "encaixe quatro disjuntores estreitos no
   trilho". Não explicar o clipe; a recusa de orientação faz parte do que se mede.
5. Ao fim das quinze rodadas, `X` e colar o CSV no fim deste arquivo.

## Resultados

| Pessoa | Regime | Ordem dos valores | 6 mm: tentativas / s | 10 mm: tentativas / s | 16 mm: tentativas / s |
| --- | --- | --- | --- | --- | --- |
| | | | | | |

## Decisão

*A preencher depois do teste:* valor escolhido, e o motivo em uma frase. A
seção 7 da especificação é atualizada com o número, e a linha "Valor final da
folga perpendicular ao trilho" sai das decisões em aberto da seção 14.
