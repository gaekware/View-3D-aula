import * as THREE from 'three';
import { Avisos } from './avisos';
import { MEDIDAS as M, Z_NO_TRILHO } from './medidas';
import { lugarNoTrilho, xDaPosicao, xDoBorne, type Montagem, type Peca } from './montagem';
import {
  anguloTotal,
  CONFIG_PADRAO,
  condicoes,
  escolherVao,
  estadoVazio,
  faltamParaOPente,
  limitesDeDeslize,
  liberar,
  ocupar,
  orientacaoDoModulo,
  posicoesDoPente,
  tarefaCumprida,
  TOLERANCIAS,
  totalPosicoes,
  type Condicao,
  type ConfigTarefa,
  type EstadoQuadro,
  type TipoModulo,
} from './regras';
import { trocarDePai } from './reparentar';
import { Som } from './som';
import { manchaRadial } from './texturas';

/**
 * A tarefa da seção 6 em andamento: o que está onde, o que a peça na mão
 * faria se fosse solta agora, e o retorno da seção 8 para cada caso.
 *
 * Quem move a peça é o regime — o mouse na tela, o toque na câmera, a mão no
 * visor. Esta classe só lê a pose da peça em relação ao trilho e decide.
 */

type Estado = 'bandeja' | 'mao' | 'deslizando' | 'trilho' | 'solta' | 'voltando';

/** O que aconteceria se a peça fosse solta agora. */
export type Previsao =
  | { tipo: 'nenhuma' }
  | { tipo: 'longe' }
  | { tipo: 'ok'; inicio: number }
  | { tipo: 'orientacao'; motivo: 'clipe' | 'frente' }
  | { tipo: 'vao' }
  | { tipo: 'cheio' }
  | { tipo: 'lado' }
  | { tipo: 'ordem'; faltam: number }
  | { tipo: 'semPente' };

export type Apanhe = { ok: true; modo: 'livre' | 'deslizando' } | { ok: false };
export type Soltura = 'encaixado' | 'recusado' | 'solta' | 'bandeja';

interface Animacao {
  deP: THREE.Vector3;
  deQ: THREE.Quaternion;
  paraP: THREE.Vector3;
  paraQ: THREE.Quaternion;
  t: number;
  duracao: number;
  aoFim?: () => void;
}

interface Situacao {
  estado: Estado;
  /** Primeira posição ocupada no trilho (módulo e borne). */
  inicio: number;
  /** Faixa alcançável deslizando, com a peça fora da ocupação. */
  faixa: [number, number];
  animacao: Animacao | null;
  piscar: number;
  travadaAte: number;
  alavancaAlta: boolean;
}

export interface RegistroDeTeste {
  folgaMm: number;
  tentativas: number;
  segundos: number;
  quando: string;
}

export interface Resumo {
  condicoes: Condicao[];
  concluida: boolean;
  tentativas: number;
  segundos: number;
  folgaMm: number;
  ultimoAviso: string;
  ultimoRegistro: RegistroDeTeste | null;
  unipolares: number;
}

const CHAVE_TESTES = 'quadro-eletrico:testes-tolerancia';

export class Tarefa {
  readonly avisos: Avisos;
  readonly som = new Som();
  config: ConfigTarefa = { ...CONFIG_PADRAO };
  estado: EstadoQuadro;
  /** Folga perpendicular de módulo em teste (seção 7): 6, 10 ou 16 mm. */
  folgaPerpMm: number = TOLERANCIAS.moduloPerpMm;
  /** Muda a cada alteração que o relatório precisa repintar. */
  versao = 0;

  private readonly m: Montagem;
  private readonly porId = new Map<string, Peca>();
  private readonly situacoes = new Map<string, Situacao>();
  private readonly fantasmas = new Map<string, THREE.Object3D>();
  private readonly mirados = new Map<string, Peca>();
  private readonly sombra: THREE.Mesh;
  private relogio = 0;
  private iniciada = false;
  private concluida = false;
  private tentativas = 0;
  private tentativasDeModulo = 0;
  private modulosPelaPessoa = 0;
  private marcasVaziasAte = 0;
  private sequenciaAlavancas: { peca: Peca; quando: number }[] = [];
  private registros: RegistroDeTeste[] = [];

  constructor(montagem: Montagem) {
    this.m = montagem;
    for (const p of montagem.pecas) {
      this.porId.set(p.id, p);
      this.situacoes.set(p.id, {
        estado: 'bandeja',
        inicio: -1,
        faixa: [0, 0],
        animacao: null,
        piscar: 0,
        travadaAte: 0,
        alavancaAlta: false,
      });
    }
    this.estado = estadoVazio(this.config, this.tipos());
    this.avisos = new Avisos(montagem.trilho);

    this.sombra = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ map: manchaRadial(), transparent: true, depthWrite: false }),
    );
    this.sombra.name = 'sombra de contato';
    this.sombra.visible = false;
    this.sombra.raycast = () => {};
    montagem.trilho.add(this.sombra);

    try {
      this.registros = JSON.parse(localStorage.getItem(CHAVE_TESTES) ?? '[]');
    } catch {
      this.registros = [];
    }
  }

  private tipos(): Map<string, TipoModulo> {
    const t = new Map<string, TipoModulo>();
    for (const p of this.m.modulos) t.set(p.id, p.tipo as TipoModulo);
    return t;
  }

  private sit(p: Peca): Situacao {
    return this.situacoes.get(p.id)!;
  }

  private ehModulo(p: Peca): boolean {
    return p.tipo === 'geral' || p.tipo === 'dr' || p.tipo === 'unipolar';
  }

  // --- Consulta ------------------------------------------------------------

  /** Sobe da parte atingida pelo raio até a peça que se apanha. */
  pecaDe(objeto: THREE.Object3D): Peca | null {
    for (let o: THREE.Object3D | null = objeto; o; o = o.parent) {
      if (o.userData.foraDaTarefa) return null;
      const id = o.userData.peca as string | undefined;
      if (id) return this.porId.get(id) ?? null;
    }
    return null;
  }

  ehAlavanca(objeto: THREE.Object3D): boolean {
    for (let o: THREE.Object3D | null = objeto; o; o = o.parent) if (o.name.endsWith(':alavanca')) return true;
    return false;
  }

  /** Objetos que o raio pode atingir. */
  alvos(): THREE.Object3D[] {
    return this.m.pecas.filter((p) => !p.raiz.userData.foraDaTarefa && this.sit(p).estado !== 'mao').map((p) => p.raiz);
  }

  estaNaMao(p: Peca): boolean {
    const e = this.sit(p).estado;
    return e === 'mao' || e === 'deslizando';
  }

  estaDeslizando(p: Peca): boolean {
    return this.sit(p).estado === 'deslizando';
  }

  noTrilho(p: Peca): boolean {
    return this.sit(p).estado === 'trilho';
  }

  /**
   * Plano em que a peça corre quando quem a move é um ponteiro (mouse ou
   * toque): paralelo à placa, na profundidade da face da frente da peça
   * encaixada. A raiz fica `recuo` atrás do ponto mirado.
   */
  planoDeArrasto(p: Peca): { z: number; recuo: number } {
    switch (p.tipo) {
      case 'pente':
        return { z: this.alvoPente().z, recuo: 0 };
      case 'espelho':
        return { z: this.alvoEspelho().z, recuo: 0 };
      case 'borne':
        return { z: Z_NO_TRILHO + M.borneTerminal.profundidade, recuo: M.borneTerminal.profundidade };
      default:
        return { z: Z_NO_TRILHO + M.modulo.profundidade, recuo: M.modulo.profundidade };
    }
  }

  // --- Mira ------------------------------------------------------------------

  /** `fonte` distingue o mouse e cada controle: cada um mira a sua peça. */
  mirar(fonte: string, p: Peca | null): void {
    if (p) this.mirados.set(fonte, p);
    else this.mirados.delete(fonte);
  }

  // --- Apanhar, mover, soltar ---------------------------------------------

  /** Por que a peça não pode ser apanhada agora, ou null. */
  private trava(p: Peca): string | null {
    if (this.concluida) return 'quadro fechado e ligado';
    if (this.estado.espelho && p.tipo !== 'espelho') return 'o espelho cobre o trilho';
    const s = this.sit(p);
    if (this.estado.pente && this.ehModulo(p) && s.estado === 'trilho') {
      const sob = posicoesDoPente(this.config);
      if (sob.includes(s.inicio)) return 'o pente prende este módulo';
    }
    return null;
  }

  apanhar(p: Peca): Apanhe {
    this.som.destravar();
    const motivo = this.trava(p);
    if (motivo) {
      const s = this.sit(p);
      s.travadaAte = performance.now() + 1500;
      this.avisos.mostrar(motivo, p.raiz, this.pontoDeAviso(p));
      this.som.recusa();
      this.versao++;
      return { ok: false };
    }

    const s = this.sit(p);
    s.animacao = null;
    this.iniciada = true;
    if (p.clipe) p.clipe.material = this.m.biblioteca.materiais.clipeNaMao;

    if (s.estado === 'trilho' && (this.ehModulo(p) || p.tipo === 'borne')) {
      const ocupacao = p.tipo === 'borne' ? this.estado.bornes : this.estado.posicoes;
      liberar(ocupacao, p.id);
      this.estado.clipeCerto.delete(p.id);
      s.faixa = limitesDeDeslize(ocupacao, s.inicio, p.passos);
      s.estado = 'deslizando';
      this.versao++;
      return { ok: true, modo: 'deslizando' };
    }

    if (s.estado === 'trilho' && p.tipo === 'pente') this.estado.pente = false;
    if (s.estado === 'trilho' && p.tipo === 'espelho') this.estado.espelho = false;
    s.estado = 'mao';
    this.versao++;
    return { ok: true, modo: 'livre' };
  }

  /**
   * Passa a peça para o trilho, preservando a pose no mundo, e a põe na
   * orientação de trabalho do ponteiro: só o giro em torno do eixo que sai da
   * placa sobrevive, porque é o único que o mouse e o toque controlam.
   */
  segurarPeloPonteiro(p: Peca): void {
    trocarDePai(p.raiz, this.m.trilho);
    const eixoX = new THREE.Vector3(1, 0, 0).applyQuaternion(p.raiz.quaternion);
    const rolagem = Math.atan2(eixoX.y, eixoX.x);
    p.raiz.quaternion.setFromAxisAngle(EIXO_Z, Math.round(rolagem / (Math.PI / 12)) * (Math.PI / 12));
  }

  /** Pose da peça na mão do ponteiro, em coordenadas do trilho. */
  posicionarNoTrilho(p: Peca, posicao: THREE.Vector3): void {
    p.raiz.position.copy(posicao);
  }

  /** Gira a peça na mão em torno do eixo que sai da placa (tecla, roda ou dois dedos). */
  girar(p: Peca, graus: number): void {
    if (this.sit(p).estado !== 'mao') return;
    p.raiz.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(EIXO_Z, THREE.MathUtils.degToRad(graus)));
  }

  /**
   * Desliza uma peça encaixada ao longo do trilho, em passos inteiros, até
   * esbarrar no vizinho. Puxada mais de 25 mm para fora do trilho, ela solta
   * e passa para a mão: devolve 'retirada'.
   */
  deslizar(p: Peca, pontoNoTrilho: THREE.Vector3): 'deslizando' | 'retirada' {
    const s = this.sit(p);
    const perp = Math.hypot(pontoNoTrilho.y, pontoNoTrilho.z - Z_NO_TRILHO);
    if (perp > M.retirada) {
      s.estado = 'mao';
      this.versao++;
      return 'retirada';
    }
    const desejado = p.tipo === 'borne' ? this.indiceBorne(pontoNoTrilho.x) : this.indicePosicao(pontoNoTrilho.x, p.passos);
    s.inicio = Math.min(Math.max(Math.round(desejado), s.faixa[0]), s.faixa[1]);
    p.raiz.position.set(this.xDe(p, s.inicio), 0, Z_NO_TRILHO);
    p.raiz.quaternion.identity();
    return 'deslizando';
  }

  soltar(p: Peca): Soltura {
    const s = this.sit(p);
    this.esconderPrevia(p);
    if (p.clipe) p.clipe.material = this.m.biblioteca.materiais.clipe;

    if (s.estado === 'deslizando') {
      this.assentar(p, s.inicio, false);
      return 'encaixado';
    }
    if (s.estado !== 'mao') return 'solta';

    const previa = this.avaliar(p);
    if (previa.tipo !== 'nenhuma') {
      this.tentativas++;
      if (this.ehModulo(p)) this.tentativasDeModulo++;
    }

    switch (previa.tipo) {
      case 'ok':
        this.assentar(p, previa.inicio, true);
        return 'encaixado';
      case 'nenhuma':
        this.devolver(p);
        return 'bandeja';
      case 'longe':
        this.recuar(p);
        return 'solta';
      default:
        this.recusar(p, previa);
        return 'recusado';
    }
  }

  /** O que aconteceria se a peça fosse solta agora (é o que a prévia mostra). */
  avaliar(p: Peca): Previsao {
    const { posicao: pos, giro: q } = this.poseNoTrilho(p);
    const quat = [q.x, q.y, q.z, q.w] as const;
    const meioTrilho = M.trilho.comprimento / 2 + 0.03;

    if (this.ehModulo(p) || p.tipo === 'borne') {
      const perp = Math.hypot(pos.y, pos.z - Z_NO_TRILHO);
      if (perp > M.zonaDeTentativa || Math.abs(pos.x) > meioTrilho) return { tipo: 'nenhuma' };

      if (p.tipo === 'borne') {
        if (perp * 1000 > TOLERANCIAS.bornePerpMm || anguloTotal(quat) > TOLERANCIAS.borneAnguloGraus) return { tipo: 'longe' };
        const desejado = this.indiceBorne(pos.x);
        if (desejado < -1) return { tipo: 'lado' };
        const r = escolherVao(this.estado.bornes, desejado, 1);
        return r.ok ? { tipo: 'ok', inicio: r.inicio } : { tipo: 'cheio' };
      }

      const orientacao = orientacaoDoModulo(quat);
      if (orientacao === 'clipe' || orientacao === 'frente') return { tipo: 'orientacao', motivo: orientacao };
      if (perp * 1000 > this.folgaPerpMm || orientacao === 'torta') return { tipo: 'longe' };
      const r = escolherVao(this.estado.posicoes, this.indicePosicao(pos.x, p.passos), p.passos);
      if (r.ok) return { tipo: 'ok', inicio: r.inicio };
      return r.motivo === 'vao' ? { tipo: 'vao' } : { tipo: 'cheio' };
    }

    if (p.tipo === 'pente') {
      const d = pos.distanceTo(this.alvoPente());
      if (d > M.zonaDeTentativa) return { tipo: 'nenhuma' };
      const faltam = faltamParaOPente(this.estado, this.config);
      if (faltam > 0) return { tipo: 'ordem', faltam };
      if (d * 1000 > TOLERANCIAS.pentePosMm || anguloTotal(quat) > TOLERANCIAS.penteAnguloGraus) return { tipo: 'longe' };
      return { tipo: 'ok', inicio: 0 };
    }

    // Espelho
    const d = pos.distanceTo(this.alvoEspelho());
    if (d > 0.12) return { tipo: 'nenhuma' };
    if (!this.estado.pente) return { tipo: 'semPente' };
    if (d * 1000 > TOLERANCIAS.espelhoPosMm || anguloTotal(quat) > TOLERANCIAS.espelhoAnguloGraus) return { tipo: 'longe' };
    return { tipo: 'ok', inicio: 0 };
  }

  // --- Alavanca ---------------------------------------------------------------

  /** Aciona a alavanca de um módulo montado. Fora do trilho, nada acontece (seção 5). */
  alternarAlavanca(p: Peca): boolean {
    const s = this.sit(p);
    if (!p.alavanca || s.estado !== 'trilho') return false;
    s.alavancaAlta = !s.alavancaAlta;
    this.som.destravar();
    this.som.clique();
    return true;
  }

  // --- Comandos ----------------------------------------------------------------

  /** Encaixa a próxima peça na ordem da seção 6, sem passar pelas folgas. Atalho de demonstração. */
  encaixarProxima(): string | null {
    if (this.concluida) return null;
    this.som.destravar();
    for (const p of this.m.pecas) {
      if (p.raiz.userData.foraDaTarefa || this.sit(p).estado === 'trilho') continue;
      let inicio = 0;
      if (this.ehModulo(p)) {
        const alvo = p.tipo === 'geral' ? 0 : p.tipo === 'dr' ? 2 : this.estado.posicoes.findIndex((id, i) => i >= 4 && !id);
        if (alvo < 0 || this.estado.posicoes.slice(alvo, alvo + p.passos).some((id) => id)) continue;
        inicio = alvo;
      } else if (p.tipo === 'borne') {
        inicio = this.estado.bornes.indexOf(null);
        if (inicio < 0) continue;
      } else if (p.tipo === 'pente' && faltamParaOPente(this.estado, this.config) > 0) {
        continue;
      } else if (p.tipo === 'espelho' && (!this.estado.pente || this.estado.bornes.includes(null))) {
        continue;
      }
      this.iniciada = true;
      this.sit(p).estado = 'mao';
      this.assentar(p, inicio, true, false);
      return p.id;
    }
    return null;
  }

  /** Tudo de volta à bandeja, alavancas abaixadas, contadores zerados. */
  reiniciar(): void {
    for (const p of this.m.pecas) {
      const s = this.sit(p);
      this.esconderPrevia(p);
      p.paiDeOrigem.add(p.raiz);
      p.raiz.position.copy(p.lugarDeOrigem);
      p.raiz.quaternion.copy(p.giroDeOrigem);
      Object.assign(s, { estado: 'bandeja', inicio: -1, animacao: null, piscar: 0, alavancaAlta: false });
      if (p.alavanca) p.alavanca.rotation.x = THREE.MathUtils.degToRad(M.alavanca.giroGraus);
      if (p.clipe) p.clipe.material = this.m.biblioteca.materiais.clipe;
    }
    this.estado = estadoVazio(this.config, this.tipos());
    this.avisos.limpar();
    this.concluida = false;
    this.iniciada = false;
    this.relogio = 0;
    this.tentativas = 0;
    this.tentativasDeModulo = 0;
    this.modulosPelaPessoa = 0;
    this.sequenciaAlavancas = [];
    this.acenderPlaca(false);
    this.versao++;
  }

  /** Troca a configuração (item 5 da degradação): seis módulos em oito posições. */
  aplicarConfig(config: ConfigTarefa): void {
    this.config = { ...config };
    const fora = new Set(config.unipolares === 4 ? ['U5', 'U6', 'U7', 'U8'] : []);
    for (const p of this.m.modulos) {
      p.raiz.visible = !fora.has(p.id);
      p.raiz.userData.foraDaTarefa = fora.has(p.id) || undefined;
    }
    const { pente } = this.m;
    pente.corpo!.geometry = this.m.biblioteca.geometrias.pente[config.unipolares];
    pente.contorno.scale.x = config.unipolares / 8;
    this.fantasmas.get(pente.id)?.removeFromParent();
    this.fantasmas.delete(pente.id);
    const n = totalPosicoes(config);
    this.m.marcasBorne.forEach((marca, j) => (marca.position.x = xDoBorne(j, n)));
    this.reiniciar();
  }

  /** Muda a folga perpendicular em teste: 6 → 10 → 16 mm. */
  definirFolga(mm: number): void {
    this.folgaPerpMm = mm;
    this.versao++;
  }

  exportarTestes(): string {
    const linhas = ['folga_mm;tentativas;segundos;quando', ...this.registros.map((r) => `${r.folgaMm};${r.tentativas};${r.segundos.toFixed(1)};${r.quando}`)];
    return linhas.join('\n');
  }

  resumo(): Resumo {
    return {
      condicoes: condicoes(this.estado, this.config),
      concluida: this.concluida,
      tentativas: this.tentativas,
      segundos: this.relogio,
      folgaMm: this.folgaPerpMm,
      ultimoAviso: this.avisos.ultimo,
      ultimoRegistro: this.registros[this.registros.length - 1] ?? null,
      unipolares: this.config.unipolares,
    };
  }

  // --- Quadro a quadro ---------------------------------------------------------

  update(delta: number, agora: number): void {
    if (this.iniciada && !this.concluida) this.relogio += delta;
    this.avisos.update(delta);

    const mat = this.m.biblioteca.materiais;
    const miradas = new Set(this.mirados.values());

    for (const p of this.m.pecas) {
      const s = this.sit(p);

      if (s.animacao) {
        const a = s.animacao;
        a.t = Math.min(1, a.t + delta / a.duracao);
        const k = 1 - Math.pow(1 - a.t, 3);
        p.raiz.position.lerpVectors(a.deP, a.paraP, k);
        p.raiz.quaternion.slerpQuaternions(a.deQ, a.paraQ, k);
        if (a.t >= 1) {
          s.animacao = null;
          a.aoFim?.();
        }
      }

      if (s.estado === 'mao') this.mostrarPrevia(p);

      const travada = s.travadaAte > agora;
      p.contorno.visible = travada || (miradas.has(p) && !this.estaNaMao(p));
      p.contorno.material = travada ? mat.contornoAmbar : mat.contorno;

      if (p.clipe && s.piscar > 0) {
        s.piscar -= delta;
        const aceso = s.piscar > 0 && Math.floor(s.piscar * 8) % 2 === 0;
        p.clipe.material = aceso ? mat.clipeAlerta : s.estado === 'mao' ? mat.clipeNaMao : mat.clipe;
      }

      if (p.alavanca) {
        const alvo = THREE.MathUtils.degToRad(s.alavancaAlta ? -M.alavanca.giroGraus : M.alavanca.giroGraus);
        const r = p.alavanca.rotation;
        r.x += Math.sign(alvo - r.x) * Math.min(Math.abs(alvo - r.x), delta * 6);
      }
    }

    // Alavancas sobem uma a uma, 120 ms entre elas (seção 8).
    while (this.sequenciaAlavancas.length && this.sequenciaAlavancas[0].quando <= this.relogioTotal) {
      const { peca } = this.sequenciaAlavancas.shift()!;
      this.sit(peca).alavancaAlta = true;
      this.som.clique();
    }
    this.relogioTotal += delta;

    // Posições vazias com contorno âmbar, depois da recusa do pente.
    if (this.marcasVaziasAte > 0 && agora > this.marcasVaziasAte) {
      this.marcasVaziasAte = 0;
      for (const marca of this.m.marcas) marca.visible = false;
    }
  }

  private relogioTotal = 0;

  // --- Internos --------------------------------------------------------------

  private poseNoTrilho(p: Peca): { posicao: THREE.Vector3; giro: THREE.Quaternion } {
    this.m.trilho.updateWorldMatrix(true, false);
    p.raiz.updateWorldMatrix(true, false);
    mLocal.copy(this.m.trilho.matrixWorld).invert().multiply(p.raiz.matrixWorld);
    const posicao = new THREE.Vector3();
    const giro = new THREE.Quaternion();
    mLocal.decompose(posicao, giro, escala);
    return { posicao, giro };
  }

  private indicePosicao(x: number, passos: number): number {
    return (x + M.trilho.comprimento / 2 - M.recuoOrigem) / M.passo - passos / 2;
  }

  private indiceBorne(x: number): number {
    return (x - xDoBorne(0, totalPosicoes(this.config))) / M.borneTerminal.largura;
  }

  private xDe(p: Peca, inicio: number): number {
    return p.tipo === 'borne' ? xDoBorne(inicio, totalPosicoes(this.config)) : xDaPosicao(inicio, p.passos);
  }

  private alvoPente(): THREE.Vector3 {
    return new THREE.Vector3(
      xDaPosicao(4, this.config.unipolares),
      M.modulo.altura / 2 + M.borneSuperior.altura,
      Z_NO_TRILHO + M.borneSuperiorZ[1],
    );
  }

  private alvoEspelho(): THREE.Vector3 {
    return new THREE.Vector3(0, M.espelho.centroY, Z_NO_TRILHO + M.perfil.profundidadeCorpo + M.espelho.espessura / 2 + 0.0005);
  }

  private poseAlvo(p: Peca, inicio: number): THREE.Vector3 {
    if (p.tipo === 'pente') return this.alvoPente();
    if (p.tipo === 'espelho') return this.alvoEspelho();
    if (p.tipo === 'borne') return new THREE.Vector3(xDoBorne(inicio, totalPosicoes(this.config)), 0, Z_NO_TRILHO);
    return lugarNoTrilho(p, inicio);
  }

  /** Ponto acima da peça, em coordenadas dela, onde o aviso preso a ela aparece. */
  private pontoDeAviso(p: Peca): THREE.Vector3 {
    const y = p.tipo === 'espelho' ? M.espelho.altura / 2 + 0.012 : p.tipo === 'pente' ? 0.02 : M.modulo.altura / 2 + 0.016;
    return new THREE.Vector3(0, y, p.tipo === 'espelho' ? 0.004 : M.modulo.profundidade);
  }

  private assentar(p: Peca, inicio: number, comMovimento: boolean, pelaPessoa = true): void {
    const s = this.sit(p);
    if (p.raiz.parent !== this.m.trilho) trocarDePai(p.raiz, this.m.trilho);
    const alvo = this.poseAlvo(p, inicio);

    if (this.ehModulo(p)) {
      ocupar(this.estado.posicoes, p.id, inicio, p.passos);
      this.estado.clipeCerto.add(p.id);
    } else if (p.tipo === 'borne') {
      ocupar(this.estado.bornes, p.id, inicio, 1);
    } else if (p.tipo === 'pente') {
      this.estado.pente = true;
    } else {
      this.estado.espelho = true;
    }
    s.inicio = inicio;
    s.estado = 'trilho';

    // Movimento de assentamento: a peça surge 3 mm fora e entra (seção 8).
    const de = comMovimento ? alvo.clone().setZ(alvo.z + M.assentamento) : p.raiz.position.clone();
    s.animacao = { deP: de, deQ: IDENT.clone(), paraP: alvo, paraQ: IDENT.clone(), t: 0, duracao: 0.09 };
    p.raiz.position.copy(de);
    p.raiz.quaternion.identity();
    this.som.clique();

    // O atalho de demonstração não conta: o teste mede a pessoa, não o comando.
    if (comMovimento && pelaPessoa && this.ehModulo(p)) this.contarModuloParaTeste();
    if (p.tipo === 'espelho') this.fecharEspelho();
    this.versao++;
  }

  private fecharEspelho(): void {
    if (tarefaCumprida(this.estado, this.config)) {
      this.concluida = true;
      this.relogioTotal = 0;
      const montados = this.m.modulos.filter((p) => this.sit(p).estado === 'trilho').sort((a, b) => this.sit(a).inicio - this.sit(b).inicio);
      this.sequenciaAlavancas = montados.map((peca, i) => ({ peca, quando: 0.3 + i * 0.12 }));
      for (const p of montados) this.sit(p).alavancaAlta = false;
      this.acenderPlaca(true);
      this.avisos.mostrar('montagem concluída', this.m.trilho, new THREE.Vector3(0, 0.07, 0.065), 'verde');
      console.info(`[tarefa] concluída em ${this.relogio.toFixed(1)} s, ${this.tentativas} tentativas`);
    } else {
      const falhas = condicoes(this.estado, this.config).filter((c) => !c.ok).map((c) => c.numero);
      this.avisos.mostrar('confira o relatório', this.m.trilho, new THREE.Vector3(0, 0.07, 0.065));
      console.info(`[tarefa] espelho fechado, mas falham as condições ${falhas.join(', ')}`);
    }
  }

  private acenderPlaca(acesa: boolean): void {
    const led = this.m.biblioteca.materiais.led;
    led.color.setHex(acesa ? 0x22c55e : 0x334155);
    led.emissive.setHex(acesa ? 0x22c55e : 0x000000);
    led.emissiveIntensity = acesa ? 2 : 0;
    this.m.luzPlaca.intensity = acesa ? 0.5 : 0;
  }

  private recusar(p: Peca, previa: Previsao): void {
    const trilho = this.m.trilho;
    const { posicao } = this.poseNoTrilho(p);
    const abaixoDoTrilho = new THREE.Vector3(posicao.x, -M.modulo.altura / 2 - 0.022, Z_NO_TRILHO + M.modulo.profundidade);

    switch (previa.tipo) {
      case 'orientacao':
        this.avisos.mostrar(previa.motivo === 'clipe' ? 'o clipe fica embaixo' : 'a alavanca fica para fora', p.raiz, this.pontoDeAviso(p));
        this.sit(p).piscar = 1.2;
        break;
      case 'vao':
        this.avisos.mostrar('dois passos, vão de um', trilho, abaixoDoTrilho);
        break;
      case 'cheio':
        this.avisos.mostrar('trilho sem vão livre', trilho, abaixoDoTrilho);
        break;
      case 'lado':
        this.avisos.mostrar('bornes vão à direita', trilho, abaixoDoTrilho);
        break;
      case 'ordem': {
        const n = previa.faltam;
        this.avisos.mostrar(`faltam ${n} ${n === 1 ? 'disjuntor' : 'disjuntores'}`, trilho, new THREE.Vector3(this.alvoPente().x, -M.modulo.altura / 2 - 0.022, Z_NO_TRILHO + M.modulo.profundidade));
        this.mostrarPosicoesVazias();
        break;
      }
      case 'semPente':
        this.avisos.mostrar('falta o pente', trilho, new THREE.Vector3(0, 0.07, 0.065));
        break;
    }
    this.som.recusa();
    this.recuar(p);
  }

  /** A peça recusada volta para a mão: fica solta, 30 mm afastada da placa. */
  private recuar(p: Peca): void {
    const s = this.sit(p);
    if (p.raiz.parent !== this.m.trilho) trocarDePai(p.raiz, this.m.trilho);
    const de = p.raiz.position.clone();
    const para = de.clone().setZ(Math.max(de.z, this.planoDeArrasto(p).z - this.planoDeArrasto(p).recuo) + M.recuoDaRecusa);
    s.estado = 'solta';
    s.animacao = { deP: de, deQ: p.raiz.quaternion.clone(), paraP: para, paraQ: p.raiz.quaternion.clone(), t: 0, duracao: 0.18 };
    this.versao++;
  }

  /** Solta longe de qualquer encaixe: volta à bandeja, sem cair fora do alcance (seção 11). */
  devolver(p: Peca): void {
    const s = this.sit(p);
    trocarDePai(p.raiz, p.paiDeOrigem);
    s.estado = 'voltando';
    s.animacao = {
      deP: p.raiz.position.clone(),
      deQ: p.raiz.quaternion.clone(),
      paraP: p.lugarDeOrigem.clone(),
      paraQ: p.giroDeOrigem.clone(),
      t: 0,
      duracao: 0.45,
      aoFim: () => (s.estado = 'bandeja'),
    };
    this.versao++;
  }

  private contarModuloParaTeste(): void {
    this.modulosPelaPessoa++;
    if (this.modulosPelaPessoa !== 4) return;
    // Protocolo da seção 7: tentativas para montar quatro módulos.
    const registro: RegistroDeTeste = {
      folgaMm: this.folgaPerpMm,
      tentativas: this.tentativasDeModulo,
      segundos: this.relogio,
      quando: new Date().toISOString(),
    };
    this.registros.push(registro);
    try {
      localStorage.setItem(CHAVE_TESTES, JSON.stringify(this.registros));
    } catch {
      /* sem armazenamento: o registro fica só no console */
    }
    console.info('[teste de tolerância] quatro módulos montados', registro);
  }

  private mostrarPosicoesVazias(): void {
    const mat = this.m.biblioteca.materiais;
    for (const i of posicoesDoPente(this.config)) {
      const id = this.estado.posicoes[i];
      const marca = this.m.marcas[i];
      marca.visible = !id || this.estado.tipos.get(id) !== 'unipolar';
      marca.material = mat.marcaVazia;
    }
    this.marcasVaziasAte = performance.now() + 1800;
  }

  private fantasmaDe(p: Peca): THREE.Object3D {
    let f = this.fantasmas.get(p.id);
    if (f) return f;
    f = p.raiz.clone(true);
    f.name = `${p.id}:fantasma`;
    const descartar: THREE.Object3D[] = [];
    f.traverse((o) => {
      o.userData = {};
      o.raycast = () => {};
      if (o.name.endsWith(':contorno') || o.name === 'aviso') descartar.push(o);
      const malha = o as THREE.Mesh;
      if (malha.isMesh) {
        malha.material = this.m.biblioteca.materiais.fantasma;
        malha.castShadow = false;
      }
    });
    for (const o of descartar) o.removeFromParent();
    f.visible = false;
    this.m.trilho.add(f);
    this.fantasmas.set(p.id, f);
    return f;
  }

  private mostrarPrevia(p: Peca): void {
    const previa = this.avaliar(p);
    const fantasma = this.fantasmaDe(p);
    const mat = this.m.biblioteca.materiais;
    const marcas = p.tipo === 'borne' ? this.m.marcasBorne : this.m.marcas;
    if (this.marcasVaziasAte === 0) for (const marca of [...this.m.marcas, ...this.m.marcasBorne]) marca.visible = false;

    if (previa.tipo === 'ok') {
      fantasma.position.copy(this.poseAlvo(p, previa.inicio));
      fantasma.quaternion.identity();
      fantasma.visible = true;
      if (this.ehModulo(p) || p.tipo === 'borne') {
        const limite = p.tipo === 'borne' ? marcas.length : totalPosicoes(this.config);
        for (let i = previa.inicio; i < previa.inicio + p.passos; i++) {
          marcas[i].visible = true;
          marcas[i].material = mat.marcaAlvo;
        }
        // O vão vizinho escurece (seção 8).
        for (const i of [previa.inicio - 1, previa.inicio + p.passos]) {
          if (i < 0 || i >= limite || marcas[i].visible) continue;
          marcas[i].visible = true;
          marcas[i].material = mat.marcaVizinha;
        }
      }
    } else {
      fantasma.visible = false;
    }

    // Sombra de contato no trilho, abaixo da peça na mão.
    const { posicao } = this.poseNoTrilho(p);
    const perto = previa.tipo !== 'nenhuma' && (this.ehModulo(p) || p.tipo === 'borne');
    this.sombra.visible = perto;
    if (perto) {
      const largura = p.tipo === 'borne' ? M.borneTerminal.largura : p.passos * M.passo;
      this.sombra.scale.set(largura * 1.6, M.trilho.largura * 1.2, 1);
      this.sombra.position.set(posicao.x, 0, Z_NO_TRILHO + 0.0004);
    }
  }

  private esconderPrevia(p: Peca): void {
    const f = this.fantasmas.get(p.id);
    if (f) f.visible = false;
    this.sombra.visible = false;
    if (this.marcasVaziasAte === 0) for (const marca of [...this.m.marcas, ...this.m.marcasBorne]) marca.visible = false;
  }
}

const EIXO_Z = new THREE.Vector3(0, 0, 1);
const IDENT = new THREE.Quaternion();
const mLocal = new THREE.Matrix4();
const escala = new THREE.Vector3();
