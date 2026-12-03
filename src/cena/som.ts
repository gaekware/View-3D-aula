/**
 * Som de encaixe sintetizado: um clique de 80 ms (seção 8). Sai de ruído
 * filtrado com envelope curto, sem arquivo — por isso a linha do Freesound da
 * seção 12 não é mais necessária.
 *
 * O navegador só libera áudio depois de um gesto da pessoa; `destravar` é
 * chamado no primeiro toque, clique ou gatilho.
 */
export class Som {
  private ctx: AudioContext | null = null;
  ligado = true;

  destravar(): void {
    if (!this.ctx) {
      try {
        this.ctx = new AudioContext();
      } catch {
        this.ligado = false;
        return;
      }
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  /** Clique curto do encaixe aceito: 80 ms. */
  clique(): void {
    const ctx = this.ctx;
    if (!ctx || !this.ligado) return;
    const agora = ctx.currentTime;
    const duracao = 0.08;

    const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * duracao), ctx.sampleRate);
    const dados = buffer.getChannelData(0);
    for (let i = 0; i < dados.length; i++) dados[i] = Math.random() * 2 - 1;
    const ruido = ctx.createBufferSource();
    ruido.buffer = buffer;

    const filtro = ctx.createBiquadFilter();
    filtro.type = 'bandpass';
    filtro.frequency.value = 2600;
    filtro.Q.value = 1.4;

    const ganho = ctx.createGain();
    ganho.gain.setValueAtTime(0.9, agora);
    ganho.gain.exponentialRampToValueAtTime(0.001, agora + duracao);

    ruido.connect(filtro).connect(ganho).connect(ctx.destination);
    ruido.start(agora);
    ruido.stop(agora + duracao);
  }

  /** Tom grave e baixo para a recusa: confirma que algo aconteceu, sem alarme. */
  recusa(): void {
    const ctx = this.ctx;
    if (!ctx || !this.ligado) return;
    const agora = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, agora);
    osc.frequency.exponentialRampToValueAtTime(150, agora + 0.12);
    const ganho = ctx.createGain();
    ganho.gain.setValueAtTime(0.18, agora);
    ganho.gain.exponentialRampToValueAtTime(0.001, agora + 0.14);
    osc.connect(ganho).connect(ctx.destination);
    osc.start(agora);
    osc.stop(agora + 0.15);
  }
}
