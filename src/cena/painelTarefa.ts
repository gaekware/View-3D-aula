import * as THREE from 'three';
import type { Resumo } from './tarefa';

/**
 * O relatório de fim de tarefa (seção 6), desenhado dentro da cena: as sete
 * condições, cada uma com o que falhou. É objeto da cena, e não painel HTML,
 * pelo mesmo motivo do painel de custo — aparece igual no visor.
 */
export class PainelTarefa {
  readonly objeto: THREE.Mesh;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly textura: THREE.CanvasTexture;
  private versao = -1;
  private segundo = -1;
  private extra = '';

  constructor(largura = 0.3, altura = 0.26) {
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 555;
    this.ctx = canvas.getContext('2d')!;
    this.textura = new THREE.CanvasTexture(canvas);
    this.textura.colorSpace = THREE.SRGBColorSpace;
    this.objeto = new THREE.Mesh(
      new THREE.PlaneGeometry(largura, altura),
      new THREE.MeshBasicMaterial({ map: this.textura, toneMapped: false }),
    );
    this.objeto.name = 'relatório da tarefa';
    this.objeto.raycast = () => {};
  }

  /** Repinta só quando a tarefa muda, ou uma vez por segundo para o tempo. */
  atualizar(versao: number, resumo: () => Resumo, extra: string): void {
    const r = resumo();
    const segundo = Math.floor(r.segundos);
    if (versao === this.versao && segundo === this.segundo && extra === this.extra) return;
    this.versao = versao;
    this.extra = extra;
    this.segundo = segundo;
    this.pintar(r, extra);
  }

  private pintar(r: Resumo, extra: string): void {
    const c = this.ctx;
    const { width: w, height: h } = c.canvas;
    c.fillStyle = '#0e0f13';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = r.concluida ? '#22c55e' : '#4f7cff';
    c.lineWidth = 8;
    c.strokeRect(4, 4, w - 8, h - 8);

    let y = 46;
    const linha = (texto: string, cor = '#f2f4f8', tamanho = 26, x = 24): void => {
      c.fillStyle = cor;
      c.font = `${tamanho}px ui-monospace, Consolas, monospace`;
      c.fillText(texto, x, y);
      y += tamanho + 10;
    };

    linha(r.concluida ? 'TAREFA CUMPRIDA' : 'TAREFA · sete condições', r.concluida ? '#22c55e' : '#a8b0c2', 28);
    for (const cond of r.condicoes) {
      c.fillStyle = cond.ok ? '#22c55e' : '#ef4444';
      c.font = 'bold 26px ui-monospace, Consolas, monospace';
      c.fillText(cond.ok ? '✓' : '✗', 24, y);
      linha(`${cond.numero}. ${cond.texto}`, '#f2f4f8', 22, 56);
      y -= 6;
      linha(cond.detalhe, cond.ok ? '#6b7280' : '#fca5a5', 18, 56);
    }
    y += 4;
    const min = Math.floor(r.segundos / 60);
    const seg = Math.floor(r.segundos % 60).toString().padStart(2, '0');
    linha(`tempo ${min}:${seg} · tentativas ${r.tentativas} · folga ⟂ ${r.folgaMm} mm`, '#8fb0ff', 20);
    if (r.ultimoRegistro) {
      const t = r.ultimoRegistro;
      linha(`teste: ${t.folgaMm} mm → ${t.tentativas} tentativas em ${t.segundos.toFixed(0)} s`, '#a8b0c2', 18);
    }
    if (extra) linha(extra, '#f59e0b', 18);
    this.textura.needsUpdate = true;
  }
}
