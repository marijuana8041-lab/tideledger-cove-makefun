// Tideledger Cove — canvas painting. One scene, four lights: the same cove at
// dawn, noon, dusk and night, with the spot you chose dressed into the frame
// (reeds, a stone arch, or the glowing Moonpool rocks).

export const W = 920;
export const H = 600;
export const WATER_Y = 218;
export const DOCK_X = 168;
export const ROD_TIP = { x: 298, y: 124 };

function lerp(a, b, t) { return a + (b - a) * t; }
function mixColor(c1, c2, t) {
  const p = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const a = p(c1), b = p(c2);
  return `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], t))).join(',')})`;
}

// A fish that looks like its species: body, tail, fins and its pattern.
export function drawFish(ctx, x, y, len, species, dir = 1, t = 0, alpha = 1) {
  const h = len * (species.pattern === 'long' ? 0.16 : 0.34);
  const wag = Math.sin(t * 9) * len * 0.06;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  if (species.pattern === 'glow') {
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, len * 0.85);
    glow.addColorStop(0, 'rgba(159,216,232,.55)');
    glow.addColorStop(1, 'rgba(159,216,232,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, 0, len * 0.85, 0, Math.PI * 2); ctx.fill();
  }
  // tail
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.42, 0);
  ctx.lineTo(-len * 0.66, -h * 0.85 + wag);
  ctx.lineTo(-len * 0.6, wag * 0.4);
  ctx.lineTo(-len * 0.66, h * 0.85 + wag);
  ctx.closePath(); ctx.fill();
  // body
  const grad = ctx.createLinearGradient(0, -h, 0, h);
  grad.addColorStop(0, species.body);
  grad.addColorStop(0.55, species.body);
  grad.addColorStop(1, mixColor(species.body, '#ffffff', 0.45));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-len * 0.48, 0);
  ctx.quadraticCurveTo(-len * 0.1, -h, len * 0.34, -h * 0.42);
  ctx.quadraticCurveTo(len * 0.52, 0, len * 0.34, h * 0.42);
  ctx.quadraticCurveTo(-len * 0.1, h, -len * 0.48, 0);
  ctx.fill();
  // dorsal + pectoral fins
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.12, -h * 0.78);
  ctx.quadraticCurveTo(len * 0.08, -h * 1.35, len * 0.22, -h * 0.6);
  ctx.quadraticCurveTo(len * 0.02, -h * 0.62, -len * 0.12, -h * 0.78);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(len * 0.08, h * 0.25);
  ctx.quadraticCurveTo(-len * 0.08, h * 0.95, -len * 0.2, h * 0.8);
  ctx.quadraticCurveTo(-len * 0.02, h * 0.3, len * 0.08, h * 0.25);
  ctx.fill();
  // patterns
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-len * 0.48, 0);
  ctx.quadraticCurveTo(-len * 0.1, -h, len * 0.34, -h * 0.42);
  ctx.quadraticCurveTo(len * 0.52, 0, len * 0.34, h * 0.42);
  ctx.quadraticCurveTo(-len * 0.1, h, -len * 0.48, 0);
  ctx.clip();
  if (species.pattern === 'stripes') {
    ctx.fillStyle = 'rgba(23,48,58,.4)';
    for (let i = 0; i < 5; i++) ctx.fillRect(-len * 0.34 + i * len * 0.15, -h, len * 0.055, h * 2);
  } else if (species.pattern === 'spots' || species.pattern === 'ink') {
    ctx.fillStyle = species.pattern === 'ink' ? 'rgba(226,96,63,.85)' : 'rgba(23,48,58,.35)';
    const spots = [[-0.3, -0.3], [-0.12, 0.25], [0.02, -0.45], [0.14, 0.1], [-0.22, 0.5], [0.24, -0.2]];
    for (const [sx, sy] of spots) {
      ctx.beginPath();
      ctx.ellipse(sx * len, sy * h, len * 0.055, h * 0.24, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'scales') {
    ctx.strokeStyle = 'rgba(23,48,58,.22)';
    ctx.lineWidth = Math.max(1, len * 0.012);
    for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(-len * 0.36 + i * len * 0.13 + (r % 2) * len * 0.06, -h * 0.5 + r * h * 0.5, len * 0.07, 0.15, Math.PI - 0.15);
      ctx.stroke();
    }
  } else if (species.pattern === 'ridges') {
    ctx.fillStyle = 'rgba(255,255,255,.5)';
    for (let i = 0; i < 6; i++) {
      const rx = -len * 0.36 + i * len * 0.13;
      ctx.beginPath();
      ctx.moveTo(rx, -h * 0.72); ctx.lineTo(rx + len * 0.045, -h * 1.02); ctx.lineTo(rx + len * 0.09, -h * 0.68);
      ctx.closePath(); ctx.fill();
    }
  } else if (species.pattern === 'glow') {
    ctx.fillStyle = '#c8f2ff';
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(-len * 0.3 + i * len * 0.15, Math.sin(i * 1.7) * h * 0.3, len * 0.028, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#c8f2ff'; ctx.lineWidth = Math.max(1.4, len * 0.02);
    ctx.beginPath();
    ctx.moveTo(len * 0.3, -h * 0.5);
    ctx.quadraticCurveTo(len * 0.52, -h * 1.15, len * 0.62, -h * 0.75);
    ctx.stroke();
    ctx.fillStyle = '#eafcff';
    ctx.beginPath(); ctx.arc(len * 0.63, -h * 0.72, len * 0.05, 0, Math.PI * 2); ctx.fill();
  } else if (species.pattern === 'crown') {
    ctx.fillStyle = '#fff3c4';
    const cx = len * 0.3, cy = -h * 0.95, s = len * 0.1;
    ctx.beginPath();
    ctx.moveTo(cx - s, cy); ctx.lineTo(cx - s, cy - s * 0.8); ctx.lineTo(cx - s * 0.35, cy - s * 0.3);
    ctx.lineTo(cx, cy - s * 1.05); ctx.lineTo(cx + s * 0.35, cy - s * 0.3);
    ctx.lineTo(cx + s, cy - s * 0.8); ctx.lineTo(cx + s, cy);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  if (species.pattern === 'whiskers') {
    ctx.strokeStyle = 'rgba(244,241,230,.85)';
    ctx.lineWidth = Math.max(1.2, len * 0.016);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(len * 0.44, s * h * 0.12);
      ctx.quadraticCurveTo(len * 0.62, s * (h * 0.3 + i * h * 0.22), len * 0.78, s * (h * 0.18 + i * h * 0.3));
      ctx.stroke();
    }
  }
  // eye + gill
  ctx.fillStyle = '#17303a';
  ctx.beginPath(); ctx.arc(len * 0.34, -h * 0.22, Math.max(1.6, len * 0.032), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(len * 0.355, -h * 0.27, Math.max(0.7, len * 0.013), 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(23,48,58,.35)';
  ctx.lineWidth = Math.max(1, len * 0.014);
  ctx.beginPath(); ctx.arc(len * 0.22, 0, h * 0.62, -1.1, 1.1); ctx.stroke();
  ctx.restore();
}

function drawSky(ctx, phase, t, weather) {
  const grad = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  grad.addColorStop(0, phase.sky[0]);
  grad.addColorStop(0.62, phase.sky[1]);
  grad.addColorStop(1, phase.sky[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, WATER_Y + 2);
  // sun or moon
  const sx = W * 0.78, sy = WATER_Y * phase.sunY + 26;
  const halo = ctx.createRadialGradient(sx, sy, 4, sx, sy, 110);
  halo.addColorStop(0, phase.id === 'night' ? 'rgba(244,241,216,.5)' : 'rgba(255,240,190,.75)');
  halo.addColorStop(1, 'rgba(255,240,190,0)');
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(sx, sy, 110, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = phase.sun;
  ctx.beginPath(); ctx.arc(sx, sy, phase.id === 'night' ? 24 : 30, 0, Math.PI * 2); ctx.fill();
  if (phase.id === 'night') {
    ctx.fillStyle = phase.sky[0];
    ctx.beginPath(); ctx.arc(sx + 11, sy - 6, 20, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,240,.9)';
    for (let i = 0; i < 46; i++) {
      const x = (i * 173.3) % W, y = (i * 97.7) % (WATER_Y - 40);
      const tw = 0.45 + 0.55 * Math.abs(Math.sin(t * 1.4 + i));
      ctx.globalAlpha = tw;
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
  }
  // clouds
  ctx.fillStyle = phase.id === 'night' ? 'rgba(30,50,74,.7)' : 'rgba(255,252,244,.68)';
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 260 + t * (6 + i * 2)) % (W + 260)) - 130;
    const cy = 36 + (i % 3) * 30;
    for (const [ox, oy, rx, ry] of [[0, 0, 44, 17], [34, 5, 30, 13], [-36, 6, 27, 12], [6, -11, 27, 14]]) {
      ctx.beginPath(); ctx.ellipse(cx + ox, cy + oy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  // far hills
  ctx.fillStyle = mixColor(phase.sky[2], '#17303a', 0.42);
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  for (let x = 0; x <= W; x += 46) ctx.lineTo(x, WATER_Y - 34 - Math.sin(x * 0.008 + 1.4) * 26 - Math.sin(x * 0.021) * 9);
  ctx.lineTo(W, WATER_Y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = mixColor(phase.sky[2], '#17303a', 0.62);
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  for (let x = 0; x <= W; x += 46) ctx.lineTo(x, WATER_Y - 12 - Math.sin(x * 0.011 + 4) * 15);
  ctx.lineTo(W, WATER_Y);
  ctx.closePath(); ctx.fill();
  if (weather.id === 'rain') {
    ctx.strokeStyle = 'rgba(220,240,245,.5)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let i = 0; i < 90; i++) {
      const x = (i * 61.7 + t * 340) % W;
      const y = (i * 83.3 + t * 520) % H;
      ctx.moveTo(x, y); ctx.lineTo(x - 4, y + 13);
    }
    ctx.stroke();
  }
}

function drawWater(ctx, phase, t, weather) {
  const grad = ctx.createLinearGradient(0, WATER_Y, 0, H);
  grad.addColorStop(0, phase.water[0]);
  grad.addColorStop(0.4, phase.water[1]);
  grad.addColorStop(1, phase.water[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);
  // light shafts
  ctx.save();
  ctx.globalAlpha = phase.id === 'night' ? 0.1 : 0.16;
  ctx.fillStyle = '#fff6d8';
  for (let i = 0; i < 4; i++) {
    const x = W * 0.55 + i * 95 + Math.sin(t * 0.5 + i) * 12;
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y); ctx.lineTo(x + 42, WATER_Y);
    ctx.lineTo(x + 130, H); ctx.lineTo(x + 30, H);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // surface sparkle + ripples
  ctx.strokeStyle = 'rgba(255,252,240,.5)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 26; i++) {
    const x = (i * 137.5 + Math.sin(t * 0.9 + i * 2.1) * 14) % W;
    const y = WATER_Y + 6 + (i * 29.7) % 46;
    const len = 14 + (i % 5) * 7;
    ctx.globalAlpha = 0.25 + 0.4 * Math.abs(Math.sin(t * 1.3 + i));
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len, y); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  if (weather.id === 'rain') {
    ctx.strokeStyle = 'rgba(255,252,240,.55)';
    for (let i = 0; i < 22; i++) {
      const x = (i * 149.3) % W;
      const y = WATER_Y + 8 + (i * 41.9) % 90;
      const r = 3 + ((t * 14 + i * 3) % 9);
      ctx.globalAlpha = 1 - r / 13;
      ctx.beginPath(); ctx.ellipse(x, y, r * 1.7, r * 0.45, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  // weed beds and stones on the floor
  ctx.strokeStyle = 'rgba(24,84,66,.75)';
  ctx.lineWidth = 3.4;
  for (let i = 0; i < 30; i++) {
    const x = 210 + (i * 71.3) % (W - 230);
    const tall = 34 + (i * 37) % 66;
    ctx.beginPath();
    ctx.moveTo(x, H);
    ctx.quadraticCurveTo(x + Math.sin(t * 1.1 + i) * 9, H - tall * 0.6, x + Math.sin(t * 1.3 + i * 2) * 13, H - tall);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(10,38,44,.5)';
  for (let i = 0; i < 12; i++) {
    const x = 230 + (i * 113.7) % (W - 260);
    ctx.beginPath();
    ctx.ellipse(x, H - 6 - (i % 3) * 5, 30 + (i % 4) * 13, 12 + (i % 3) * 4, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  }
}

function drawSpotDressing(ctx, spotId, phase, t) {
  if (spotId === 'reeds') {
    for (const baseX of [196, 852]) {
      for (let i = 0; i < 9; i++) {
        const x = baseX + (i - 4) * 9;
        const tall = 92 + ((i * 29) % 54);
        ctx.strokeStyle = phase.id === 'night' ? '#1d4a3a' : '#2e7d4f';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(x, WATER_Y + 26);
        ctx.quadraticCurveTo(x + Math.sin(t + i) * 5, WATER_Y - tall * 0.55, x + Math.sin(t * 1.2 + i * 1.7) * 10, WATER_Y - tall);
        ctx.stroke();
        ctx.fillStyle = '#8a5a33';
        ctx.beginPath();
        ctx.ellipse(x + Math.sin(t * 1.2 + i * 1.7) * 10, WATER_Y - tall - 8, 4.5, 13, Math.sin(t + i) * 0.14, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // lily pads
    ctx.fillStyle = phase.id === 'night' ? '#1d5c46' : '#3d9b62';
    for (const [x, y, r] of [[330, 268, 26], [398, 292, 19], [742, 262, 23], [806, 300, 16]]) {
      ctx.beginPath();
      ctx.ellipse(x + Math.sin(t * 0.8 + x) * 3, y, r, r * 0.34, 0, 0.35, Math.PI * 2 - 0.35);
      ctx.lineTo(x, y);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#f7c8d8';
    ctx.beginPath(); ctx.arc(742, 256, 6, 0, Math.PI * 2); ctx.fill();
  } else if (spotId === 'arch') {
    ctx.fillStyle = mixColor('#8a94a0', '#17303a', phase.dark);
    ctx.beginPath();
    ctx.moveTo(520, WATER_Y + 30);
    ctx.lineTo(520, WATER_Y - 118);
    ctx.quadraticCurveTo(650, WATER_Y - 196, 786, WATER_Y - 112);
    ctx.lineTo(792, WATER_Y + 30);
    ctx.lineTo(706, WATER_Y + 30);
    ctx.lineTo(700, WATER_Y - 66);
    ctx.quadraticCurveTo(650, WATER_Y - 104, 600, WATER_Y - 64);
    ctx.lineTo(596, WATER_Y + 30);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(23,48,58,.35)';
    ctx.lineWidth = 2.4;
    for (const [x1, y1, x2, y2] of [[545, 128, 610, 118], [660, 74, 730, 96], [540, 176, 592, 170], [716, 150, 778, 162]]) {
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    }
    for (const [x, y, rx, ry, shade] of [[576, 78, 40, 24, 0], [652, 56, 52, 30, 1], [738, 82, 36, 22, 0], [612, 64, 30, 18, 1], [700, 66, 32, 19, 1]]) {
      ctx.fillStyle = phase.id === 'night' ? (shade ? '#265c46' : '#1d4a3a') : (shade ? '#4da364' : '#35784a');
      ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
    }
  } else {
    // Moonpool: dark rocks and a pale glow on the deep water
    ctx.fillStyle = mixColor('#4a5a66', '#0a1e2a', phase.dark);
    for (const [x, y, rx, ry] of [[300, 224, 66, 30], [852, 228, 84, 38], [772, 214, 44, 24]]) {
      ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, Math.PI, Math.PI * 2); ctx.fill();
    }
    const glow = ctx.createRadialGradient(650, 330, 8, 650, 330, 240);
    glow.addColorStop(0, 'rgba(180,235,255,.34)');
    glow.addColorStop(1, 'rgba(180,235,255,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.ellipse(650, 330, 240, 110, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(200,242,255,.9)';
    for (let i = 0; i < 16; i++) {
      const x = 480 + (i * 53.7) % 360;
      const y = 300 + Math.sin(t * 1.6 + i * 2.4) * 26 + (i % 4) * 22;
      ctx.globalAlpha = 0.35 + 0.6 * Math.abs(Math.sin(t * 2 + i));
      ctx.beginPath(); ctx.arc(x, y, 2.4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

function drawAngler(ctx, view, t) {
  // dock
  ctx.fillStyle = '#7a5230';
  ctx.fillRect(0, WATER_Y + 34, DOCK_X + 66, 14);
  ctx.fillStyle = '#5d3d22';
  for (let x = 8; x < DOCK_X + 60; x += 34) ctx.fillRect(x, WATER_Y + 34, 3, 14);
  ctx.fillRect(26, WATER_Y + 48, 12, 74);
  ctx.fillRect(DOCK_X + 34, WATER_Y + 48, 12, 74);
  // creel basket + lantern
  ctx.fillStyle = '#a8763e';
  ctx.beginPath();
  ctx.moveTo(38, WATER_Y + 34); ctx.lineTo(46, WATER_Y + 4); ctx.lineTo(88, WATER_Y + 4); ctx.lineTo(96, WATER_Y + 34);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(67, WATER_Y + 4, 21, Math.PI, Math.PI * 2); ctx.stroke();
  const lampGlow = ctx.createRadialGradient(196, WATER_Y + 6, 2, 196, WATER_Y + 6, 58);
  lampGlow.addColorStop(0, 'rgba(255,214,140,.85)');
  lampGlow.addColorStop(1, 'rgba(255,214,140,0)');
  ctx.fillStyle = lampGlow;
  ctx.beginPath(); ctx.arc(196, WATER_Y + 6, 58, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3d2a08';
  ctx.fillRect(188, WATER_Y - 6, 16, 24);
  ctx.fillStyle = '#ffd98c';
  ctx.fillRect(191, WATER_Y - 2, 10, 15);

  const ax = 138, ay = WATER_Y + 34; // feet
  const lean = view.lean || 0;
  // legs + boots
  ctx.strokeStyle = '#33566b'; ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(ax, ay - 52); ctx.lineTo(ax - 12, ay - 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax, ay - 52); ctx.lineTo(ax + 17, ay - 4); ctx.stroke();
  ctx.fillStyle = '#3d2a08';
  ctx.fillRect(ax - 22, ay - 8, 20, 8);
  ctx.fillRect(ax + 9, ay - 8, 21, 8);
  // coat
  ctx.fillStyle = '#e2703a';
  ctx.beginPath();
  ctx.moveTo(ax - 17, ay - 48);
  ctx.quadraticCurveTo(ax - 20 + lean * 14, ay - 104, ax - 6 + lean * 18, ay - 116);
  ctx.lineTo(ax + 16 + lean * 18, ay - 112);
  ctx.quadraticCurveTo(ax + 20 + lean * 10, ay - 76, ax + 17, ay - 48);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c24a2e';
  ctx.fillRect(ax - 17, ay - 56, 35, 7);
  // head + hat
  const hx = ax + 5 + lean * 18, hy = ay - 132;
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(hx, hy, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#17303a';
  ctx.beginPath(); ctx.arc(hx + 6, hy - 1, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8c33d';
  ctx.beginPath(); ctx.ellipse(hx, hy - 11, 25, 6.5, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(hx, hy - 12, 14, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#b34a2e';
  ctx.fillRect(hx - 14, hy - 15, 28, 5);
  // arms to the rod grip
  const grip = { x: ax + 40 + lean * 16, y: ay - 96 };
  ctx.strokeStyle = '#e2703a'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(ax + 8 + lean * 16, ay - 106); ctx.lineTo(grip.x, grip.y); ctx.stroke();
  ctx.strokeStyle = '#c24a2e';
  ctx.beginPath(); ctx.moveTo(ax + 2 + lean * 16, ay - 98); ctx.lineTo(grip.x - 14, grip.y + 13); ctx.stroke();
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(grip.x, grip.y, 6, 0, Math.PI * 2); ctx.fill();
  return grip;
}

function drawRodAndLine(ctx, view, grip, t) {
  const bend = view.rodBend || 0;
  const tip = {
    x: ROD_TIP.x - bend * 46 + (view.aimX ? (view.aimX - 0.5) * 26 : 0),
    y: ROD_TIP.y + bend * 52,
  };
  ctx.strokeStyle = '#5d3d22';
  ctx.lineWidth = 4.6; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(grip.x - 20, grip.y + 18);
  ctx.quadraticCurveTo(lerp(grip.x, tip.x, 0.55), lerp(grip.y, tip.y, 0.55) - 16 + bend * 20, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(grip.x - 20, grip.y + 18);
  ctx.quadraticCurveTo(lerp(grip.x, tip.x, 0.55), lerp(grip.y, tip.y, 0.55) - 18 + bend * 20, tip.x, tip.y);
  ctx.stroke();
  // reel
  ctx.fillStyle = '#33566b';
  ctx.beginPath(); ctx.arc(grip.x - 4, grip.y + 15, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8c33d';
  ctx.beginPath(); ctx.arc(grip.x - 4, grip.y + 15, 3.2, 0, Math.PI * 2); ctx.fill();

  if (view.lineTo) {
    const p = view.lineTo;
    const sag = view.lineSag ?? 26;
    ctx.strokeStyle = view.lineHot ? 'rgba(255,120,90,.95)' : 'rgba(255,252,240,.88)';
    ctx.lineWidth = view.lineHot ? 2.4 : 1.7;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + p.x) / 2, Math.max(tip.y, p.y) + sag, p.x, p.y);
    ctx.stroke();
  }
  return tip;
}

function drawBobber(ctx, x, y, dip, t) {
  ctx.save();
  ctx.translate(x, y + dip);
  ctx.rotate(Math.sin(t * 2.2) * 0.12);
  ctx.fillStyle = '#f4f1e6';
  ctx.beginPath(); ctx.arc(0, 0, 9, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e2603f';
  ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI); ctx.fill();
  ctx.strokeStyle = '#17303a'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#e2603f'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(0, -20); ctx.stroke();
  ctx.fillStyle = '#e8c33d';
  ctx.beginPath(); ctx.arc(0, -22, 3.6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,252,240,.65)';
  ctx.lineWidth = 1.8;
  const r = 15 + Math.sin(t * 2.6) * 3.4;
  ctx.beginPath(); ctx.ellipse(x, y + 3 + dip * 0.4, r, r * 0.3, 0, 0, Math.PI * 2); ctx.stroke();
}

function drawMeter(ctx, x, y, w, label, value, zones, marker) {
  ctx.save();
  ctx.fillStyle = 'rgba(10,38,44,.78)';
  ctx.beginPath(); ctx.roundRect(x - 12, y - 30, w + 24, 62, 13); ctx.fill();
  ctx.fillStyle = '#ffe9b8';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText(label, x, y - 10);
  ctx.fillStyle = 'rgba(255,255,255,.16)';
  ctx.beginPath(); ctx.roundRect(x, y, w, 17, 8); ctx.fill();
  for (const z of zones) {
    ctx.fillStyle = z.color;
    const zx = x + z.from * w, zw = (z.to - z.from) * w;
    ctx.beginPath(); ctx.roundRect(zx, y, zw, 17, 6); ctx.fill();
  }
  ctx.fillStyle = '#fffdf4';
  const mx = x + Math.max(0, Math.min(1, value)) * w;
  ctx.beginPath();
  ctx.moveTo(mx, y - 5); ctx.lineTo(mx - 7, y - 15); ctx.lineTo(mx + 7, y - 15);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(mx - 1.6, y - 4, 3.2, 25);
  if (marker) {
    ctx.fillStyle = '#ffe9b8';
    ctx.font = 'bold 14px Georgia, serif';
    ctx.textAlign = 'right';
    ctx.fillText(marker, x + w, y - 10);
    ctx.textAlign = 'left';
  }
  ctx.restore();
}

// view: { phase, weather, spotId, t, lean, rodBend, aimX, lineTo, lineSag,
//         lineHot, bobber:{x,y,dip}|null, shadows:[{x,y,len,species,dir,alpha}],
//         fightFish:{x,y,len,species,dir,surge}|null, leapFish:{...}|null,
//         particles:[{x,y,r,alpha}], meter:{...}|null, depthHint }
export function drawScene(ctx, view) {
  const { phase, weather, t } = view;
  ctx.clearRect(0, 0, W, H);
  drawSky(ctx, phase, t, weather);
  drawWater(ctx, phase, t, weather);
  drawSpotDressing(ctx, view.spotId, phase, t);
  // ambient + interested fish shadows under the surface
  for (const s of view.shadows || []) {
    drawFish(ctx, s.x, s.y, s.len, s.species, s.dir, t + s.x * 0.01, s.alpha ?? 0.4);
  }
  if (view.fightFish) {
    const f = view.fightFish;
    if (f.surge) {
      ctx.strokeStyle = 'rgba(255,150,90,.85)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(f.x, f.y, f.len * 0.62, f.len * 0.3, 0, 0, Math.PI * 2); ctx.stroke();
    }
    drawFish(ctx, f.x, f.y, f.len, f.species, f.dir, t * 1.7, 0.96);
  }
  const grip = drawAngler(ctx, view, t);
  drawRodAndLine(ctx, view, grip, t);
  if (view.bobber) drawBobber(ctx, view.bobber.x, view.bobber.y, view.bobber.dip || 0, t);
  if (view.leapFish) {
    const f = view.leapFish;
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.rotate(f.angle || -0.5);
    ctx.translate(-f.x, -f.y);
    drawFish(ctx, f.x, f.y, f.len, f.species, 1, t * 2.2, 1);
    ctx.restore();
  }
  for (const p of view.particles || []) {
    ctx.globalAlpha = p.alpha;
    ctx.fillStyle = '#eafcff';
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (weather.id === 'mist') {
    const mist = ctx.createLinearGradient(0, WATER_Y - 60, 0, WATER_Y + 90);
    mist.addColorStop(0, 'rgba(240,248,246,0)');
    mist.addColorStop(0.55, 'rgba(240,248,246,.42)');
    mist.addColorStop(1, 'rgba(240,248,246,0)');
    ctx.fillStyle = mist;
    ctx.fillRect(0, WATER_Y - 60, W, 150);
  }
  if (phase.dark > 0) {
    ctx.fillStyle = `rgba(8,24,44,${phase.dark * 0.32})`;
    ctx.fillRect(0, 0, W, H);
  }
  if (view.meter) {
    const m = view.meter;
    drawMeter(ctx, W / 2 - 230, H - 64, 460, m.label, m.value, m.zones, m.marker);
    if (m.sub) {
      ctx.fillStyle = 'rgba(255,233,184,.95)';
      ctx.font = 'italic 15px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(m.sub, W / 2, H - 12);
      ctx.textAlign = 'left';
    }
  }
  if (view.depthHint) {
    ctx.font = '15px Georgia, serif';
    const wHint = Math.min(W - 40, ctx.measureText(view.depthHint).width + 34);
    ctx.fillStyle = 'rgba(10,38,44,.72)';
    ctx.beginPath(); ctx.roundRect(W - 14 - wHint, 14, wHint, 40, 11); ctx.fill();
    ctx.fillStyle = '#ffe9b8';
    ctx.fillText(view.depthHint, W - wHint + 3, 39);
  }
}
