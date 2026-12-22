import { CrossroadsChapter, MapNode, PolicyChoice } from './data';

export const ATLAS_W = 960;
export const ATLAS_H = 440;

export interface AtlasRenderState {
  chapter: CrossroadsChapter;
  chosenPolicy: PolicyChoice | null;
  hoveredNodeId: string | null;
  selectedNodeId: string | null;
  inspectedNodeIds: Set<string>;
  wallSec: number;
}

interface GrainSpeck {
  x: number;
  y: number;
  r: number;
  a: number;
}

export class HistoricalAtlasRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private grain: GrainSpeck[] = [];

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

    // Seed deterministic antique linen paper grain
    let s = 4219;
    const rand = () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
    for (let i = 0; i < 240; i++) {
      this.grain.push({
        x: rand() * ATLAS_W,
        y: rand() * ATLAS_H,
        r: 0.6 + rand() * 1.4,
        a: 0.03 + rand() * 0.06,
      });
    }
  }

  public hitTestNode(clientX: number, clientY: number, chapter: CrossroadsChapter): MapNode | null {
    const rect = this.canvas.getBoundingClientRect();
    const lx = (clientX - rect.left - this.offX) / this.scale;
    const ly = (clientY - rect.top - this.offY) / this.scale;
    for (let i = chapter.nodes.length - 1; i >= 0; i--) {
      const n = chapter.nodes[i];
      if (Math.hypot(lx - n.x, ly - n.y) <= (n.isHub ? 36 : 30)) {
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

    if (state.chapter.mapStyle === 'silk') {
      this.drawSilkRoadAtlas(state);
    } else if (state.chapter.mapStyle === 'monsoon') {
      this.drawMonsoonAtlas(state);
    } else {
      this.drawIndustrialAtlas(state);
    }

    this.drawLandmarks(state);
    this.drawCompassRose(76, ATLAS_H - 68);
    this.drawCartouche(state.chapter);
    this.drawParchmentGrainAndFrame();

    ctx.restore();
  }

  /* ===================== ERA 1: SILK ROAD & SAMARKAND (1285) ===================== */
  private drawSilkRoadAtlas(state: AtlasRenderState): void {
    const ctx = this.ctx;
    const outcome = state.chosenPolicy?.mapOutcome ?? null;

    // Warm desert parchment base with sunlit radial wash
    const bg = ctx.createRadialGradient(440, 220, 40, 480, 220, 560);
    bg.addColorStop(0, '#F4ECDA');
    bg.addColorStop(0.65, '#E9DEC4');
    bg.addColorStop(1, '#D8C7A4');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, ATLAS_W, ATLAS_H);

    // Northern Steppe pale sage wash
    ctx.fillStyle = 'rgba(130, 148, 108, 0.16)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(ATLAS_W, 0);
    ctx.lineTo(ATLAS_W, 130);
    ctx.quadraticCurveTo(500, 155, 0, 115);
    ctx.closePath();
    ctx.fill();

    // Taklamakan & Kyzylkum desert dune ridges
    ctx.strokeStyle = 'rgba(154, 116, 66, 0.24)';
    ctx.lineWidth = 1.4;
    const dunes: Array<[number, number, number]> = [
      [250, 315, 54], [320, 345, 48], [520, 330, 58], [690, 345, 66],
      [755, 195, 50], [210, 185, 44], [545, 170, 42],
    ];
    for (const [dx, dy, dw] of dunes) {
      ctx.beginPath();
      ctx.moveTo(dx - dw * 0.5, dy);
      ctx.quadraticCurveTo(dx, dy - 12, dx + dw * 0.5, dy);
      ctx.stroke();
    }

    // Winding Amu Darya & Syr Darya Rivers
    ctx.strokeStyle = '#6C98AE';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(570, 340);
    ctx.bezierCurveTo(510, 290, 460, 240, 360, 185);
    ctx.bezierCurveTo(280, 145, 220, 95, 195, 24);
    ctx.stroke();

    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(620, 210);
    ctx.bezierCurveTo(540, 185, 470, 165, 390, 130);
    ctx.bezierCurveTo(325, 102, 275, 65, 250, 24);
    ctx.stroke();

    // Fertile green oasis river valleys around Samarkand & Kashgar
    for (const [ox, oy, rx, ry] of [[425, 230, 62, 34], [645, 265, 46, 26]]) {
      const og = ctx.createRadialGradient(ox, oy, 6, ox, oy, rx);
      og.addColorStop(0, 'rgba(84, 132, 92, 0.34)');
      og.addColorStop(1, 'rgba(84, 132, 92, 0)');
      ctx.fillStyle = og;
      ctx.beginPath();
      ctx.ellipse(ox, oy, rx, ry, -0.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Hand-inked Pamir & Tian Shan Mountain Ranges!
    const peaks: Array<[number, number, number]> = [
      [560, 200, 24], [588, 190, 30], [616, 198, 22], [665, 205, 26],
      [705, 212, 24], [545, 295, 28], [578, 306, 34], [614, 314, 26],
      [698, 304, 28], [735, 315, 22], [295, 340, 22], [326, 348, 25],
    ];
    for (const [mx, my, mh] of peaks) {
      this.drawMountainPeak(mx, my, mh);
    }

    // Main curved Silk Road trade paths
    const routeMain: Array<[number, number, number, number, number, number]> = [
      [845, 245, 745, 235, 645, 265],
      [645, 265, 535, 245, 425, 230],
      [425, 230, 285, 235, 135, 275],
    ];
    const routeBypass: Array<[number, number, number, number, number, number]> = [
      [645, 265, 565, 140, 445, 92],
      [445, 92, 270, 125, 135, 275],
    ];

    // Draw northern bypass track (lights terracotta if over-taxed!)
    for (const [x0, y0, cx, cy, x1, y1] of routeBypass) {
      ctx.save();
      ctx.strokeStyle = outcome === 'reroute' ? '#C45B3B' : 'rgba(92, 83, 71, 0.25)';
      ctx.lineWidth = outcome === 'reroute' ? 3 : 1.5;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(cx, cy, x1, y1);
      ctx.stroke();
      ctx.restore();
    }

    // Draw primary Silk Road through Samarkand
    for (const [x0, y0, cx, cy, x1, y1] of routeMain) {
      ctx.save();
      ctx.strokeStyle =
        outcome === 'thrive'
          ? '#2E5E4E'
          : outcome === 'reroute'
            ? 'rgba(130, 118, 102, 0.3)'
            : outcome === 'stall'
              ? '#9E4B32'
              : '#7A5434';
      ctx.lineWidth = outcome === 'thrive' ? 3.4 : 2.2;
      if (outcome !== 'thrive') ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(cx, cy, x1, y1);
      ctx.stroke();
      ctx.restore();
    }

    // Animated Silk Caravans (3-camel trains!) moving along active paths
    const activeRoutes = outcome === 'reroute' ? routeBypass : routeMain;
    const speed = outcome === 'stall' ? 0.02 : outcome === 'thrive' ? 0.14 : 0.09;
    activeRoutes.forEach(([x0, y0, cx, cy, x1, y1], rIdx) => {
      const t = (state.wallSec * speed + rIdx * 0.37) % 1;
      for (let c = 0; c < 3; c++) {
        const ct = Math.max(0.02, Math.min(0.98, t - c * 0.035));
        const px = (1 - ct) * (1 - ct) * x0 + 2 * (1 - ct) * ct * cx + ct * ct * x1;
        const py = (1 - ct) * (1 - ct) * y0 + 2 * (1 - ct) * ct * cy + ct * ct * y1;
        this.drawCamelDot(px, py, outcome === 'reroute' ? '#C45B3B' : '#3A281A');
      }
    });

    // Bandit skirmish smoke outside Kashgar if patrols disbanded
    if (outcome === 'stall') {
      for (let i = 0; i < 3; i++) {
        const drift = (state.wallSec * 14 + i * 9) % 24;
        ctx.fillStyle = `rgba(196, 91, 59, ${(0.35 - drift * 0.012).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(588 + i * 6, 255 - drift, 5 + drift * 0.25, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  private drawMountainPeak(x: number, y: number, h: number): void {
    const ctx = this.ctx;
    const w = h * 1.15;
    // Left shaded face
    ctx.fillStyle = '#B8A689';
    ctx.beginPath();
    ctx.moveTo(x, y - h);
    ctx.lineTo(x - w, y);
    ctx.lineTo(x, y + 3);
    ctx.closePath();
    ctx.fill();
    // Right sunlit face
    ctx.fillStyle = '#E5D8BF';
    ctx.beginPath();
    ctx.moveTo(x, y - h);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x, y + 3);
    ctx.closePath();
    ctx.fill();
    // Snow cap
    ctx.fillStyle = '#FAF7F0';
    ctx.beginPath();
    ctx.moveTo(x, y - h);
    ctx.lineTo(x - w * 0.32, y - h * 0.65);
    ctx.lineTo(x, y - h * 0.58);
    ctx.lineTo(x + w * 0.34, y - h * 0.66);
    ctx.closePath();
    ctx.fill();
    // Engraved ink outline
    ctx.strokeStyle = 'rgba(44, 36, 28, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x - w, y);
    ctx.lineTo(x, y - h);
    ctx.lineTo(x + w, y);
    ctx.stroke();
  }

  private drawCamelDot(x: number, y: number, color: string): void {
    const ctx = this.ctx;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, 4.2, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#C28B2C';
    ctx.fillRect(x - 2, y - 3.6, 4, 2.2);
  }

  /* ===================== ERA 2: INDIAN OCEAN MONSOON & MALACCA ===================== */
  private drawMonsoonAtlas(state: AtlasRenderState): void {
    const ctx = this.ctx;
    const ch = state.chapter;
    const outcome = state.chosenPolicy?.mapOutcome ?? null;

    // Antique Portolan Sea wash
    const sea = ctx.createRadialGradient(480, 240, 40, 480, 240, 560);
    sea.addColorStop(0, '#D7E5EA');
    sea.addColorStop(1, '#B8CFD9');
    ctx.fillStyle = sea;
    ctx.fillRect(0, 0, ATLAS_W, ATLAS_H);

    // Portolan rhumb lines radiating subtly from central sea rose
    ctx.strokeStyle = 'rgba(35, 85, 122, 0.09)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI * 2) / 16;
      ctx.beginPath();
      ctx.moveTo(420, 250);
      ctx.lineTo(420 + Math.cos(a) * 650, 250 + Math.sin(a) * 650);
      ctx.stroke();
    }

    // Subtle sea wave crests
    ctx.strokeStyle = 'rgba(35, 85, 122, 0.16)';
    ctx.lineWidth = 1.1;
    for (let row = 0; row < 6; row++) {
      for (let col = 0; col < 7; col++) {
        const wx = 85 + col * 130 + (row % 2) * 42;
        const wy = 90 + row * 58;
        ctx.beginPath();
        ctx.moveTo(wx - 10, wy);
        ctx.quadraticCurveTo(wx - 5, wy - 3, wx, wy);
        ctx.quadraticCurveTo(wx + 5, wy - 3, wx + 10, wy);
        ctx.stroke();
      }
    }

    // Hand-drawn Historical Landmasses!
    const drawLand = (pts: Array<[number, number]>) => {
      // Coastal bathymetry halo
      ctx.save();
      ctx.strokeStyle = 'rgba(35, 85, 122, 0.22)';
      ctx.lineWidth = 8;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
      ctx.closePath();
      ctx.stroke();

      ctx.fillStyle = '#EAE0CA';
      ctx.strokeStyle = '#52473A';
      ctx.lineWidth = 1.8;
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };

    if (ch.id === 2) {
      // Arabian Peninsula & Persia (left/top-left)
      drawLand([[0, 0], [340, 0], [315, 78], [210, 128], [195, 225], [160, 315], [75, 360], [0, 340]]);
      // Indian Subcontinent (center)
      drawLand([[415, 0], [670, 0], [640, 130], [568, 285], [532, 315], [500, 235], [472, 135]]);
      // Malay Peninsula (right)
      drawLand([[790, 0], [960, 0], [960, 385], [855, 360], [815, 295], [835, 195], [790, 110]]);
    } else {
      // Chapter 3: Strait of Malacca focus
      // India edge on far left
      drawLand([[0, 0], [185, 0], [165, 225], [115, 275], [0, 240]]);
      // Mainland Southeast Asia + Malay Peninsula
      drawLand([[365, 0], [960, 0], [960, 145], [795, 135], [640, 165], [540, 265], [495, 265], [440, 165]]);
      // Sumatra island framing the narrow Strait of Malacca!
      drawLand([[320, 255], [455, 285], [555, 365], [480, 420], [340, 355]]);
      // Spice Islands (Moluccas) on far right
      drawLand([[790, 285], [895, 295], [910, 360], [815, 370]]);
    }

    // Animated Sweeping Monsoon Wind Ribbons
    ctx.save();
    const windDir = outcome === 'thrive' ? -1 : 1; // NE winter return vs SW summer gust
    ctx.strokeStyle = outcome === 'stall' ? 'rgba(196, 91, 59, 0.42)' : 'rgba(35, 85, 122, 0.28)';
    ctx.lineWidth = outcome === 'stall' ? 2.4 : 1.6;
    for (let i = 0; i < 6; i++) {
      const y = 95 + i * 58;
      const x = (((state.wallSec * 36 * windDir + i * 175) % ATLAS_W) + ATLAS_W) % ATLAS_W;
      ctx.beginPath();
      ctx.moveTo(x - 42, y + 6);
      ctx.quadraticCurveTo(x, y - 6, x + 42, y + 4);
      ctx.stroke();
      // Wind arrow tip
      const tipX = windDir > 0 ? x + 42 : x - 42;
      ctx.beginPath();
      ctx.moveTo(tipX, y + (windDir > 0 ? 4 : 6));
      ctx.lineTo(tipX - 7 * windDir, y - 1);
      ctx.stroke();
    }
    ctx.restore();

    // Curved maritime trade routes & animated Lateen Dhows!
    const hub = ch.nodes.find((n) => n.isHub)!;
    ch.nodes.forEach((node, idx) => {
      if (node === hub) return;
      const mx = (hub.x + node.x) * 0.5;
      const my = (hub.y + node.y) * 0.5 + (idx % 2 === 0 ? 34 : -26);

      ctx.save();
      ctx.strokeStyle =
        outcome === 'thrive'
          ? '#2E5E4E'
          : outcome === 'reroute'
            ? '#C45B3B'
            : outcome === 'stall'
              ? '#8C7E70'
              : '#23557A';
      ctx.lineWidth = outcome === 'thrive' ? 2.8 : 1.9;
      if (outcome !== 'thrive') ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(hub.x, hub.y);
      ctx.quadraticCurveTo(mx, my, node.x, node.y);
      ctx.stroke();
      ctx.restore();

      // Animated lateen dhow sailing along sea lane
      const spd = outcome === 'stall' ? 0.02 : 0.11;
      const t = (state.wallSec * spd + idx * 0.31) % 1;
      const sx = (1 - t) * (1 - t) * hub.x + 2 * (1 - t) * t * mx + t * t * node.x;
      const sy = (1 - t) * (1 - t) * hub.y + 2 * (1 - t) * t * my + t * t * node.y;
      this.drawDhowShip(sx, sy, outcome === 'stall' ? Math.sin(state.wallSec * 12) * 0.25 : 0);
    });
  }

  private drawDhowShip(x: number, y: number, rockRad: number): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rockRad);
    // Wooden hull
    ctx.fillStyle = '#5C3D28';
    ctx.beginPath();
    ctx.moveTo(-10, 2);
    ctx.lineTo(10, 2);
    ctx.lineTo(6, 7);
    ctx.lineTo(-7, 7);
    ctx.closePath();
    ctx.fill();
    // Billowing white lateen sail
    ctx.fillStyle = '#FCF9F2';
    ctx.strokeStyle = '#1F1B16';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-2, 2);
    ctx.quadraticCurveTo(8, -6, 2, -13);
    ctx.lineTo(-7, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  /* ===================== ERA 3: INDUSTRIAL MANCHESTER (1838 / 1848) ===================== */
  private drawIndustrialAtlas(state: AtlasRenderState): void {
    const ctx = this.ctx;
    const ch = state.chapter;
    const outcome = state.chosenPolicy?.mapOutcome ?? null;

    // English northern valley parchment terrain
    ctx.fillStyle = '#EAE4D4';
    ctx.fillRect(0, 0, ATLAS_W, ATLAS_H);

    // Irish Sea coast on far left (Liverpool Bay)
    ctx.fillStyle = '#C7D9E2';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(145, 0);
    ctx.quadraticCurveTo(175, 140, 140, 260);
    ctx.quadraticCurveTo(118, 355, 165, ATLAS_H);
    ctx.lineTo(0, ATLAS_H);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#4B5B63';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Pennine Hills green topographic contours on north/east
    ctx.fillStyle = 'rgba(116, 142, 108, 0.2)';
    for (const [hx, hy, rx, ry] of [[240, 100, 130, 62], [770, 95, 160, 78], [760, 355, 150, 72]]) {
      ctx.beginPath();
      ctx.ellipse(hx, hy, rx, ry, -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(72, 92, 68, 0.22)';
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }

    // Bridgewater Canal / Upland Water Pipes
    const canalDry = ch.id === 4 && outcome !== 'thrive';
    ctx.strokeStyle = canalDry ? '#B29B78' : '#4E829C';
    ctx.lineWidth = canalDry ? 4 : 6;
    ctx.beginPath();
    if (ch.id === 4) {
      ctx.moveTo(380, 122);
      ctx.quadraticCurveTo(440, 200, 560, 250);
    } else {
      ctx.moveTo(205, 112);
      ctx.quadraticCurveTo(360, 175, 500, 225);
      ctx.lineTo(515, 345);
    }
    ctx.stroke();

    // Steam Railway Tracks with iron cross-ties!
    const railPts: Array<[number, number, number, number]> =
      ch.id === 4
        ? [
            [150, 245, 560, 250],
            [560, 250, 825, 175],
            ...(outcome === 'thrive' ? [[380, 122, 560, 250] as [number, number, number, number]] : []),
          ]
        : [[500, 225, 825, 225]];

    for (const [x1, y1, x2, y2] of railPts) {
      ctx.save();
      ctx.strokeStyle = '#383430';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      // Cross-ties
      const d = Math.hypot(x2 - x1, y2 - y1);
      const nx = -(y2 - y1) / d;
      const ny = (x2 - x1) / d;
      ctx.lineWidth = 1.4;
      for (let s = 12; s < d - 12; s += 14) {
        const px = x1 + ((x2 - x1) * s) / d;
        const py = y1 + ((y2 - y1) * s) / d;
        ctx.beginPath();
        ctx.moveTo(px - nx * 5, py - ny * 5);
        ctx.lineTo(px + nx * 5, py + ny * 5);
        ctx.stroke();
      }
      ctx.restore();

      // Animated steam locomotive moving on active track!
      if (outcome !== 'stall') {
        const t = (state.wallSec * (outcome === 'thrive' ? 0.16 : 0.08)) % 1;
        const lx = x1 + (x2 - x1) * t;
        const ly = y1 + (y2 - y1) * t;
        ctx.fillStyle = '#1F1B16';
        ctx.fillRect(lx - 8, ly - 5, 16, 8);
        ctx.fillStyle = '#C45B3B';
        ctx.fillRect(lx - 5, ly - 4, 6, 4);
        // White steam puff
        ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.beginPath();
        ctx.arc(lx - 4, ly - 10 - (state.wallSec * 12) % 8, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Animated factory smoke & soot haze if peat burning / stalled reform!
    const hub = ch.nodes.find((n) => n.isHub)!;
    const smoggy = outcome === 'reroute' || outcome === 'stall';
    for (let i = 0; i < (smoggy ? 9 : 4); i++) {
      const drift = (state.wallSec * 16 + i * 19) % 70;
      ctx.fillStyle = smoggy
        ? `rgba(54, 48, 44, ${(0.34 - drift * 0.004).toFixed(2)})`
        : `rgba(120, 114, 108, ${(0.22 - drift * 0.0028).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(hub.x + 12 + drift * 0.7, hub.y - 24 - drift * 0.45, 7 + drift * 0.22, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /* ===================== LANDMARK ICONS, RETICLES & COMPASS ===================== */
  private drawLandmarks(state: AtlasRenderState): void {
    const ctx = this.ctx;
    for (const node of state.chapter.nodes) {
      const hovered = node.id === state.hoveredNodeId;
      const selected = node.id === state.selectedNodeId;
      const seen = state.inspectedNodeIds.has(node.id);

      ctx.save();
      ctx.translate(node.x, node.y);

      // Brass cartographer selection ring
      if (hovered || selected) {
        ctx.strokeStyle = selected ? '#C45B3B' : '#23557A';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.arc(0, 0, node.isHub ? 28 : 22, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Miniature architectural illustration per landmark kind!
      if (node.kind === 'hub' && state.chapter.mapStyle === 'silk') {
        // Turquoise Samarkand dome + arch
        ctx.fillStyle = '#F7EFE0';
        ctx.strokeStyle = '#1F1B16';
        ctx.lineWidth = 1.6;
        ctx.fillRect(-14, -4, 28, 16);
        ctx.strokeRect(-14, -4, 28, 16);
        ctx.fillStyle = '#2B7A8C';
        ctx.beginPath();
        ctx.arc(0, -6, 12, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (node.kind === 'hub' && state.chapter.mapStyle === 'industrial') {
        // Red-brick cotton mill + tall smokestack
        ctx.fillStyle = '#A84834';
        ctx.strokeStyle = '#1F1B16';
        ctx.lineWidth = 1.6;
        ctx.fillRect(-16, -4, 26, 16);
        ctx.strokeRect(-16, -4, 26, 16);
        ctx.fillStyle = '#524943';
        ctx.fillRect(8, -22, 7, 34);
        ctx.strokeRect(8, -22, 7, 34);
      } else if (node.kind === 'port' || node.kind === 'hub') {
        // Coastal stone harbor bastion / lighthouse
        ctx.fillStyle = node.isHub ? '#C45B3B' : '#FCF9F2';
        ctx.strokeStyle = '#1F1B16';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(0, 0, node.isHub ? 14 : 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = node.isHub ? '#FAF7F0' : '#23557A';
        ctx.beginPath();
        ctx.arc(0, 0, 4, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // City / pass / mine / oasis medallion
        ctx.fillStyle = '#FCF9F2';
        ctx.strokeStyle = '#1F1B16';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(0, 0, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = node.kind === 'oasis' ? '#2E5E4E' : node.kind === 'tenement' ? '#7A5434' : '#C45B3B';
        ctx.beginPath();
        ctx.arc(0, 0, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Uninspected subtle brass pin dot
      if (!seen && !selected) {
        ctx.fillStyle = '#C45B3B';
        ctx.strokeStyle = '#FCF9F2';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(14, -14, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Crisp engraved paper ribbon banner for landmark name
      ctx.font = node.isHub ? '700 13px Georgia, serif' : '600 11.5px Georgia, serif';
      const tw = ctx.measureText(node.name).width + 14;
      ctx.fillStyle = 'rgba(251, 248, 241, 0.9)';
      ctx.strokeStyle = 'rgba(31, 27, 22, 0.25)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(-tw * 0.5, 16, tw, 20, 4);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#1F1B16';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(node.name, 0, 26.5);

      ctx.restore();
    }
  }

  private drawCompassRose(cx: number, cy: number): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(cx, cy);

    // Outer graduated brass ring
    ctx.fillStyle = 'rgba(251, 248, 241, 0.78)';
    ctx.strokeStyle = 'rgba(31, 27, 22, 0.45)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(0, 0, 32, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 4 intercardinal minor points
    for (let i = 0; i < 4; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 2 + Math.PI / 4);
      ctx.fillStyle = '#A08962';
      ctx.beginPath();
      ctx.moveTo(0, -21);
      ctx.lineTo(4, 0);
      ctx.lineTo(-4, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // 4 cardinal split-shaded points
    for (let i = 0; i < 4; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 2);
      ctx.fillStyle = i === 0 ? '#C45B3B' : '#1F1B16';
      ctx.beginPath();
      ctx.moveTo(0, -30);
      ctx.lineTo(5.5, 0);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#F7F2E8';
      ctx.strokeStyle = '#1F1B16';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(0, -30);
      ctx.lineTo(-5.5, 0);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    ctx.fillStyle = '#1F1B16';
    ctx.font = '700 10px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('N', 0, -36);
    ctx.restore();
  }

  private drawCartouche(ch: CrossroadsChapter): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.fillStyle = 'rgba(251, 248, 241, 0.92)';
    ctx.strokeStyle = '#1F1B16';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(22, 18, 248, 48, 4);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(31, 27, 22, 0.25)';
    ctx.lineWidth = 1;
    ctx.strokeRect(26, 22, 240, 40);

    ctx.fillStyle = '#1F1B16';
    ctx.font = '700 13px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${ch.title} · ${ch.year}`, 36, 40);
    ctx.fillStyle = '#5C5347';
    ctx.font = 'italic 11px Georgia, serif';
    ctx.fillText(ch.region, 36, 56);
    ctx.restore();
  }

  private drawParchmentGrainAndFrame(): void {
    const ctx = this.ctx;
    ctx.save();
    // Subtle paper grain speckles
    for (const g of this.grain) {
      ctx.fillStyle = `rgba(60, 46, 30, ${g.a.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(g.x, g.y, g.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Soft warm sepia edge vignette
    const vig = ctx.createRadialGradient(ATLAS_W * 0.5, ATLAS_H * 0.5, 260, ATLAS_W * 0.5, ATLAS_H * 0.5, 560);
    vig.addColorStop(0, 'rgba(60, 42, 22, 0)');
    vig.addColorStop(1, 'rgba(60, 42, 22, 0.2)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, ATLAS_W, ATLAS_H);

    // Double-ruled engraved atlas border
    ctx.strokeStyle = 'rgba(31, 27, 22, 0.45)';
    ctx.lineWidth = 2;
    ctx.strokeRect(6, 6, ATLAS_W - 12, ATLAS_H - 12);
    ctx.lineWidth = 1;
    ctx.strokeRect(11, 11, ATLAS_W - 22, ATLAS_H - 22);
    ctx.restore();
  }
}
