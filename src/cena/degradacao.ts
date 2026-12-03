import * as THREE from 'three';
import type { Montagem } from './montagem';
import { PISO_QUADRO_MS } from './orcamento';
import type { Tarefa } from './tarefa';
import { chapaPintada, reduzir } from './texturas';

/**
 * A ordem de degradação da seção 10, implementada. Cada nível inclui os
 * anteriores:
 *
 *   1. sombras dinâmicas saem (fica a sombra de contato sob a peça na mão)
 *   2. texturas da bancada e da placa de fundo caem para 512 × 512
 *   3. as dez etiquetas viram um plano único com o atlas
 *   4. os módulos detalhados viram prismas simples, com as medidas da seção 4
 *   5. o trilho vai de dez módulos para seis — muda a tarefa, e por isso
 *      nunca é automático: só por comando, e reinicia a montagem
 *
 * O automático sobe um degrau quando o quadro passa do piso de 45 quadros
 * por segundo por mais de meio segundo seguido, ou quando a média de dois
 * segundos fica 25% acima do teto do regime. Nunca desce sozinho: oscilar
 * entre níveis é pior do que ficar num nível estável.
 */
export class Degradacao {
  nivel = 0;
  automatico = true;
  /** Por que o último degrau automático foi tomado. */
  motivo = '';

  private acimaDoPiso = 0;
  private janela: number[] = [];
  private esperaAte = 0;
  private readonly reduzidas = new Map<THREE.Texture, THREE.Texture>();
  private readonly materiaisReduziveis: { material: THREE.MeshStandardMaterial; chave: TexturaChave; original: THREE.Texture }[] = [];
  private chapa512: THREE.Texture | null = null;

  constructor(
    private readonly renderer: THREE.WebGLRenderer,
    private readonly cena: THREE.Scene,
    private readonly m: Montagem,
    private readonly tarefa: Tarefa,
    private readonly luz: THREE.DirectionalLight,
  ) {}

  /** Materiais da bancada importada: entram no item 2. */
  registrarBancada(raiz: THREE.Object3D): void {
    raiz.traverse((o) => {
      const material = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
      if (!material?.isMeshStandardMaterial) return;
      for (const chave of CHAVES) {
        const original = material[chave];
        if (original) this.materiaisReduziveis.push({ material, chave, original });
      }
    });
    this.aplicar(this.nivel);
  }

  aplicar(nivel: number): void {
    const anterior = this.nivel;
    this.nivel = Math.max(0, Math.min(5, nivel));
    const n = this.nivel;
    const mat = this.m.biblioteca.materiais;

    // 1. Sombras dinâmicas
    const sombras = n < 1;
    if (this.renderer.shadowMap.enabled !== sombras) {
      this.renderer.shadowMap.enabled = sombras;
      this.luz.castShadow = sombras;
      this.cena.traverse((o) => {
        const material = (o as THREE.Mesh).material;
        if (material) for (const m of Array.isArray(material) ? material : [material]) m.needsUpdate = true;
      });
    }

    // 2. Texturas da bancada e da placa em 512 × 512
    const reduzir512 = n >= 2;
    this.chapa512 ??= chapaPintada(512);
    mat.placa.map = reduzir512 ? this.chapa512 : this.m.biblioteca.texturas.chapa;
    mat.placa.needsUpdate = true;
    for (const { material, chave, original } of this.materiaisReduziveis) {
      let menor = this.reduzidas.get(original);
      if (!menor && reduzir512) {
        menor = reduzir(original, 512);
        this.reduzidas.set(original, menor);
      }
      material[chave] = reduzir512 && menor ? menor : original;
      material.needsUpdate = true;
    }

    // 3. Etiquetas num plano único
    const legendaUnica = n >= 3;
    for (const p of this.m.modulos) if (p.etiqueta) p.etiqueta.visible = !legendaUnica;
    this.m.legenda.visible = legendaUnica;

    // 4. Módulos detalhados viram prismas
    const prismas = n >= 4;
    for (const p of this.m.pecas) {
      const g = p.corpo?.userData.geometrias as { detalhe: THREE.BufferGeometry; simples: THREE.BufferGeometry } | undefined;
      if (g && p.corpo) p.corpo.geometry = prismas ? g.simples : g.detalhe;
      for (const d of p.detalhes) d.visible = !prismas;
    }

    // 5. Seis módulos em oito posições: muda a tarefa
    const seis = n >= 5;
    if (seis !== (anterior >= 5) || seis !== (this.tarefa.config.unipolares === 4)) {
      this.tarefa.aplicarConfig({ unipolares: seis ? 4 : 8 });
    }
  }

  /** Comando manual: percorre 0 → 5 → 0 e desliga o automático até voltar a 0. */
  proximo(): void {
    const n = (this.nivel + 1) % 6;
    this.automatico = n === 0;
    this.motivo = n === 0 ? '' : 'manual';
    this.aplicar(n);
  }

  /** Chamado uma vez por quadro com o intervalo real e o teto do regime. */
  observar(intervaloMs: number, tetoMs: number, agora: number): void {
    // Aba em segundo plano ou troca de sessão produzem um intervalo enorme
    // que não é custo de quadro.
    if (!this.automatico || intervaloMs <= 0 || intervaloMs > 250) return;
    this.janela.push(intervaloMs);
    if (this.janela.length > 120) this.janela.shift();
    this.acimaDoPiso = intervaloMs > PISO_QUADRO_MS ? this.acimaDoPiso + intervaloMs : 0;
    if (agora < this.esperaAte || this.nivel >= 4) return;

    const media = this.janela.reduce((s, v) => s + v, 0) / this.janela.length;
    let motivo = '';
    if (this.acimaDoPiso > 500) motivo = `abaixo de 45 q/s por ${Math.round(this.acimaDoPiso)} ms`;
    else if (this.janela.length >= 60 && media > tetoMs * 1.25) motivo = `média ${media.toFixed(1)} ms contra teto ${tetoMs.toFixed(1)}`;
    if (!motivo) return;

    this.motivo = motivo;
    this.aplicar(this.nivel + 1);
    console.warn(`[degradação] nível ${this.nivel}: ${motivo}`);
    this.acimaDoPiso = 0;
    this.janela = [];
    this.esperaAte = agora + 3000;
  }
}

type TexturaChave = 'map' | 'normalMap' | 'roughnessMap' | 'metalnessMap' | 'aoMap';
const CHAVES: TexturaChave[] = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap'];
