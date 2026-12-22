import { drawImageCover, getArtImage } from '../../../shell/artLoader';
import { SceneProp, StageDef } from '../data/stages';

export const SCENE_W = 960;
export const SCENE_H = 540;

const SCENE_ART_PATHS: Record<StageDef['sceneTheme'], string> = {
  'atocha-ticket': '/art/es-atocha-ticket.jpg',
  'atocha-board': '/art/es-atocha-board.jpg',
  cafe: '/art/es-cafe.jpg',
  'lost-found': '/art/es-lost-found.jpg',
  plaza: '/art/es-plaza.jpg',
};

const GESTURE_CAPTIONS: Record<string, string> = {
  folder: '¿Una carpeta?',
  oneway: 'Solo de ida →',
  sevilla: '¿Sevilla?',
  bench: '¡Enhorabuena!',
  platform7: 'Andén 7 → Córdoba',
  'point-left': '← 5–8 · 1–4 →',
  eyebrow: '¿«Por favor»?',
  attend: '¿Asistir?',
  dairy: '¡Leche de vaca!',
  sitdown: '¡Perdemos el tren!',
  'morning-log': '¿Cada mañana?',
  suitcase: 'Maleta roja (09:15)',
  soup: '¿Sopa caliente?',
  'rude-plaza': '«Disculpe…»',
  flowers: '← Flores',
  clock: '17:20 · Tarde',
};

export interface SceneRenderState {
  stage: StageDef;
  hoveredPropId: string | null;
  activePropId: string | null;
  inspectedProps: Set<string>;
  activeGesture: string | null;
  stageSolved: boolean;
  wallSec: number;
}

interface DustMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  phase: number;
}

export class SceneCanvasRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private dust: DustMote[] = [];

  private scale = 1;
  private offX = 0;
  private offY = 0;
  private cssW = SCENE_W;
  private cssH = SCENE_H;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D canvas context unavailable');
    this.ctx = ctx;

    for (let i = 0; i < 32; i++) {
      this.dust.push({
        x: Math.random() * SCENE_W,
        y: Math.random() * SCENE_H,
        vx: 3 + Math.random() * 5,
        vy: 1.5 + Math.random() * 3.5,
        r: 1 + Math.random() * 1.4,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  public hitTestProp(clientX: number, clientY: number, stage: StageDef): SceneProp | null {
    const rect = this.canvas.getBoundingClientRect();
    const lx = (clientX - rect.left - this.offX) / this.scale;
    const ly = (clientY - rect.top - this.offY) / this.scale;
    for (let i = stage.props.length - 1; i >= 0; i--) {
      const p = stage.props[i];
      if (lx >= p.x && lx <= p.x + p.w && ly >= p.y && ly <= p.y + p.h) {
        return p;
      }
    }
    return null;
  }

  private syncSize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = this.canvas.getBoundingClientRect();
    this.cssW = Math.max(320, Math.round(rect.width));
    this.cssH = Math.max(220, Math.round(rect.height));

    if (this.canvas.width !== Math.round(this.cssW * dpr) || this.canvas.height !== Math.round(this.cssH * dpr)) {
      this.canvas.width = Math.round(this.cssW * dpr);
      this.canvas.height = Math.round(this.cssH * dpr);
    }

    this.scale = Math.min(this.cssW / SCENE_W, this.cssH / SCENE_H);
    this.offX = (this.cssW - SCENE_W * this.scale) * 0.5;
    this.offY = (this.cssH - SCENE_H * this.scale) * 0.5;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  public render(state: SceneRenderState, dt: number): void {
    this.syncSize();
    const ctx = this.ctx;

    ctx.fillStyle = '#EAE3D4';
    ctx.fillRect(0, 0, this.cssW, this.cssH);

    ctx.save();
    ctx.translate(this.offX, this.offY);
    ctx.scale(this.scale, this.scale);

    ctx.beginPath();
    ctx.rect(0, 0, SCENE_W, SCENE_H);
    ctx.clip();

    // 1. Hand-painted Franco-Belgian ligne claire scene illustration
    const art = getArtImage(SCENE_ART_PATHS[state.stage.sceneTheme]);
    if (art.loaded) {
      drawImageCover(ctx, art.img, 0, 0, SCENE_W, SCENE_H);
    } else {
      ctx.fillStyle = '#EFE9DD';
      ctx.fillRect(0, 0, SCENE_W, SCENE_H);
    }

    // 2. Subtle floating warm sunlight dust motes
    this.drawSunDust(dt, state.wallSec);

    // 3. Interactive prop highlights, subtle uninspected pins, and hover labels
    this.drawPropHighlights(state);

    // 4. Diegetic reaction speech callout when NPC misunderstands or confirms
    if (state.activeGesture || state.stageSolved) {
      this.drawReactionBadge(state);
    }

    // Subtle crisp editorial ink border
    ctx.strokeStyle = 'rgba(31, 27, 22, 0.28)';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, SCENE_W - 2, SCENE_H - 2);

    ctx.restore();
  }

  private drawSunDust(dt: number, wallSec: number): void {
    const ctx = this.ctx;
    ctx.save();
    for (const m of this.dust) {
      m.x = (m.x + m.vx * dt) % SCENE_W;
      m.y = (m.y + m.vy * dt) % SCENE_H;
      const a = 0.16 + 0.16 * Math.sin(wallSec * 1.4 + m.phase);
      ctx.fillStyle = `rgba(255, 248, 225, ${a.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawPropHighlights(state: SceneRenderState): void {
    const ctx = this.ctx;
    for (const p of state.stage.props) {
      const hovered = p.id === state.hoveredPropId;
      const active = p.id === state.activePropId;
      const inspected = state.inspectedProps.has(p.id);

      // Subtle corner frame glow when hovered or active
      if (hovered || active) {
        ctx.save();
        ctx.fillStyle = active ? 'rgba(255, 247, 232, 0.16)' : 'rgba(255, 247, 232, 0.1)';
        ctx.strokeStyle = active ? '#C45B3B' : '#FAF6EC';
        ctx.lineWidth = active ? 2.6 : 2;
        ctx.shadowColor = 'rgba(20, 15, 10, 0.45)';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.roundRect(p.x, p.y, p.w, p.h, 8);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Uninspected tactile brass/terracotta pin indicator (quiet, no AI pulsing ring!)
      const pinX = p.x + p.w - 14;
      const pinY = p.y + 14;
      if (!inspected) {
        ctx.save();
        ctx.shadowColor = 'rgba(24, 18, 12, 0.4)';
        ctx.shadowBlur = 5;
        ctx.fillStyle = '#C45B3B';
        ctx.strokeStyle = '#FCF9F2';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(pinX, pinY, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Crisp cream paper caption pill on hover or active inspection
      if (hovered || active) {
        ctx.save();
        ctx.font = '600 12.5px Georgia, serif';
        const tw = ctx.measureText(p.labelEs).width + 18;
        const cx = Math.max(tw * 0.5 + 10, Math.min(SCENE_W - tw * 0.5 - 10, p.x + p.w * 0.5));
        const cy = p.y > 38 ? p.y - 16 : p.y + p.h + 18;

        ctx.shadowColor = 'rgba(24, 18, 12, 0.32)';
        ctx.shadowBlur = 8;
        ctx.fillStyle = 'rgba(252, 248, 240, 0.96)';
        ctx.strokeStyle = active ? '#C45B3B' : 'rgba(31, 27, 22, 0.36)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(cx - tw * 0.5, cy - 13, tw, 26, 5);
        ctx.fill();
        ctx.stroke();
        ctx.shadowColor = 'transparent';

        ctx.fillStyle = '#1F1B16';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(p.labelEs, cx, cy + 0.5);
        ctx.restore();
      }
    }
  }

  private drawReactionBadge(state: SceneRenderState): void {
    const ctx = this.ctx;
    const text = state.stageSolved
      ? '¡Perfecto!'
      : (state.activeGesture && GESTURE_CAPTIONS[state.activeGesture]) || '¿Perdón?';

    ctx.save();
    ctx.font = '700 14px Georgia, serif';
    const tw = ctx.measureText(text).width + 28;
    const x = SCENE_W * 0.5 - tw * 0.5;
    const y = 20;

    ctx.shadowColor = 'rgba(24, 18, 12, 0.34)';
    ctx.shadowBlur = 12;
    ctx.fillStyle = state.stageSolved ? '#2E5E4E' : '#FCF7EC';
    ctx.strokeStyle = state.stageSolved ? '#FAF6EE' : '#C45B3B';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, tw, 34, 17);
    ctx.fill();
    ctx.stroke();
    ctx.shadowColor = 'transparent';

    ctx.fillStyle = state.stageSolved ? '#FAF6EE' : '#9B3820';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, SCENE_W * 0.5, y + 17.5);
    ctx.restore();
  }
}
