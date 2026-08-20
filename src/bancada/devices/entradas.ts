export interface LeituraDeEntrada {
  readonly mira: XRTargetRayMode;
  readonly lado: XRHandedness;
  readonly comPoseDePunho: boolean;
  readonly comMaoArticulada: boolean;
  readonly quantidadeDeArticulacoes: number | null;
  readonly perfis: readonly string[];
}

export function lerEntrada(fonte: XRInputSource): LeituraDeEntrada {
  const mao: XRHand | undefined = fonte.hand;
  return {
    mira: fonte.targetRayMode,
    lado: fonte.handedness,
    comPoseDePunho: fonte.gripSpace != null,
    comMaoArticulada: mao != null,
    quantidadeDeArticulacoes: mao != null ? mao.size : null,
    perfis: Array.from(fonte.profiles),
  };
}

export function lerEntradas(fontes: Iterable<XRInputSource>): readonly LeituraDeEntrada[] {
  return Array.from(fontes, lerEntrada);
}

export function algumaComPoseDePunho(entradas: readonly LeituraDeEntrada[]): boolean {
  return entradas.some((entrada) => entrada.comPoseDePunho);
}

export function descreverMira(mira: XRTargetRayMode): string {
  switch (mira) {
    case 'gaze':
      return 'olhar: a mira sai de quem observa e não há mão nenhuma no circuito';
    case 'tracked-pointer':
      return 'controle ou mão rastreada: a mira sai de um objeto com pose própria';
    case 'screen':
      return 'toque na tela: a mira é derivada do ponto tocado sobre a imagem';
    case 'transient-pointer':
      return 'mira transitória: existe só enquanto dura o gesto que a criou';
  }
}

export function descreverLado(lado: XRHandedness): string {
  switch (lado) {
    case 'left':
      return 'esquerda';
    case 'right':
      return 'direita';
    case 'none':
      return 'sem lado declarado';
  }
}
