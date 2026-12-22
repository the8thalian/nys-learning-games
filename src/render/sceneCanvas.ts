import { SceneProp, StageDef } from '../data/stages';

export const SCENE_W = 960;
export const SCENE_H = 470;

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
  private cssW = 960;
  private cssH = 470;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D canvas context unavailable');
    this.ctx = ctx;

    for (let i = 0; i < 34; i++) {
      this.dust.push({
        x: Math.random() * SCENE_W,
        y: Math.random() * SCENE_H,
        vx: 4 + Math.random() * 6,
        vy: 2 + Math.random() * 4,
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

    // Warm paper backdrop outside letterboxed illustration
    ctx.fillStyle = '#EFE9DD';
    ctx.fillRect(0, 0, this.cssW, this.cssH);

    ctx.save();
    ctx.translate(this.offX, this.offY);
    ctx.scale(this.scale, this.scale);

    // Clip to 960x470 illustration frame
    ctx.beginPath();
    ctx.rect(0, 0, SCENE_W, SCENE_H);
    ctx.clip();

    switch (state.stage.sceneTheme) {
      case 'atocha-ticket':
        this.drawAtochaTicket(state);
        break;
      case 'atocha-board':
        this.drawAtochaBoard(state);
        break;
      case 'cafe':
        this.drawCafe(state);
        break;
      case 'lost-found':
        this.drawLostFound(state);
        break;
      case 'plaza':
        this.drawPlaza(state);
        break;
    }

    this.drawSunDust(dt, state.wallSec);
    this.drawPropHighlights(state);

    ctx.restore();
  }

  private drawSunDust(dt: number, wallSec: number): void {
    const ctx = this.ctx;
    ctx.save();
    for (const m of this.dust) {
      m.x += m.vx * dt;
      m.y += (m.vy + Math.sin(wallSec * 0.8 + m.phase) * 2) * dt;
      if (m.x > SCENE_W) m.x = 0;
      if (m.y > SCENE_H) m.y = 0;
      ctx.globalAlpha = 0.24 + Math.sin(wallSec * 1.4 + m.phase) * 0.12;
      ctx.fillStyle = '#FFF7E0';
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
      const seen = state.inspectedProps.has(p.id);

      if (hovered || active) {
        ctx.save();
        ctx.strokeStyle = active ? '#C45B3B' : '#23557A';
        ctx.lineWidth = active ? 2.5 : 2;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.roundRect(p.x - 4, p.y - 4, p.w + 8, p.h + 8, 8);
        ctx.stroke();
        ctx.setLineDash([]);

        // Clean Spanish label pill tucked below prop on hover
        ctx.font = '600 12px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
        const tw = ctx.measureText(p.labelEs).width + 18;
        const lx = Math.max(10, Math.min(SCENE_W - tw - 10, p.x + p.w * 0.5 - tw * 0.5));
        const ly = p.y + p.h + 8 > SCENE_H - 28 ? p.y - 30 : p.y + p.h + 8;
        ctx.fillStyle = '#1F1B16';
        ctx.beginPath();
        ctx.roundRect(lx, ly, tw, 24, 5);
        ctx.fill();
        ctx.fillStyle = '#F7F2E8';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(p.labelEs, lx + tw * 0.5, ly + 12.5);
        ctx.restore();
      } else if (!seen) {
        // Quiet small brass inspection pin on uninspected clues
        ctx.save();
        ctx.fillStyle = '#C45B3B';
        ctx.strokeStyle = '#F7F2E8';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(p.x + p.w - 8, p.y + 8, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  /* ===================== SCENE 1: ATOCHA TICKET BOOTH ===================== */
  private drawAtochaTicket(state: SceneRenderState): void {
    const ctx = this.ctx;
    // Limestone station wall & warm floor
    ctx.fillStyle = '#F3ECE0';
    ctx.fillRect(0, 0, SCENE_W, 330);
    ctx.fillStyle = '#DFD4C1';
    ctx.fillRect(0, 330, SCENE_W, 140);

    // Cobalt ceramic tile dado strip
    ctx.fillStyle = '#23557A';
    ctx.fillRect(0, 290, SCENE_W, 42);
    ctx.strokeStyle = 'rgba(243, 236, 224, 0.28)';
    ctx.lineWidth = 1;
    for (let x = 0; x < SCENE_W; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, 290);
      ctx.lineTo(x, 332);
      ctx.stroke();
    }

    // Diagonal sunbeam
    ctx.fillStyle = 'rgba(255, 244, 212, 0.34)';
    ctx.beginPath();
    ctx.moveTo(140, 0);
    ctx.lineTo(420, 0);
    ctx.lineTo(680, SCENE_H);
    ctx.lineTo(360, SCENE_H);
    ctx.closePath();
    ctx.fill();

    // 1. Fare Poster (x:68, y:66, w:196, h:162)
    ctx.fillStyle = '#FCF9F2';
    ctx.strokeStyle = '#2C261F';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(68, 66, 196, 162, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#C45B3B';
    ctx.fillRect(68, 66, 196, 30);
    ctx.fillStyle = '#FCF9F2';
    ctx.font = '700 12px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('TARIFAS · ATOCHA', 166, 86);

    // One-way diagram
    ctx.strokeStyle = '#23557A';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(92, 128);
    ctx.lineTo(144, 128);
    ctx.moveTo(136, 122);
    ctx.lineTo(144, 128);
    ctx.lineTo(136, 134);
    ctx.stroke();
    ctx.fillStyle = '#1F1B16';
    ctx.font = '700 12px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText('SOLO IDA', 156, 132);

    // Round-trip loop diagram
    ctx.strokeStyle = '#2E5E4E';
    ctx.beginPath();
    ctx.moveTo(92, 174);
    ctx.lineTo(144, 174);
    ctx.moveTo(136, 168);
    ctx.lineTo(144, 174);
    ctx.lineTo(136, 180);
    ctx.moveTo(144, 190);
    ctx.lineTo(92, 190);
    ctx.moveTo(100, 184);
    ctx.lineTo(92, 190);
    ctx.lineTo(100, 196);
    ctx.stroke();
    ctx.fillText('IDA Y VUELTA', 156, 186);

    // 2. Bystander traveler at Window 2 (x:296, y:195, w:132, h:225)
    this.drawPerson(362, 260, '#8A5A44', '#3D5A6C', state.activePropId === 'bystander');
    // Hand holding up 1 finger (one-way cue)
    ctx.fillStyle = '#DFC4A6';
    ctx.strokeStyle = '#1F1B16';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(398, 250, 9, 26, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#23557A';
    ctx.font = '700 11px -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('→ SEVILLA', 362, 212);

    // 3. Arched Ticket Booth & Clerk (Taquillera)
    ctx.fillStyle = '#E6DEC9';
    ctx.strokeStyle = '#2C261F';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(475, 58, 250, 260, [110, 110, 0, 0]);
    ctx.fill();
    ctx.stroke();

    // Brass glass arch window
    ctx.fillStyle = 'rgba(218, 234, 244, 0.45)';
    ctx.beginPath();
    ctx.roundRect(496, 82, 208, 170, [96, 96, 4, 4]);
    ctx.fill();
    ctx.strokeStyle = '#A67C37';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Taquillera behind window
    this.drawPerson(600, 178, '#2C261F', '#23557A', false);

    // Causal Gesture Animation on mistakes or success!
    if (state.activeGesture === 'folder') {
      // Clerk holds up a beige office folder ("carpeta")!
      ctx.fillStyle = '#D8B982';
      ctx.strokeStyle = '#1F1B16';
      ctx.lineWidth = 2;
      ctx.fillRect(634, 162, 54, 42);
      ctx.strokeRect(634, 162, 54, 42);
      ctx.fillRect(634, 155, 22, 8);
      ctx.strokeRect(634, 155, 22, 8);
      ctx.fillStyle = '#1F1B16';
      ctx.font = '700 10px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('CARPETA', 661, 187);
    } else if (state.stageSolved) {
      // Clerk slides out stamped blue Toledo ticket
      ctx.fillStyle = '#23557A';
      ctx.strokeStyle = '#1F1B16';
      ctx.lineWidth = 2;
      ctx.fillRect(566, 238, 72, 34);
      ctx.strokeRect(566, 238, 72, 34);
      ctx.fillStyle = '#FCF9F2';
      ctx.font = '700 10px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('TOLEDO ⇄', 602, 259);
    }

    // Wooden desk counter & props (x:515, y:235, w:175, h:92)
    ctx.fillStyle = '#8C5E3C';
    ctx.strokeStyle = '#1F1B16';
    ctx.lineWidth = 2;
    ctx.fillRect(462, 252, 276, 76);
    ctx.strokeRect(462, 252, 276, 76);

    // Blue ticket stack ("billetes") on left of desk
    ctx.fillStyle = '#23557A';
    ctx.fillRect(524, 266, 52, 28);
    ctx.strokeRect(524, 266, 52, 28);
    ctx.fillStyle = '#FCF9F2';
    ctx.font = '700 9px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('BILLETE', 550, 284);

    // Manila folder ("carpeta") on right of desk
    ctx.fillStyle = '#D8B982';
    ctx.fillRect(616, 264, 62, 36);
    ctx.strokeRect(616, 264, 62, 36);
    ctx.fillStyle = '#1F1B16';
    ctx.fillText('CARPETA', 647, 286);

    // 4. Player's Pocket Travel Slip (x:730, y:280, w:175, h:130)
    ctx.save();
    ctx.translate(816, 344);
    ctx.rotate(-0.04);
    ctx.fillStyle = '#FBF6E8';
    ctx.strokeStyle = '#1F1B16';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-82, -58, 164, 116, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#C45B3B';
    ctx.font = '700 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('TOLEDO', 0, -24);

    // Big two-way loop icon on player's own slip
    ctx.strokeStyle = '#2E5E4E';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-36, 0);
    ctx.lineTo(36, 0);
    ctx.moveTo(28, -6);
    ctx.lineTo(36, 0);
    ctx.lineTo(28, 6);
    ctx.moveTo(36, 16);
    ctx.lineTo(-36, 16);
    ctx.moveTo(-28, 10);
    ctx.lineTo(-36, 16);
    ctx.lineTo(-28, 22);
    ctx.stroke();

    ctx.fillStyle = '#574E44';
    ctx.font = '600 11px Georgia, serif';
    ctx.fillText('14:35  ·  19:10', 0, 42);
    ctx.restore();
  }

  /* ===================== SCENE 2: ATOCHA DEPARTURE BOARD ===================== */
  private drawAtochaBoard(state: SceneRenderState): void {
    const ctx = this.ctx;
    ctx.fillStyle = '#F1EAE0';
    ctx.fillRect(0, 0, SCENE_W, 330);
    ctx.fillStyle = '#DCD2C1';
    ctx.fillRect(0, 330, SCENE_W, 140);

    // Vaulted iron ribs in background
    ctx.strokeStyle = 'rgba(44, 38, 31, 0.12)';
    ctx.lineWidth = 4;
    for (const cx of [220, 480, 740]) {
      ctx.beginPath();
      ctx.arc(cx, 330, 310, Math.PI, 0);
      ctx.stroke();
    }

    // 1. Split-flap Departure Board (x:110, y:52, w:440, h:172)
    ctx.fillStyle = '#20242A';
    ctx.strokeStyle = '#1F1B16';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(110, 52, 440, 172, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#C28B2C';
    ctx.font = '700 12px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText('TABLERO DE SALIDAS  ·  14:15', 132, 78);

    const rows = [
      ['14:20', 'SEVILLA', 'ANDÉN 2', false],
      ['14:35', 'TOLEDO', 'ANDÉN 4', true],
      ['15:00', 'CÓRDOBA', 'ANDÉN 7', state.activeGesture === 'platform7'],
    ] as const;

    rows.forEach(([time, city, plat, hi], idx) => {
      const ry = 96 + idx * 38;
      ctx.fillStyle = hi ? '#2D3A46' : '#2A2F36';
      ctx.fillRect(128, ry, 404, 30);
      ctx.fillStyle = hi ? '#F6D88C' : '#EFE8D8';
      ctx.font = '700 14px ui-monospace, Menlo, monospace';
      ctx.fillText(time, 140, ry + 20);
      ctx.fillText(city, 224, ry + 20);
      ctx.textAlign = 'right';
      ctx.fillText(plat, 520, ry + 20);
      ctx.textAlign = 'left';
    });

    // 2. Overhead Directional Sign (x:590, y:66, w:295, h:98)
    ctx.fillStyle = '#23557A';
    ctx.strokeStyle = '#1F1B16';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(590, 66, 295, 98, 5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FCF9F2';
    ctx.font = '700 13px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText('←  ANDENES 5–8', 610, 104);
    ctx.fillStyle = '#C6DCEB';
    ctx.font = '600 11px Georgia, serif';
    ctx.fillText('IZQUIERDA', 636, 122);

    ctx.fillStyle = '#FCF9F2';
    ctx.font = '700 13px Georgia, serif';
    ctx.textAlign = 'right';
    ctx.fillText('ANDENES 1–4  →', 866, 104);
    ctx.fillStyle = '#F6D88C';
    ctx.font = '600 11px Georgia, serif';
    ctx.fillText('DERECHA', 842, 122);

    // 3. Priority Bench & Sign (x:68, y:280, w:210, h:120)
    ctx.fillStyle = '#8C5E3C';
    ctx.strokeStyle = '#1F1B16';
    ctx.lineWidth = 2;
    ctx.fillRect(78, 342, 186, 18);
    ctx.strokeRect(78, 342, 186, 18);
    ctx.fillRect(92, 360, 10, 32);
    ctx.fillRect(240, 360, 10, 32);

    // Priority placard above bench (visual clue for embarazada!)
    ctx.fillStyle = '#FCF9F2';
    ctx.fillRect(102, 286, 142, 46);
    ctx.strokeRect(102, 286, 142, 46);
    ctx.fillStyle = '#23557A';
    ctx.font = '700 10px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('ASIENTO RESERVADO', 173, 304);
    ctx.fillStyle = '#C45B3B';
    ctx.fillText('EMBARAZADAS', 173, 322);

    // Station Guard (Revisor) in center
    this.drawPerson(485, 290, '#1F1B16', '#23557A', false);
    // Conductor cap
    ctx.fillStyle = '#1A3E59';
    ctx.fillRect(465, 250, 40, 10);
    ctx.fillStyle = '#C28B2C';
    ctx.fillRect(475, 257, 20, 3);

    // Causal gesture cue
    if (state.activeGesture === 'bench') {
      ctx.strokeStyle = '#C45B3B';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(455, 310);
      ctx.lineTo(295, 338);
      ctx.stroke();
    } else if (state.activeGesture === 'point-left') {
      ctx.strokeStyle = '#C45B3B';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(460, 290);
      ctx.lineTo(395, 290);
      ctx.stroke();
    } else if (state.stageSolved) {
      ctx.strokeStyle = '#2E5E4E';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(515, 290);
      ctx.lineTo(590, 290);
      ctx.stroke();
    }

    // 4. Toledo Ticket Stub (x:680, y:292, w:205, h:112)
    ctx.fillStyle = '#23557A';
    ctx.strokeStyle = '#1F1B16';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(686, 300, 192, 94, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FCF9F2';
    ctx.font = '700 14px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('MADRID → TOLEDO', 782, 336);
    ctx.fillStyle = '#F6D88C';
    ctx.font = '600 12px ui-monospace, Menlo, monospace';
    ctx.fillText('SALIDA 14:35', 782, 366);
  }

  /* ===================== SCENE 3: CAFÉ DEL BARRIO ===================== */
  private drawCafe(state: SceneRenderState): void {
    const ctx = this.ctx;
    ctx.fillStyle = '#F2E7D8';
    ctx.fillRect(0, 0, SCENE_W, 320);
    ctx.fillStyle = '#D7C3AE';
    ctx.fillRect(0, 320, SCENE_W, 150);

    // Terracotta wainscoting
    ctx.fillStyle = '#C45B3B';
    ctx.fillRect(0, 296, SCENE_W, 24);

    // 1. Café Chalkboard Menu (x:64, y:54, w:310, h:184)
    ctx.fillStyle = '#26302B';
    ctx.strokeStyle = '#7A5236';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(64, 54, 310, 184, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#F4EFE4';
    ctx.font = '700 14px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('CAFÉ EL SOL', 219, 82);

    ctx.textAlign = 'left';
    ctx.font = '600 12px Georgia, serif';
    ctx.fillText('Café con leche ............ 2,20 €', 84, 118);
    ctx.fillStyle = '#A8D8B9';
    ctx.fillText('Leche de avena .......... +0,30 €', 84, 148);
    ctx.font = 'italic 11px Georgia, serif';
    ctx.fillText('   (sin lactosa)', 84, 166);
    ctx.fillStyle = '#F4EFE4';
    ctx.font = '600 12px Georgia, serif';
    ctx.fillText('Té verde ...................... 2,00 €', 84, 200);
    ctx.fillText('Tostada con tomate .... 2,80 €', 84, 224);

    // Barista behind counter
    this.drawPerson(540, 166, '#3D2B1F', '#2E5E4E', false);

    // 2. Oak Bar Counter + Cups + Bag + Oat Carton (x:425, y:185, w:245, h:135)
    ctx.fillStyle = '#8A5D3B';
    ctx.strokeStyle = '#1F1B16';
    ctx.lineWidth = 2;
    ctx.fillRect(390, 250, 315, 76);
    ctx.strokeRect(390, 250, 315, 76);

    // Porcelain cup + animated steam ("AQUÍ")
    ctx.fillStyle = '#FCF9F2';
    ctx.beginPath();
    ctx.roundRect(435, 222, 34, 28, [2, 2, 10, 10]);
    ctx.fill();
    ctx.stroke();
    // Rising steam curl
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.lineWidth = 1.6;
    for (let s = 0; s < 2; s++) {
      const sx = 446 + s * 11;
      const sway = Math.sin(state.wallSec * 2.5 + s) * 4;
      ctx.beginPath();
      ctx.moveTo(sx, 218);
      ctx.quadraticCurveTo(sx + sway, 204, sx - sway, 190);
      ctx.stroke();
    }

    // Oat milk carton (olive green with grain mark)
    ctx.fillStyle = '#2E5E4E';
    ctx.strokeStyle = '#1F1B16';
    ctx.lineWidth = 1.8;
    ctx.fillRect(500, 204, 34, 46);
    ctx.strokeRect(500, 204, 34, 46);
    ctx.fillStyle = '#FCF9F2';
    ctx.font = '700 8px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('AVENA', 517, 232);

    // Dairy cow milk jug (highlights on 'dairy' mistake!)
    ctx.fillStyle = state.activeGesture === 'dairy' ? '#FADBD8' : '#FFFFFF';
    ctx.fillRect(552, 212, 30, 38);
    ctx.strokeRect(552, 212, 30, 38);
    ctx.fillStyle = '#1F1B16';
    ctx.fillText('VACA', 567, 234);

    // Kraft takeaway bag ("PARA LLEVAR")
    ctx.fillStyle = '#C89F6C';
    ctx.fillRect(606, 206, 46, 44);
    ctx.strokeRect(606, 206, 46, 44);
    ctx.fillStyle = '#1F1B16';
    ctx.font = '700 8px sans-serif';
    ctx.fillText('LLEVAR', 629, 232);

    // 3. Concert Flyer on right wall (x:720, y:62, w:175, h:125) — clarifies "asistir = attend"
    ctx.fillStyle = '#FCF6E6';
    ctx.strokeStyle = '#1F1B16';
    ctx.lineWidth = 1.8;
    ctx.fillRect(720, 62, 175, 125);
    ctx.strokeRect(720, 62, 175, 125);
    ctx.fillStyle = '#23557A';
    ctx.fillRect(720, 62, 175, 26);
    ctx.fillStyle = '#FCF9F2';
    ctx.font = '700 11px Georgia, serif';
    ctx.fillText('CONCIERTO · 20:00', 807, 79);
    ctx.fillStyle = '#1F1B16';
    ctx.font = '600 11px Georgia, serif';
    ctx.fillText('Ven a ASISTIR', 807, 118);
    ctx.fillText('en la Plaza Mayor', 807, 138);
    ctx.fillStyle = '#C45B3B';
    ctx.font = '700 16px Georgia, serif';
    ctx.fillText('♪   ♫', 807, 168);

    // 4. Friend's Napkin Sketch (x:705, y:268, w:196, h:142)
    ctx.save();
    ctx.translate(803, 338);
    ctx.rotate(0.03);
    ctx.fillStyle = '#FFFDF7';
    ctx.strokeStyle = '#1F1B16';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-94, -66, 188, 132, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#C45B3B';
    ctx.font = '700 12px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('SIN LACTOSA', 0, -34);

    // Crossed-out milk drop icon
    ctx.fillStyle = '#E2DDD3';
    ctx.beginPath();
    ctx.arc(-44, 6, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#C45B3B';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-56, -6);
    ctx.lineTo(-32, 18);
    ctx.stroke();

    // Door arrow (to-go icon)
    ctx.strokeStyle = '#2E5E4E';
    ctx.strokeRect(20, -10, 24, 32);
    ctx.beginPath();
    ctx.moveTo(48, 6);
    ctx.lineTo(68, 6);
    ctx.moveTo(62, 0);
    ctx.lineTo(68, 6);
    ctx.lineTo(62, 12);
    ctx.stroke();

    ctx.fillStyle = '#574E44';
    ctx.font = '600 11px Georgia, serif';
    ctx.fillText('PARA LLEVAR', 0, 46);
    ctx.restore();
  }

  /* ===================== SCENE 4: LOST & FOUND ===================== */
  private drawLostFound(state: SceneRenderState): void {
    const ctx = this.ctx;
    ctx.fillStyle = '#EFE9DD';
    ctx.fillRect(0, 0, SCENE_W, 330);
    ctx.fillStyle = '#D9CEBC';
    ctx.fillRect(0, 330, SCENE_W, 140);

    // 1. Wall Calendar (x:68, y:62, w:175, h:155)
    ctx.fillStyle = '#FCF9F2';
    ctx.strokeStyle = '#1F1B16';
    ctx.lineWidth = 2;
    ctx.fillRect(68, 62, 175, 155);
    ctx.strokeRect(68, 62, 175, 155);
    ctx.fillStyle = '#C45B3B';
    ctx.fillRect(68, 62, 175, 32);
    ctx.fillStyle = '#FCF9F2';
    ctx.font = '700 12px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('REGISTRO DIARIO', 155, 82);

    ctx.fillStyle = '#1F1B16';
    ctx.font = '700 13px Georgia, serif';
    ctx.fillText('AYER · 20:40', 155, 132);
    // Red hand-drawn circle around AYER
    ctx.strokeStyle = '#C45B3B';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(155, 128, 64, 18, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#6E6458';
    ctx.font = '600 11px Georgia, serif';
    ctx.fillText('HOY · 09:30', 155, 180);

    // 2. Oak Storage Shelf with 3 Items (x:282, y:58, w:390, h:195)
    ctx.fillStyle = '#8B6240';
    ctx.strokeStyle = '#1F1B16';
    ctx.lineWidth = 2.2;
    ctx.fillRect(282, 58, 390, 195);
    ctx.strokeRect(282, 58, 390, 195);

    ctx.fillStyle = '#5F4128';
    ctx.fillRect(294, 70, 366, 170);
    // Shelf divider
    ctx.fillStyle = '#8B6240';
    ctx.fillRect(294, 158, 366, 10);

    // #12 Red Suitcase
    ctx.fillStyle = '#B84233';
    ctx.strokeStyle = '#1F1B16';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(318, 92, 78, 62, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FCF9F2';
    ctx.font = '700 10px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('#12 · 09:15', 357, 130);

    // #19 Dark Green Backpack + visible Notebook corner!
    ctx.fillStyle = '#2E5E4E';
    ctx.beginPath();
    ctx.roundRect(442, 84, 70, 72, 14);
    ctx.fill();
    ctx.stroke();
    // Cream spiral notebook sticking out the top pocket
    ctx.fillStyle = '#FCF6E6';
    ctx.fillRect(468, 72, 30, 26);
    ctx.strokeRect(468, 72, 30, 26);
    ctx.fillStyle = '#FCF9F2';
    ctx.fillText('#19 · 20:40', 477, 136);

    // #24 Black Umbrella
    ctx.fillStyle = '#2B2F36';
    ctx.fillRect(574, 86, 12, 68);
    ctx.strokeRect(574, 86, 12, 68);
    ctx.fillStyle = '#FCF9F2';
    ctx.fillText('#24', 580, 148);

    // Clerk & Counter + Open Ledger (x:410, y:280, w:225, h:112)
    this.drawPerson(328, 290, '#4A3628', '#526A5C', false);
    ctx.fillStyle = '#8C5E3C';
    ctx.strokeStyle = '#1F1B16';
    ctx.fillRect(265, 314, 410, 82);
    ctx.strokeRect(265, 314, 410, 82);

    // Open Ledger Book
    ctx.fillStyle = '#FBF6E8';
    ctx.fillRect(422, 292, 198, 86);
    ctx.strokeRect(422, 292, 198, 86);
    ctx.beginPath();
    ctx.moveTo(521, 292);
    ctx.lineTo(521, 378);
    ctx.stroke();
    ctx.fillStyle = '#1F1B16';
    ctx.font = '700 10px Georgia, serif';
    ctx.fillText('REGISTRO', 471, 314);
    ctx.font = '600 9.5px Georgia, serif';
    ctx.fillText('#19 Mochila', 570, 326);
    ctx.fillText('20:40 · ayer', 570, 344);

    if (state.activeGesture === 'suitcase') {
      ctx.fillStyle = '#B84233';
      ctx.fillRect(344, 254, 52, 40);
      ctx.strokeRect(344, 254, 52, 40);
    } else if (state.activeGesture === 'soup') {
      ctx.fillStyle = '#E3A857';
      ctx.beginPath();
      ctx.arc(366, 286, 16, 0, Math.PI);
      ctx.fill();
      ctx.stroke();
    }

    // 4. Memory Sketch (x:710, y:256, w:185, h:148)
    ctx.fillStyle = '#FFFDF7';
    ctx.strokeStyle = '#1F1B16';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(710, 256, 185, 148, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#2E5E4E';
    ctx.beginPath();
    ctx.roundRect(736, 286, 52, 62, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FCF6E6';
    ctx.fillRect(812, 292, 46, 54);
    ctx.strokeRect(812, 292, 46, 54);
    ctx.fillStyle = '#1F1B16';
    ctx.font = '700 11px Georgia, serif';
    ctx.fillText('MOCHILA + CUADERNO', 802, 382);
  }

  /* ===================== SCENE 5: PLAZA MAYOR AT SUNSET ===================== */
  private drawPlaza(state: SceneRenderState): void {
    const ctx = this.ctx;
    // Warm golden-hour Madrid sky
    const sky = ctx.createLinearGradient(0, 0, 0, 250);
    sky.addColorStop(0, '#5A84A2');
    sky.addColorStop(0.65, '#E4B98C');
    sky.addColorStop(1, '#F3D6B1');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, SCENE_W, 255);

    // Cobblestone plaza ground
    ctx.fillStyle = '#DDD0BC';
    ctx.fillRect(0, 255, SCENE_W, 215);

    // Historic terracotta Plaza Mayor facade & arcades
    ctx.fillStyle = '#B85A3F';
    ctx.fillRect(0, 126, SCENE_W, 130);
    ctx.fillStyle = '#2B241E';
    for (let x = 34; x < SCENE_W; x += 68) {
      ctx.beginPath();
      ctx.roundRect(x, 198, 40, 58, [20, 20, 0, 0]);
      ctx.fill();
    }

    // 1. Clock Tower (x:412, y:44, w:136, h:148) showing 17:20!
    ctx.fillStyle = '#C9684B';
    ctx.strokeStyle = '#1F1B16';
    ctx.lineWidth = 2;
    ctx.fillRect(424, 50, 112, 140);
    ctx.strokeRect(424, 50, 112, 140);

    // Clock face
    ctx.fillStyle = '#FCF9F2';
    ctx.beginPath();
    ctx.arc(480, 112, 36, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Hour hand (5:20 -> ~160° from 12) & Minute hand (:20 -> 120° from 12)
    ctx.strokeStyle = '#1F1B16';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(480, 112);
    ctx.lineTo(480 + Math.cos(((160 - 90) * Math.PI) / 180) * 18, 112 + Math.sin(((160 - 90) * Math.PI) / 180) * 18);
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(480, 112);
    ctx.lineTo(480 + Math.cos(((120 - 90) * Math.PI) / 180) * 26, 112 + Math.sin(((120 - 90) * Math.PI) / 180) * 26);
    ctx.stroke();

    ctx.fillStyle = '#FCF9F2';
    ctx.font = '700 12px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('17:20', 480, 174);

    // Flower stand on the far left (distractor)
    ctx.fillStyle = '#8C5E3C';
    ctx.fillRect(68, 178, 128, 76);
    ctx.fillStyle = '#D96B52';
    for (const fx of [88, 112, 136, 160]) {
      ctx.beginPath();
      ctx.arc(fx, 194, 9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#FCF9F2';
    ctx.font = '700 10px Georgia, serif';
    ctx.fillText('FLORES', 132, 232);

    // 2. Central Stone Fountain (x:375, y:228, w:210, h:150)
    ctx.fillStyle = '#C9C0B1';
    ctx.strokeStyle = '#1F1B16';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(480, 322, 92, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#6AA3B8';
    ctx.beginPath();
    ctx.ellipse(480, 320, 78, 24, 0, 0, Math.PI * 2);
    ctx.fill();

    // Animated water arcs
    ctx.strokeStyle = '#E8F6FA';
    ctx.lineWidth = 2;
    const ripple = Math.sin(state.wallSec * 3.5) * 3;
    ctx.beginPath();
    ctx.moveTo(480, 266);
    ctx.quadraticCurveTo(445, 256 + ripple, 434, 316);
    ctx.moveTo(480, 266);
    ctx.quadraticCurveTo(515, 256 - ripple, 526, 316);
    ctx.stroke();

    // 3. Cobalt-Blue Kiosk directly facing the fountain (x:684, y:120, w:205, h:170)
    ctx.fillStyle = '#23557A';
    ctx.strokeStyle = '#1F1B16';
    ctx.lineWidth = 2.2;
    ctx.fillRect(700, 146, 172, 134);
    ctx.strokeRect(700, 146, 172, 134);

    // Awning
    ctx.fillStyle = '#FCF9F2';
    ctx.fillRect(692, 132, 188, 24);
    ctx.strokeRect(692, 132, 188, 24);
    ctx.fillStyle = '#23557A';
    ctx.font = '700 12px Georgia, serif';
    ctx.fillText('QUIOSCO', 786, 148);

    // Neighbor standing near fountain
    this.drawPerson(632, 314, '#5A4A3E', '#7A634E', false);

    // 4. Friend's Handwritten Postcard (x:66, y:266, w:222, h:145)
    ctx.save();
    ctx.translate(177, 338);
    ctx.rotate(-0.03);
    ctx.fillStyle = '#FFFBF0';
    ctx.strokeStyle = '#1F1B16';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-106, -68, 212, 136, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#23557A';
    ctx.fillRect(62, -56, 32, 26);
    ctx.fillStyle = '#1F1B16';
    ctx.font = 'italic 11.5px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText('Nos vimos ayer en el café.', -92, -32);
    ctx.fillText('Hoy te espero a las 5:30', -92, -8);
    ctx.fillText('en el quiosco azul,', -92, 16);
    ctx.fillText('enfrente de la fuente.', -92, 40);
    ctx.restore();
  }

  private drawPerson(cx: number, cy: number, hairCol: string, coatCol: string, highlighted: boolean): void {
    const ctx = this.ctx;
    ctx.save();
    // Shoulders / coat
    ctx.fillStyle = coatCol;
    ctx.strokeStyle = highlighted ? '#C45B3B' : '#1F1B16';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(cx - 28, cy + 20, 56, 76, [22, 22, 4, 4]);
    ctx.fill();
    ctx.stroke();

    // Head
    ctx.fillStyle = '#E8CCB0';
    ctx.beginPath();
    ctx.arc(cx, cy, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Hair cap
    ctx.fillStyle = hairCol;
    ctx.beginPath();
    ctx.arc(cx, cy - 4, 20, Math.PI, 0);
    ctx.fill();
    ctx.restore();
  }
}
