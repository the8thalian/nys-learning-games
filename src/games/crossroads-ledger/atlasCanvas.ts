import { drawImageCover, getArtImage } from '../../shell/artLoader';
import { CrossroadsChapter, MapNode, PolicyChoice } from './data';

export const ATLAS_W = 960;
export const ATLAS_H = 540;

export interface AtlasRenderState {
  chapter: CrossroadsChapter;
  chosenPolicy: PolicyChoice | null;
  hoveredNodeId: string | null;
  selectedNodeId: string | null;
  inspectedNodeIds: Set<string>;
  wallSec: number;
}

export class HistoricalAtlasRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;

  private scale = 1;
  private offX = 0;
  private offY = 0;
  private cssW = ATLAS_W;
  private cssH = ATLAS_H;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D canvas context unavailable');
    this.ctx = ctx;
  }

  public hitTestNode(clientX: number, clientY: number, chapter: CrossroadsChapter): MapNode | null {
    const rect = this.canvas.getBoundingClientRect();
    const lx = (clientX - rect.left - this.offX) / this.scale;
    const ly = (clientY - rect.top - this.offY) / this.scale;
    for (let i = chapter.nodes.length - 1; i >= 0; i--) {
      const n = chapter.nodes[i];
      if (Math.hypot(lx - n.x, ly - n.y) <= (n.isHub ? 42 : 34)) {
        return n;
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

    this.scale = Math.min(this.cssW / ATLAS_W, this.cssH / ATLAS_H);
    this.offX = (this.cssW - ATLAS_W * this.scale) * 0.5;
    this.offY = (this.cssH - ATLAS_H * this.scale) * 0.5;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  public render(state: AtlasRenderState): void {
    this.syncSize();
    const ctx = this.ctx;

    ctx.fillStyle = '#E6DEC9';
    ctx.fillRect(0, 0, this.cssW, this.cssH);

    ctx.save();
    ctx.translate(this.offX, this.offY);
    ctx.scale(this.scale, this.scale);

    ctx.beginPath();
    ctx.rect(0, 0, ATLAS_W, ATLAS_H);
    ctx.clip();

    // 1. Hand-painted historical atlas illustration
    const art = getArtImage(state.chapter.artPath);
    if (art.loaded) {
      drawImageCover(ctx, art.img, 0, 0, ATLAS_W, ATLAS_H);
    } else {
      ctx.fillStyle = '#EAE1CC';
      ctx.fillRect(0, 0, ATLAS_W, ATLAS_H);
    }

    // 2. Era-specific live trade routes, wind currents, caravans, dhows, trains, and policy consequences
    if (state.chapter.mapStyle === 'silk') {
      this.drawSilkRoadOverlay(state);
    } else if (state.chapter.mapStyle === 'monsoon') {
      this.drawMonsoonOverlay(state);
    } else {
      this.drawIndustrialOverlay(state);
    }

    // 3. Clickable brass/wax landmarks & scout labels
    this.drawLandmarks(state);

    // 4. Engraved cartouche & subtle warm frame
    this.drawCartouche(state.chapter);
    this.drawFrameVignette();

    ctx.restore();
  }

  /* ===================== ERA 1: SILK ROAD OVERLAY ===================== */
  private drawSilkRoadOverlay(state: AtlasRenderState): void {
    const ctx = this.ctx;
    const outcome = state.chosenPolicy?.mapOutcome ?? null;

    // Main Silk Road corridor (Chang'an -> Kashgar -> Samarkand -> Baghdad)
    const mainRoute = [
      { x: 880, y: 280 },
      { x: 760, y: 268 },
      { x: 665, y: 235 },
      { x: 545, y: 286 },
      { x: 438, y: 278 },
      { x: 295, y: 318 },
      { x: 150, y: 365 },
    ];
    // Northern Steppe bypass (Kashgar -> Steppe -> Baghdad)
    const steppeRoute = [
      { x: 665, y: 235 },
      { x: 525, y: 175 },
      { x: 350, y: 162 },
      { x: 215, y: 235 },
      { x: 150, y: 365 },
    ];

    this.strokeRoute(
      mainRoute,
      outcome === 'thrive' ? '#25604D' : outcome === 'stall' ? '#B9462A' : '#8C3E24',
      outcome === 'thrive' ? 3.4 : 2.6,
      outcome === 'reroute' ? [7, 7] : []
    );

    this.strokeRoute(
      steppeRoute,
      outcome === 'reroute' ? '#C45B3B' : 'rgba(92, 68, 42, 0.5)',
      outcome === 'reroute' ? 3.2 : 1.7,
      outcome === 'reroute' ? [] : [5, 6]
    );

    // Animated Silk Caravans with warm lantern aura
    const caravanCount = outcome === 'thrive' ? 5 : outcome === 'stall' ? 2 : 3;
    const activePath = outcome === 'reroute' ? steppeRoute : mainRoute;
    const speed = outcome === 'stall' ? 0.012 : outcome === 'thrive' ? 0.068 : 0.044;

    for (let i = 0; i < caravanCount; i++) {
      const t = (state.wallSec * speed + i / caravanCount) % 1;
      const pt = this.samplePolyline(activePath, t);
      this.drawCaravanMarker(pt.x, pt.y, outcome === 'thrive');
    }

    // Bandit raid smoke wisps near Kashgar pass when road patrols are disbanded
    if (outcome === 'stall') {
      for (let i = 0; i < 4; i++) {
        const rise = (state.wallSec * 16 + i * 11) % 36;
        ctx.fillStyle = `rgba(52, 42, 34, ${(0.42 - rise / 95).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(625 + Math.sin(state.wallSec * 2 + i) * 6, 245 - rise, 5 + rise * 0.25, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  /* ===================== ERA 2: INDIAN OCEAN / MALACCA OVERLAY ===================== */
  private drawMonsoonOverlay(state: AtlasRenderState): void {
    const ctx = this.ctx;
    const isCalicut = state.chapter.id === 2;
    const outcome = state.chosenPolicy?.mapOutcome ?? null;

    // Animated translucent Monsoon Wind Ribbons sweeping across open waters
    const windDir = outcome === 'thrive' ? -1 : 1;
    ctx.save();
    for (let i = 0; i < 6; i++) {
      const baseY = 175 + i * 54;
      const shift = ((state.wallSec * 36 * windDir + i * 110) % 280 + 280) % 280;
      const sx = (isCalicut ? 190 : 120) + shift * 2.1;
      ctx.strokeStyle = outcome === 'stall' ? 'rgba(184, 70, 44, 0.42)' : 'rgba(255, 250, 236, 0.48)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx, baseY);
      ctx.bezierCurveTo(sx + 32, baseY - 12, sx + 68, baseY + 12, sx + 102, baseY - 4);
      ctx.stroke();
    }
    ctx.restore();

    const routes = isCalicut
      ? [
          [
            { x: 548, y: 342 },
            { x: 400, y: 245 },
            { x: 268, y: 120 },
          ],
          [
            { x: 548, y: 342 },
            { x: 350, y: 355 },
            { x: 145, y: 318 },
          ],
          [
            { x: 548, y: 342 },
            { x: 645, y: 430 },
            { x: 882, y: 455 },
          ],
        ]
      : [
          [
            { x: 105, y: 235 },
            { x: 295, y: 255 },
            { x: 452, y: 325 },
          ],
          [
            { x: 452, y: 325 },
            { x: 575, y: 215 },
            { x: 645, y: 80 },
          ],
          [
            { x: 452, y: 325 },
            { x: 635, y: 435 },
            { x: 842, y: 405 },
          ],
        ];

    const routeColor = outcome === 'thrive' ? '#F6E8C3' : outcome === 'stall' ? '#E37A5B' : '#FFF7E2';
    for (const r of routes) {
      this.strokeRoute(r, 'rgba(24, 42, 58, 0.45)', 4.2, [8, 7]);
      this.strokeRoute(r, routeColor, 2.2, [8, 7]);
    }

    // Animated lateen dhows sailing smoothly along the sea lanes
    const speed = outcome === 'stall' ? 0.015 : outcome === 'thrive' ? 0.075 : 0.048;
    routes.forEach((r, idx) => {
      const t = (state.wallSec * speed + idx * 0.34) % 1;
      const pt = this.samplePolyline(r, t);
      this.drawDhowMarker(pt.x, pt.y, state.wallSec, outcome === 'stall');
    });
  }

  /* ===================== ERA 3: INDUSTRIAL ENGLAND OVERLAY ===================== */
  private drawIndustrialOverlay(state: AtlasRenderState): void {
    const ctx = this.ctx;
    const isCoal = state.chapter.id === 4;
    const outcome = state.chosenPolicy?.mapOutcome ?? null;

    if (isCoal) {
      // Bridgewater Canal (Worsley -> Manchester)
      const canal = [
        { x: 322, y: 205 },
        { x: 418, y: 268 },
        { x: 525, y: 325 },
      ];
      this.strokeRoute(canal, outcome === 'thrive' ? '#2A7AA6' : '#9B8765', 5.5, []);
      this.strokeRoute(canal, 'rgba(255,255,255,0.45)', 1.5, [6, 8]);

      // Liverpool - Manchester - Leeds Steam Railway
      const rail = [
        { x: 185, y: 345 },
        { x: 350, y: 318 },
        { x: 525, y: 325 },
        { x: 655, y: 282 },
        { x: 785, y: 270 },
      ];
      this.drawRailTrack(rail, outcome === 'thrive');

      if (outcome !== 'stall') {
        const speed = outcome === 'thrive' ? 0.088 : 0.045;
        const count = outcome === 'thrive' ? 3 : 1;
        for (let i = 0; i < count; i++) {
          const pt = this.samplePolyline(rail, (state.wallSec * speed + i / count) % 1);
          this.drawSteamTrainMarker(pt.x, pt.y, state.wallSec);
        }
      }
    } else {
      // Chapter 5: Clean upland water mains (Reservoir -> Mills -> Tenements)
      const waterMain = [
        { x: 560, y: 118 },
        { x: 515, y: 222 },
        { x: 480, y: 320 },
        { x: 625, y: 372 },
        { x: 765, y: 410 },
      ];
      this.strokeRoute(
        waterMain,
        outcome === 'thrive' ? '#2A85B5' : 'rgba(130, 118, 98, 0.55)',
        outcome === 'thrive' ? 4.4 : 2.2,
        outcome === 'thrive' ? [] : [6, 6]
      );

      // Export Rail Spur
      const rail = [
        { x: 480, y: 320 },
        { x: 600, y: 295 },
        { x: 695, y: 270 },
      ];
      this.drawRailTrack(rail, outcome === 'thrive');
      if (outcome !== 'stall') {
        const pt = this.samplePolyline(rail, (state.wallSec * 0.075) % 1);
        this.drawSteamTrainMarker(pt.x, pt.y, state.wallSec);
      }
    }

    // Thick creeping coal soot over Manchester/tenements on peat burning or stalled reform
    if (outcome === 'reroute' || outcome === 'stall') {
      const sootX = isCoal ? 525 : 730;
      const sootY = isCoal ? 320 : 390;
      const g = ctx.createRadialGradient(sootX, sootY, 16, sootX, sootY, 145);
      g.addColorStop(0, 'rgba(34, 30, 26, 0.52)');
      g.addColorStop(1, 'rgba(34, 30, 26, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(sootX + Math.sin(state.wallSec) * 6, sootY, 145, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /* ===================== MAP MARKERS & LANDMARKS ===================== */
  private strokeRoute(pts: Array<{ x: number; y: number }>, color: string, width: number, dash: number[]): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.setLineDash(dash);
    ctx.beginPath();
    pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.stroke();
    ctx.restore();
  }

  private drawRailTrack(pts: Array<{ x: number; y: number }>, upgraded: boolean): void {
    this.strokeRoute(pts, 'rgba(255, 248, 236, 0.55)', upgraded ? 6.5 : 5, []);
    this.strokeRoute(pts, upgraded ? '#264E43' : '#3A322B', upgraded ? 3.2 : 2.3, []);
    this.strokeRoute(pts, '#FAF4E6', 1.4, [4, 7]);
  }

  private samplePolyline(pts: Array<{ x: number; y: number }>, t: number): { x: number; y: number } {
    const segs = pts.length - 1;
    const scaled = Math.max(0, Math.min(segs - 0.0001, t * segs));
    const idx = Math.floor(scaled);
    const f = scaled - idx;
    const a = pts[idx];
    const b = pts[idx + 1];
    return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
  }

  private drawCaravanMarker(x: number, y: number, thriving: boolean): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = 'rgba(255, 247, 230, 0.92)';
    ctx.strokeStyle = thriving ? '#1E5B48' : '#7D3B22';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Miniature camel silhouette
    ctx.fillStyle = '#5C3A21';
    ctx.beginPath();
    ctx.ellipse(-2, 1, 4.2, 2.3, 0, 0, Math.PI * 2);
    ctx.arc(3.5, -2, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawDhowMarker(x: number, y: number, wallSec: number, rough: boolean): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rough ? Math.sin(wallSec * 7 + x) * 0.25 : Math.sin(wallSec * 2 + x) * 0.06);

    ctx.fillStyle = 'rgba(251, 247, 236, 0.94)';
    ctx.strokeStyle = '#1E3C52';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Lateen sail + wooden hull
    ctx.fillStyle = '#5C3A22';
    ctx.beginPath();
    ctx.moveTo(-6, 3);
    ctx.lineTo(6, 3);
    ctx.lineTo(4, 6);
    ctx.lineTo(-4, 6);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#C45B3B';
    ctx.beginPath();
    ctx.moveTo(-3, 2);
    ctx.lineTo(4, -6);
    ctx.lineTo(4, 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  private drawSteamTrainMarker(x: number, y: number, wallSec: number): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(x, y);

    // Rising white steam puffs
    for (let i = 0; i < 3; i++) {
      const p = (wallSec * 1.9 + i * 0.33) % 1;
      ctx.fillStyle = `rgba(255, 252, 246, ${(0.75 * (1 - p)).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(-5 - p * 12, -7 - p * 12, 2.5 + p * 4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#2B241E';
    ctx.strokeStyle = '#F7F1E2';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-9, -4, 18, 8, 3);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#C45B3B';
    ctx.fillRect(3, -6, 4, 3);
    ctx.restore();
  }

  private drawLandmarks(state: AtlasRenderState): void {
    const ctx = this.ctx;
    for (const node of state.chapter.nodes) {
      const hovered = node.id === state.hoveredNodeId;
      const selected = node.id === state.selectedNodeId;
      const seen = state.inspectedNodeIds.has(node.id);

      ctx.save();
      ctx.translate(node.x, node.y);

      // Soft ambient brass halo under hubs or active pins
      if (hovered || selected || node.isHub) {
        ctx.strokeStyle = selected ? '#C45B3B' : hovered ? '#23557A' : 'rgba(251, 248, 241, 0.85)';
        ctx.lineWidth = selected ? 2.6 : 2;
        ctx.beginPath();
        ctx.arc(0, 0, node.isHub ? 20 : 15, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Tactile wax-and-brass cartographer medallion
      ctx.shadowColor = 'rgba(24, 18, 12, 0.38)';
      ctx.shadowBlur = 8;
      ctx.shadowOffsetY = 2;

      ctx.fillStyle = node.isHub ? '#23557A' : '#FCF8EE';
      ctx.strokeStyle = node.isHub ? '#FBF7EC' : '#2A221B';
      ctx.lineWidth = node.isHub ? 2.4 : 2;
      ctx.beginPath();
      ctx.arc(0, 0, node.isHub ? 12 : 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.shadowColor = 'transparent';

      // Inner jewel dot
      ctx.fillStyle = node.isHub ? '#F4D58D' : node.kind === 'oasis' ? '#2E5E4E' : '#C45B3B';
      ctx.beginPath();
      ctx.arc(0, 0, node.isHub ? 4.5 : 3.5, 0, Math.PI * 2);
      ctx.fill();

      // Uninspected subtle terracotta seal dot
      if (!seen && !selected) {
        ctx.fillStyle = '#C45B3B';
        ctx.strokeStyle = '#FCF9F2';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(11, -11, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Crisp engraved parchment ribbon label
      ctx.font = node.isHub ? '700 13px Georgia, serif' : '600 12px Georgia, serif';
      const tw = ctx.measureText(node.name).width + 16;
      const labelY = node.y > ATLAS_H - 64 ? -36 : 16;

      ctx.shadowColor = 'rgba(24, 18, 12, 0.25)';
      ctx.shadowBlur = 6;
      ctx.fillStyle = selected ? '#23557A' : 'rgba(252, 248, 240, 0.94)';
      ctx.strokeStyle = selected ? '#FBF7EC' : 'rgba(31, 27, 22, 0.35)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.roundRect(-tw * 0.5, labelY, tw, 22, 4);
      ctx.fill();
      ctx.stroke();
      ctx.shadowColor = 'transparent';

      ctx.fillStyle = selected ? '#FBF7EC' : '#1F1B16';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(node.name, 0, labelY + 11.5);

      ctx.restore();
    }
  }

  private drawCartouche(ch: CrossroadsChapter): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.shadowColor = 'rgba(24, 18, 12, 0.28)';
    ctx.shadowBlur = 10;
    ctx.fillStyle = 'rgba(252, 248, 240, 0.94)';
    ctx.strokeStyle = '#2A221B';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(18, 16, 256, 48, 4);
    ctx.fill();
    ctx.stroke();
    ctx.shadowColor = 'transparent';

    ctx.strokeStyle = 'rgba(42, 34, 27, 0.25)';
    ctx.lineWidth = 1;
    ctx.strokeRect(22, 20, 248, 40);

    ctx.fillStyle = '#1F1B16';
    ctx.font = '700 13.5px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${ch.title} · ${ch.year}`, 32, 38);
    ctx.fillStyle = '#5C5347';
    ctx.font = 'italic 11.5px Georgia, serif';
    ctx.fillText(ch.region, 32, 54);
    ctx.restore();
  }

  private drawFrameVignette(): void {
    const ctx = this.ctx;
    ctx.save();
    const vig = ctx.createRadialGradient(ATLAS_W * 0.5, ATLAS_H * 0.5, 310, ATLAS_W * 0.5, ATLAS_H * 0.5, 580);
    vig.addColorStop(0, 'rgba(38, 26, 14, 0)');
    vig.addColorStop(1, 'rgba(38, 26, 14, 0.16)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, ATLAS_W, ATLAS_H);

    ctx.strokeStyle = 'rgba(31, 27, 22, 0.42)';
    ctx.lineWidth = 2;
    ctx.strokeRect(6, 6, ATLAS_W - 12, ATLAS_H - 12);
    ctx.restore();
  }
}
