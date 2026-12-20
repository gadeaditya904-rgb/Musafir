/**
 * Magazine-grade, zero-dependency multi-page Tour Brochure PDF 1.4 generator
 * for MUSAFIR. Renders each A4 page onto a high-DPI HTML5 canvas using
 * warm parchment editorial styling (inspired by classic Indian/Alpine tour
 * brochures) and packs the JPEG streams into a valid, shareable .pdf Blob.
 */

import { getMockDb } from '../data/mock/mockStore';
import { getDestinationMedia } from '../data/presentation/destinationMedia';

const PAGE_W = 1240; // A4 @ 150 DPI
const PAGE_H = 1754;
const PDF_W = 595.28; // A4 pt
const PDF_H = 841.89;

const PALETTE = {
  ivory: '#F5EFE3',
  ivoryDeep: '#EDE4D2',
  creamCard: '#FBF7EF',
  tealDark: '#1A3A47',
  tealMid: '#2D5868',
  slateBlue: '#4B7CA3',
  slateBlueLight: '#6B9CC2',
  rosePill: '#C86D74',
  forest: '#1B4B37',
  forestLight: '#28664C',
  crimson: '#8B1E24',
  crimsonLight: '#A83238',
  plum: '#4B355C',
  amber: '#C49A3A',
  amberSoft: '#D7AE52',
  navy: '#0F3D5E',
  ink: '#222831',
  muted: '#525C68',
  border: '#B8AE9A',
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function cleanText(input) {
  return String(input || '')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2022/g, '-')
    .replace(/\u20B9/g, 'INR ')
    .replace(/[^\x09\x0A\x0D\x20-\x7E]/g, '')
    .replace(/[ \t]+/g, ' ')
    .trim();
}

function formatMoney(value, currency = 'INR') {
  const num = Math.round(Number(value || 0));
  const formatted = num.toLocaleString('en-IN');
  return currency === 'INR' ? `INR ${formatted}/-` : `${currency} ${formatted}/-`;
}

function roundRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function wrapLines(ctx, text, maxWidth) {
  const words = cleanText(text).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const lines = [];
  let line = words[0];
  for (let i = 1; i < words.length; i += 1) {
    const test = `${line} ${words[i]}`;
    if (ctx.measureText(test).width <= maxWidth) {
      line = test;
    } else {
      lines.push(line);
      line = words[i];
    }
  }
  lines.push(line);
  return lines;
}

function drawTextWrapped(ctx, text, x, y, maxWidth, lineHeight, maxLines = 99) {
  const lines = wrapLines(ctx, text, maxWidth).slice(0, maxLines);
  lines.forEach((l, i) => ctx.fillText(l, x, y + i * lineHeight));
  return y + lines.length * lineHeight;
}

function drawDottedLine(ctx, x1, y1, x2, y2, color = '#BFB5A2', dash = [4, 5], width = 1.6) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}

function drawParchmentBase(ctx) {
  const grad = ctx.createLinearGradient(0, 0, PAGE_W, PAGE_H);
  grad.addColorStop(0, '#F8F4EB');
  grad.addColorStop(0.5, PALETTE.ivory);
  grad.addColorStop(1, '#EFE7D6');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, PAGE_W, PAGE_H);

  // Subtle corner mist washes
  const glowTL = ctx.createRadialGradient(0, 0, 10, 0, 0, 520);
  glowTL.addColorStop(0, 'rgba(130, 175, 205, 0.28)');
  glowTL.addColorStop(1, 'rgba(130, 175, 205, 0)');
  ctx.fillStyle = glowTL;
  ctx.fillRect(0, 0, 620, 520);

  const glowTR = ctx.createRadialGradient(PAGE_W, 0, 10, PAGE_W, 0, 480);
  glowTR.addColorStop(0, 'rgba(155, 190, 210, 0.25)');
  glowTR.addColorStop(1, 'rgba(155, 190, 210, 0)');
  ctx.fillStyle = glowTR;
  ctx.fillRect(PAGE_W - 580, 0, 580, 480);

  // Fine paper speckle dots
  ctx.fillStyle = 'rgba(140, 125, 100, 0.045)';
  for (let i = 0; i < 180; i += 1) {
    const px = ((i * 7919) % PAGE_W);
    const py = ((i * 6271) % PAGE_H);
    ctx.fillRect(px, py, 2, 2);
  }
}

function drawCornerFlourish(ctx, x, y, sx = 1, sy = 1, color = PALETTE.tealDark) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sx, sy);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2;
  ctx.globalAlpha = 0.72;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(36, 4, 62, 28);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(4, 36, 28, 62);
  ctx.stroke();
  // tiny leaves
  for (const [lx, ly, rot] of [[24, 9, 0.3], [44, 18, 0.5], [9, 24, 1.2], [18, 44, 1.05]]) {
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.ellipse(0, 0, 10, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function drawFrameBorder(ctx, inset = 34, color = PALETTE.tealDark) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 2;
  ctx.strokeRect(inset, inset, PAGE_W - inset * 2, PAGE_H - inset * 2);
  ctx.globalAlpha = 0.28;
  ctx.lineWidth = 1;
  ctx.strokeRect(inset + 8, inset + 8, PAGE_W - (inset + 8) * 2, PAGE_H - (inset + 8) * 2);
  ctx.restore();

  drawCornerFlourish(ctx, inset + 6, inset + 6, 1, 1, color);
  drawCornerFlourish(ctx, PAGE_W - inset - 6, inset + 6, -1, 1, color);
}

function drawEmblemLogo(ctx, cx, cy, r = 64) {
  ctx.save();
  // White badge circle with soft shadow
  ctx.shadowColor = 'rgba(20, 40, 55, 0.2)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowColor = 'transparent';

  // Ring border
  ctx.strokeStyle = PALETTE.tealDark;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(cx, cy, r - 4, 0, Math.PI * 2);
  ctx.stroke();

  // Inner sky wash
  const sky = ctx.createLinearGradient(cx, cy - r, cx, cy + r * 0.25);
  sky.addColorStop(0, '#D8ECF8');
  sky.addColorStop(1, '#F8FCFF');
  ctx.fillStyle = sky;
  ctx.beginPath();
  ctx.arc(cx, cy, r - 7, Math.PI, 0);
  ctx.closePath();
  ctx.fill();

  // Mountain peaks
  ctx.fillStyle = PALETTE.slateBlue;
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.62, cy - r * 0.02);
  ctx.lineTo(cx - r * 0.2, cy - r * 0.56);
  ctx.lineTo(cx + r * 0.05, cy - r * 0.22);
  ctx.lineTo(cx + r * 0.28, cy - r * 0.62);
  ctx.lineTo(cx + r * 0.62, cy - r * 0.02);
  ctx.closePath();
  ctx.fill();

  // Snow caps
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.2, cy - r * 0.56);
  ctx.lineTo(cx - r * 0.34, cy - r * 0.35);
  ctx.lineTo(cx - r * 0.14, cy - r * 0.39);
  ctx.lineTo(cx - r * 0.05, cy - r * 0.33);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(cx + r * 0.28, cy - r * 0.62);
  ctx.lineTo(cx + r * 0.13, cy - r * 0.38);
  ctx.lineTo(cx + r * 0.28, cy - r * 0.44);
  ctx.lineTo(cx + r * 0.44, cy - r * 0.36);
  ctx.closePath();
  ctx.fill();

  // Brand name
  ctx.fillStyle = PALETTE.tealDark;
  ctx.textAlign = 'center';
  ctx.font = `bold ${Math.round(r * 0.26)}px Georgia, serif`;
  ctx.fillText('MUSAFIR', cx, cy + r * 0.28);
  ctx.font = `italic ${Math.round(r * 0.17)}px Georgia, serif`;
  ctx.fillStyle = PALETTE.slateBlue;
  ctx.fillText('AI PLANNER', cx, cy + r * 0.5);

  // Prayer flag accent dots along bottom arc
  const flagColors = ['#3B82F6', '#F8FAFC', '#EF4444', '#16A34A', '#EAB308'];
  flagColors.forEach((c, i) => {
    const fx = cx - 26 + i * 13;
    const fy = cy + r * 0.67 + Math.abs(i - 2) * -1.2;
    ctx.fillStyle = c;
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 0.7;
    ctx.fillRect(fx - 4.5, fy, 9, 10);
    ctx.strokeRect(fx - 4.5, fy, 9, 10);
  });

  ctx.restore();
}

function drawCompassWatermark(ctx, cx, cy, r = 130, alpha = 0.16) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = PALETTE.tealDark;
  ctx.fillStyle = PALETTE.tealDark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.58, 0, Math.PI * 2);
  ctx.stroke();

  // 4-point star
  for (let i = 0; i < 4; i += 1) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 2);
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.9);
    ctx.lineTo(r * 0.12, 0);
    ctx.lineTo(0, -r * 0.18);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.9);
    ctx.lineTo(-r * 0.12, 0);
    ctx.lineTo(0, -r * 0.18);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('N', 0, -r * 1.04);
  ctx.fillText('S', 0, r * 1.04);
  ctx.fillText('E', r * 1.06, 0);
  ctx.fillText('W', -r * 1.08, 0);
  ctx.restore();
}

function drawFlightTrail(ctx, x1, y1, x2, y2) {
  ctx.save();
  ctx.strokeStyle = 'rgba(26, 58, 71, 0.25)';
  ctx.lineWidth = 2.4;
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.bezierCurveTo(x1 + 90, y1 + 40, x2 - 80, y2 + 50, x2, y2);
  ctx.stroke();
  ctx.setLineDash([]);

  // tiny airplane silhouette at end
  ctx.translate(x2, y2);
  ctx.rotate(-0.45);
  ctx.fillStyle = PALETTE.amber;
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-10, -10);
  ctx.lineTo(-4, 0);
  ctx.lineTo(-10, 10);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawPineTree(ctx, x, baseY, h, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, baseY - h);
  ctx.lineTo(x - h * 0.28, baseY - h * 0.35);
  ctx.lineTo(x - h * 0.14, baseY - h * 0.35);
  ctx.lineTo(x - h * 0.34, baseY);
  ctx.lineTo(x + h * 0.34, baseY);
  ctx.lineTo(x + h * 0.14, baseY - h * 0.35);
  ctx.lineTo(x + h * 0.28, baseY - h * 0.35);
  ctx.closePath();
  ctx.fill();
}

function drawMountainHorizon(ctx, baseY, height, colorTop, colorMid, colorFore, withTrees = true) {
  // Distant peaks
  ctx.fillStyle = colorTop;
  ctx.beginPath();
  ctx.moveTo(0, PAGE_H);
  ctx.lineTo(0, baseY - height * 0.3);
  const peaks1 = [120, 290, 440, 620, 810, 990, 1140, 1240];
  const h1 = [0.65, 0.32, 0.85, 0.45, 0.95, 0.42, 0.72, 0.38];
  peaks1.forEach((px, i) => ctx.lineTo(px, baseY - height * h1[i]));
  ctx.lineTo(PAGE_W, PAGE_H);
  ctx.closePath();
  ctx.fill();

  // Mid ridge
  ctx.fillStyle = colorMid;
  ctx.beginPath();
  ctx.moveTo(0, PAGE_H);
  ctx.lineTo(0, baseY - height * 0.15);
  const peaks2 = [160, 350, 560, 740, 940, 1120, 1240];
  const h2 = [0.42, 0.18, 0.52, 0.22, 0.55, 0.26, 0.36];
  peaks2.forEach((px, i) => ctx.lineTo(px, baseY - height * h2[i]));
  ctx.lineTo(PAGE_W, PAGE_H);
  ctx.closePath();
  ctx.fill();

  // Foreground band
  ctx.fillStyle = colorFore;
  ctx.beginPath();
  ctx.moveTo(0, PAGE_H);
  ctx.lineTo(0, baseY + 18);
  ctx.quadraticCurveTo(PAGE_W * 0.28, baseY - 18, PAGE_W * 0.5, baseY + 12);
  ctx.quadraticCurveTo(PAGE_W * 0.75, baseY + 34, PAGE_W, baseY - 6);
  ctx.lineTo(PAGE_W, PAGE_H);
  ctx.closePath();
  ctx.fill();

  if (withTrees) {
    for (const [tx, th] of [
      [42, 95], [92, 130], [148, 80], [202, 108], [248, 65],
      [1015, 72], [1072, 115], [1135, 140], [1192, 102], [1228, 76],
    ]) {
      drawPineTree(ctx, tx, baseY + 36, th, colorFore);
    }
  }
}

function drawHeroArtworkFallback(ctx, x, y, w, h, destName) {
  ctx.save();
  roundRect(ctx, x, y, w, h, 18);
  ctx.clip();

  // Alpine sunset/mist sky
  const sky = ctx.createLinearGradient(x, y, x, y + h * 0.65);
  sky.addColorStop(0, '#B9D6E8');
  sky.addColorStop(0.55, '#E7E9E2');
  sky.addColorStop(1, '#F2DEC2');
  ctx.fillStyle = sky;
  ctx.fillRect(x, y, w, h);

  // Soft sun glow
  const sun = ctx.createRadialGradient(x + w * 0.62, y + h * 0.34, 15, x + w * 0.62, y + h * 0.34, 290);
  sun.addColorStop(0, 'rgba(255, 250, 232, 0.95)');
  sun.addColorStop(1, 'rgba(255, 240, 210, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(x, y, w, h * 0.72);

  // Distant snowy mountain range
  const mBase = y + h * 0.58;
  ctx.fillStyle = '#6C8EA8';
  ctx.beginPath();
  ctx.moveTo(x, mBase);
  ctx.lineTo(x + w * 0.14, y + h * 0.28);
  ctx.lineTo(x + w * 0.28, y + h * 0.44);
  ctx.lineTo(x + w * 0.46, y + h * 0.2);
  ctx.lineTo(x + w * 0.63, y + h * 0.38);
  ctx.lineTo(x + w * 0.79, y + h * 0.24);
  ctx.lineTo(x + w * 0.93, y + h * 0.42);
  ctx.lineTo(x + w, y + h * 0.3);
  ctx.lineTo(x + w, mBase);
  ctx.closePath();
  ctx.fill();

  // Snow highlights
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.beginPath();
  ctx.moveTo(x + w * 0.46, y + h * 0.2);
  ctx.lineTo(x + w * 0.38, y + h * 0.34);
  ctx.lineTo(x + w * 0.46, y + h * 0.31);
  ctx.lineTo(x + w * 0.51, y + h * 0.36);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + w * 0.79, y + h * 0.24);
  ctx.lineTo(x + w * 0.72, y + h * 0.36);
  ctx.lineTo(x + w * 0.79, y + h * 0.33);
  ctx.lineTo(x + w * 0.85, y + h * 0.37);
  ctx.closePath();
  ctx.fill();

  // Mid forested hills
  ctx.fillStyle = '#335D63';
  ctx.beginPath();
  ctx.moveTo(x, mBase + 10);
  ctx.quadraticCurveTo(x + w * 0.25, y + h * 0.44, x + w * 0.52, mBase + 4);
  ctx.quadraticCurveTo(x + w * 0.78, y + h * 0.42, x + w, mBase);
  ctx.lineTo(x + w, mBase + 25);
  ctx.lineTo(x, mBase + 25);
  ctx.closePath();
  ctx.fill();

  // Reflecting winter lake
  const lake = ctx.createLinearGradient(x, mBase, x, y + h);
  lake.addColorStop(0, '#5E8FA4');
  lake.addColorStop(0.5, '#3E6E83');
  lake.addColorStop(1, '#264B59');
  ctx.fillStyle = lake;
  ctx.fillRect(x, mBase + 12, w, h - (mBase + 12));

  // Lake shimmer ripples
  ctx.strokeStyle = 'rgba(255, 250, 235, 0.26)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 16; i += 1) {
    const ry = mBase + 28 + i * 16;
    const rw = 80 + ((i * 53) % 180);
    const rx = x + w * 0.55 - rw / 2 + ((i % 2) ? 35 : -25);
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx + rw, ry);
    ctx.stroke();
  }

  // Stylized wooden boat / shikara silhouette
  const bx = x + w * 0.32;
  const by = y + h * 0.78;
  ctx.fillStyle = '#2A1F18';
  ctx.beginPath();
  ctx.moveTo(bx - 120, by - 12);
  ctx.quadraticCurveTo(bx, by + 30, bx + 135, by - 4);
  ctx.lineTo(bx + 150, by - 22);
  ctx.quadraticCurveTo(bx, by + 10, bx - 108, by - 18);
  ctx.closePath();
  ctx.fill();
  // Canopy
  ctx.fillStyle = '#7E3538';
  roundRect(ctx, bx - 52, by - 78, 118, 56, 10);
  ctx.fill();
  ctx.fillStyle = '#C49A3A';
  ctx.fillRect(bx - 56, by - 82, 126, 7);

  // Small caption chip
  ctx.fillStyle = 'rgba(26, 58, 71, 0.72)';
  roundRect(ctx, x + 28, y + h - 68, 280, 40, 20);
  ctx.fill();
  ctx.fillStyle = '#F5EFE3';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Scenic ${destName} Escape`, x + 50, y + h - 42);

  ctx.restore();
}

function drawCoverImage(ctx, img, x, y, w, h, radius = 18) {
  ctx.save();
  roundRect(ctx, x, y, w, h, radius);
  ctx.clip();
  const ratio = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const nw = img.naturalWidth * ratio;
  const nh = img.naturalHeight * ratio;
  ctx.drawImage(img, x + (w - nw) / 2, y + (h - nh) / 2, nw, nh);
  ctx.restore();
}

function loadImageWithTimeout(src, timeoutMs = 4500) {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = setTimeout(() => {
      img.onload = null;
      img.onerror = null;
      resolve(null);
    }, timeoutMs);
    img.onload = () => {
      clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      clearTimeout(timer);
      resolve(null);
    };
    img.src = src;
  });
}

function drawFeatureIcon(ctx, type, cx, cy, color = PALETTE.tealDark) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (type === 'mountain') {
    ctx.beginPath();
    ctx.moveTo(-28, 16);
    ctx.lineTo(-8, -16);
    ctx.lineTo(4, 2);
    ctx.lineTo(14, -10);
    ctx.lineTo(28, 16);
    ctx.closePath();
    ctx.fill();
  } else if (type === 'pine') {
    drawPineTree(ctx, 0, 20, 44, color);
  } else if (type === 'camera') {
    roundRect(ctx, -22, -12, 44, 30, 6);
    ctx.fill();
    ctx.fillStyle = PALETTE.ivory;
    ctx.beginPath();
    ctx.arc(0, 3, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, 3, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-10, -18, 20, 7);
  } else if (type === 'culture') {
    ctx.beginPath();
    ctx.arc(0, -10, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-24, 14);
    ctx.quadraticCurveTo(0, 24, 24, 14);
    ctx.lineTo(18, 2);
    ctx.lineTo(-18, 2);
    ctx.closePath();
    ctx.fill();
  } else if (type === 'food') {
    ctx.beginPath();
    ctx.arc(0, 2, 18, 0, Math.PI);
    ctx.fill();
    ctx.fillRect(-20, 0, 40, 4);
    for (const sx of [-7, 0, 7]) {
      ctx.beginPath();
      ctx.moveTo(sx, -6);
      ctx.quadraticCurveTo(sx - 3, -14, sx + 2, -20);
      ctx.stroke();
    }
  } else if (type === 'shield') {
    ctx.beginPath();
    ctx.moveTo(0, -22);
    ctx.lineTo(20, -14);
    ctx.lineTo(18, 4);
    ctx.quadraticCurveTo(14, 18, 0, 24);
    ctx.quadraticCurveTo(-14, 18, -18, 4);
    ctx.lineTo(-20, -14);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = PALETTE.ivory;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-8, 1);
    ctx.lineTo(-2, 7);
    ctx.lineTo(9, -6);
    ctx.stroke();
  } else if (type === 'calendar') {
    roundRect(ctx, -18, -14, 36, 32, 5);
    ctx.stroke();
    ctx.fillRect(-18, -14, 36, 10);
    ctx.fillRect(-11, -20, 4, 8);
    ctx.fillRect(7, -20, 4, 8);
  } else if (type === 'plane') {
    ctx.beginPath();
    ctx.moveTo(-20, 8);
    ctx.lineTo(22, -10);
    ctx.lineTo(8, 2);
    ctx.lineTo(14, 14);
    ctx.lineTo(2, 6);
    ctx.lineTo(-10, 12);
    ctx.closePath();
    ctx.fill();
  } else if (type === 'shirt') {
    ctx.beginPath();
    ctx.moveTo(-10, -16);
    ctx.lineTo(-24, -8);
    ctx.lineTo(-16, 4);
    ctx.lineTo(-10, 0);
    ctx.lineTo(-10, 18);
    ctx.lineTo(10, 18);
    ctx.lineTo(10, 0);
    ctx.lineTo(16, 4);
    ctx.lineTo(24, -8);
    ctx.lineTo(10, -16);
    ctx.closePath();
    ctx.fill();
  } else if (type === 'wallet') {
    ctx.beginPath();
    ctx.arc(0, 0, 19, 0, Math.PI * 2);
    ctx.stroke();
    ctx.font = 'bold 20px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('$', 0, 1);
  } else if (type === 'snow') {
    for (let i = 0; i < 6; i += 1) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -18);
      ctx.moveTo(-4, -12);
      ctx.lineTo(0, -8);
      ctx.lineTo(4, -12);
      ctx.stroke();
      ctx.restore();
    }
  } else {
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawCheckBadge(ctx, cx, cy, r, bgColor, symbol = 'check') {
  ctx.save();
  ctx.fillStyle = bgColor;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = Math.max(2.6, r * 0.22);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (symbol === 'check') {
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.42, cy + r * 0.02);
    ctx.lineTo(cx - r * 0.1, cy + r * 0.34);
    ctx.lineTo(cx + r * 0.44, cy - r * 0.3);
    ctx.stroke();
  } else if (symbol === 'x') {
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.34, cy - r * 0.34);
    ctx.lineTo(cx + r * 0.34, cy + r * 0.34);
    ctx.moveTo(cx + r * 0.34, cy - r * 0.34);
    ctx.lineTo(cx - r * 0.34, cy + r * 0.34);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.24, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function resolveBrochureData(messages = [], tripContext = null) {
  let db = { destinations: [], attractions: [] };
  try {
    db = getMockDb() || db;
  } catch {
    db = { destinations: [], attractions: [] };
  }

  const allText = [
    tripContext?.destination || '',
    ...messages.filter((m) => m.role === 'user').map((m) => m.text || ''),
  ]
    .join(' ')
    .toLowerCase();

  // Smart Kashmir alias -> Srinagar/Gulmarg bundle
  let dest = db.destinations.find((d) => allText.includes(d.destination_name.toLowerCase()));
  if (!dest && allText.includes('kashmir')) {
    dest = db.destinations.find((d) => d.destination_id === 'dst_in_srinagar');
  }
  if (!dest && tripContext?.destination) {
    dest = db.destinations.find(
      (d) => d.destination_name.toLowerCase() === String(tripContext.destination).toLowerCase()
    );
  }
  if (!dest) {
    dest = db.destinations.find((d) => d.destination_id === 'dst_in_manali') || db.destinations[0];
  }

  const displayName =
    allText.includes('kashmir') && dest?.destination_id === 'dst_in_srinagar'
      ? 'Kashmir'
      : dest?.destination_name || tripContext?.destination || 'Manali';

  const media = dest ? getDestinationMedia(dest.destination_id) : {};
  const attractions = dest
    ? db.attractions.filter((a) => a.destination_id === dest.destination_id)
    : [];

  const startMonth = MONTHS[(dest?.best_season?.start_month || 12) - 1] || 'Dec';
  const endMonth = MONTHS[(dest?.best_season?.end_month || 2) - 1] || 'Feb';
  const bestSeasonLabel = `${startMonth} - ${endMonth}`;
  const currency = tripContext?.currency || dest?.currency || 'INR';
  const dailyBudget = Number(dest?.average_budget || 4800);
  const days = 5;
  const nights = 4;
  const baseDouble = Math.max(dailyBudget * days, 14999);

  // Build 5-day itinerary grounded in real attractions
  const pick = (i, fallback) => attractions[i]?.attraction_name || fallback;
  const note = (i, fallback) => attractions[i]?.notes || fallback;

  const itineraryDays = [
    {
      day: 1,
      title: `Arrival in ${displayName} & Old Town Charm`,
      meals: 'Dinner',
      bullets: [
        `Arrive in ${displayName} and transfer to your heated hotel/resort; complete check-in and acclimatize.`,
        `Relaxed afternoon stroll through local market lanes, cozy cafés, and ${pick(0, 'town promenade')}.`,
        `Brief orientation on winter road advisories, layering tips, and next-day weather window.`,
        `Overnight stay in ${displayName}.`,
      ],
    },
    {
      day: 2,
      title: `${displayName} Signature Highlights`,
      meals: 'Breakfast & Dinner',
      bullets: [
        `Start early after breakfast for ${pick(0, 'the signature morning viewpoint')} (${note(0, 'clearest visibility between 08:30 and 12:30')}).`,
        `Continue to ${pick(1, 'scenic valley & landmark stops')} with photo breaks along the ridge.`,
        `Late afternoon leisure at warm local cafés or artisan handicraft stores.`,
        `Overnight stay in ${displayName}.`,
      ],
    },
    {
      day: 3,
      title: `Snow & High-Altitude Excursion`,
      meals: 'Breakfast & Dinner',
      bullets: [
        `Full-day winter excursion covering ${pick(2, 'snow-draped alpine slopes')} and ${pick(3, 'panoramic mountain viewpoints')}.`,
        `Optional snow activities (gondola / skiing / sledging) subject to local weather & wind clearance.`,
        `Keep an indoor backup café or cultural gallery ready in case afternoon squalls develop.`,
        `Return to hotel for a warm dinner & overnight stay in ${displayName}.`,
      ],
    },
    {
      day: 4,
      title: `Culture, Local Cuisine & Heritage`,
      meals: 'Breakfast & Dinner',
      bullets: [
        `Visit ${pick(4, 'historic temples, gardens & lakeside heritage spots')} at a relaxed pace.`,
        `Experience authentic regional winter cuisine and traditional warm beverages.`,
        `Evening souvenir shopping for local woollens, handicrafts, and specialty treats.`,
        `Overnight stay in ${displayName}.`,
      ],
    },
    {
      day: 5,
      title: `Departure with Timeless Memories`,
      meals: 'Breakfast',
      bullets: [
        `Enjoy a hearty breakfast and complete hotel check-out by 11:00 AM.`,
        `Keep buffer time for winter road transfers to the airport or railway station.`,
        `Share your MUSAFIR summary & photos with your group — see you on the next journey!`,
      ],
    },
  ];

  const mustVisit = (attractions.length >= 4 ? attractions : [
    { attraction_name: pick(0, 'Signature Peak'), notes: 'Breathtaking winter vistas' },
    { attraction_name: pick(1, 'Scenic Valley'), notes: 'Snow-lined pine meadows' },
    { attraction_name: pick(2, 'Alpine Lake / River'), notes: 'Crisp morning reflections' },
    { attraction_name: pick(3, 'Heritage Landmark'), notes: 'Timeless local architecture' },
    { attraction_name: pick(4, 'Old Town Bazaar'), notes: 'Handicrafts & warm cafés' },
    { attraction_name: pick(5, 'Sunset Ridge'), notes: 'Golden hour alpine views' },
  ]).slice(0, 6);

  return {
    dest,
    displayName,
    country: dest?.country || 'India',
    region: dest?.state_region || 'Himalayas',
    tagline: media.tagline || `Snow-draped peaks, cozy stays, and unforgettable winter memories in ${displayName}.`,
    heroUrl: media.imageUrl || null,
    bestSeasonLabel,
    tempRange: `${dest?.temperature_range?.min_c ?? -4}°C to ${dest?.temperature_range?.max_c ?? 8}°C`,
    currency,
    days,
    nights,
    travellers: tripContext?.travellers || 'Group Friendly',
    itineraryDays,
    mustVisit,
    tips: media.travelTips || [
      'Pack thermal base layers, windproof outer shell, and waterproof snow boots.',
      'Start high-altitude sightseeing before 09:00 AM for clearest mountain visibility.',
    ],
    advisory: media.advisory || 'Weather conditions in winter regions may affect mountain passes and ropeway timings.',
    pricing: {
      quad: Math.round(baseDouble * 0.85),
      triple: Math.round(baseDouble * 0.94),
      double: Math.round(baseDouble),
      premiumQuad: Math.round(baseDouble * 1.12),
      premiumTriple: Math.round(baseDouble * 1.24),
      premiumDouble: Math.round(baseDouble * 1.38),
      firstInst: Math.round(baseDouble * 0.3),
      secondInst: Math.round(baseDouble * 0.4),
    },
    chatHighlights: messages
      .filter((m) => !m.isError && m.id !== 'welcome')
      .slice(-4),
  };
}

function makeCanvas() {
  const canvas = document.createElement('canvas');
  canvas.width = PAGE_W;
  canvas.height = PAGE_H;
  const ctx = canvas.getContext('2d');
  return { canvas, ctx };
}

/* ---------------- PAGE 1: COVER POSTER ---------------- */
function renderCoverPage(data, heroImg) {
  const { canvas, ctx } = makeCanvas();
  drawParchmentBase(ctx);
  drawFrameBorder(ctx, 32, PALETTE.tealDark);

  // Emblem
  drawEmblemLogo(ctx, PAGE_W / 2, 134, 72);

  // Lead italic line
  ctx.strokeStyle = PALETTE.tealDark;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(250, 268);
  ctx.lineTo(395, 268);
  ctx.moveTo(845, 268);
  ctx.lineTo(990, 268);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.tealDark;
  ctx.font = 'italic 36px Georgia, serif';
  ctx.fillText('Experience Winter Like Never Before', PAGE_W / 2, 280);

  // Small peak silhouette above title
  ctx.fillStyle = '#4B6B7C';
  ctx.beginPath();
  ctx.moveTo(PAGE_W / 2 - 190, 360);
  ctx.lineTo(PAGE_W / 2 - 80, 312);
  ctx.lineTo(PAGE_W / 2 - 15, 342);
  ctx.lineTo(PAGE_W / 2 + 20, 300);
  ctx.lineTo(PAGE_W / 2 + 110, 346);
  ctx.lineTo(PAGE_W / 2 + 195, 360);
  ctx.closePath();
  ctx.fill();

  // Giant bold title
  const upperName = data.displayName.toUpperCase();
  const titleSize = upperName.length > 9 ? 118 : 158;
  ctx.fillStyle = PALETTE.tealDark;
  ctx.font = `bold ${titleSize}px Georgia, serif`;
  ctx.fillText(upperName, PAGE_W / 2, 500);

  // Subtitle lines
  ctx.strokeStyle = PALETTE.tealDark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(260, 560);
  ctx.lineTo(435, 560);
  ctx.moveTo(805, 560);
  ctx.lineTo(980, 560);
  ctx.stroke();
  ctx.font = 'bold 30px Arial, sans-serif';
  ctx.fillStyle = PALETTE.tealDark;
  ctx.fillText('TOUR ITINERARY', PAGE_W / 2, 571);

  ctx.font = 'bold 24px Arial, sans-serif';
  ctx.fillStyle = PALETTE.tealMid;
  ctx.fillText('BREATHTAKING LANDSCAPES. TIMELESS MEMORIES.', PAGE_W / 2, 622);

  ctx.font = 'italic 38px Georgia, serif';
  ctx.fillStyle = PALETTE.tealDark;
  ctx.fillText('All in One Journey.', PAGE_W / 2, 678);

  // Decorative divider
  ctx.strokeStyle = PALETTE.amber;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(520, 704);
  ctx.lineTo(720, 704);
  ctx.stroke();
  ctx.fillStyle = PALETTE.amber;
  ctx.beginPath();
  ctx.moveTo(620, 694);
  ctx.lineTo(630, 704);
  ctx.lineTo(620, 714);
  ctx.lineTo(610, 704);
  ctx.closePath();
  ctx.fill();

  // Large hero panel
  const hx = 64;
  const hy = 744;
  const hw = PAGE_W - 128;
  const hh = 560;
  ctx.save();
  ctx.shadowColor = 'rgba(20, 42, 56, 0.24)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 10;
  roundRect(ctx, hx, hy, hw, hh, 20);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.restore();

  if (heroImg) {
    drawCoverImage(ctx, heroImg, hx, hy, hw, hh, 20);
    // Soft bottom vignette
    const vig = ctx.createLinearGradient(0, hy + hh * 0.65, 0, hy + hh);
    vig.addColorStop(0, 'rgba(20, 42, 56, 0)');
    vig.addColorStop(1, 'rgba(18, 40, 52, 0.52)');
    roundRect(ctx, hx, hy, hw, hh, 20);
    ctx.fillStyle = vig;
    ctx.fill();
  } else {
    drawHeroArtworkFallback(ctx, hx, hy, hw, hh, data.displayName);
  }
  ctx.strokeStyle = 'rgba(26, 58, 71, 0.35)';
  ctx.lineWidth = 2.5;
  roundRect(ctx, hx, hy, hw, hh, 20);
  ctx.stroke();

  // Bottom-left hero duration pill
  ctx.fillStyle = 'rgba(26, 58, 71, 0.85)';
  roundRect(ctx, hx + 28, hy + hh - 64, 290, 42, 21);
  ctx.fill();
  ctx.fillStyle = '#F5EFE3';
  ctx.font = 'bold 18px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${data.nights} NIGHTS  |  ${data.days} DAYS`, hx + 173, hy + hh - 37);

  // 6-item bottom feature icon strip
  const features = [
    { icon: 'mountain', label: 'MAJESTIC\nMOUNTAINS' },
    { icon: 'pine', label: 'SCENIC VALLEYS &\nPRISTINE BEAUTY' },
    { icon: 'camera', label: 'UNFORGETTABLE\nEXPERIENCES' },
    { icon: 'culture', label: 'CULTURE &\nHOSPITALITY' },
    { icon: 'food', label: 'DELICIOUS CUISINE &\nLOCAL FLAVORS' },
    { icon: 'shield', label: 'SAFE & COMFORTABLE\nTRAVEL' },
  ];
  const stripY = 1396;
  const colW = (PAGE_W - 108) / features.length;
  features.forEach((f, i) => {
    const cx = 54 + colW * i + colW / 2;
    drawFeatureIcon(ctx, f.icon, cx, stripY, PALETTE.tealDark);
    ctx.fillStyle = PALETTE.tealDark;
    ctx.font = 'bold 14.5px Arial, sans-serif';
    ctx.textAlign = 'center';
    f.label.split('\n').forEach((line, li) => {
      ctx.fillText(line, cx, stripY + 46 + li * 19);
    });
  });

  // Forest silhouette footer
  drawMountainHorizon(ctx, 1630, 140, '#A5B9B5', '#688580', '#2D4D4A', true);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#F5EFE3';
  ctx.font = 'italic 30px Georgia, serif';
  ctx.fillText(`${data.displayName} Awaits,`, PAGE_W / 2, 1676);
  ctx.font = 'italic 26px Georgia, serif';
  ctx.fillText("Let's Create Memories to Treasure Forever.", PAGE_W / 2, 1712);

  return canvas;
}

/* ---------------- PAGE 2: DISCOVER / OVERVIEW ---------------- */
function renderDiscoverPage(data, heroImg) {
  const { canvas, ctx } = makeCanvas();
  drawParchmentBase(ctx);
  drawFrameBorder(ctx, 28, PALETTE.tealDark);

  // Header area
  drawEmblemLogo(ctx, 128, 134, 62);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.tealMid;
  ctx.font = 'italic 34px Georgia, serif';
  ctx.fillText('Discover the Magic of', PAGE_W / 2 + 20, 112);

  const upper = data.displayName.toUpperCase();
  ctx.fillStyle = PALETTE.navy;
  ctx.font = `bold ${upper.length > 9 ? 92 : 114}px Georgia, serif`;
  ctx.fillText(upper, PAGE_W / 2 + 20, 212);

  ctx.font = 'bold 20px Arial, sans-serif';
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('MESMERIZING LANDSCAPES. RICH CULTURE. TIMELESS BEAUTY.', PAGE_W / 2, 260);

  // Small thumbnail top right
  if (heroImg) {
    drawCoverImage(ctx, heroImg, PAGE_W - 236, 70, 172, 124, 14);
  } else {
    drawHeroArtworkFallback(ctx, PAGE_W - 236, 70, 172, 124, data.displayName);
  }
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 4;
  roundRect(ctx, PAGE_W - 236, 70, 172, 124, 14);
  ctx.stroke();

  // Left card: MUST VISIT PLACES (2x3 grid)
  const lx = 58;
  const ly = 304;
  const lw = 610;
  const lh = 560;
  roundRect(ctx, lx, ly, lw, lh, 20);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(26, 58, 71, 0.25)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.tealDark;
  ctx.font = 'bold 23px Arial, sans-serif';
  ctx.fillText('---  MUST VISIT PLACES  ---', lx + lw / 2, ly + 42);

  const cardW = 178;
  const cardH = 220;
  const tints = ['#4B7CA3', '#2D5868', '#5E7C6B', '#7B6478', '#3F6B88', '#8C624A'];
  data.mustVisit.slice(0, 6).forEach((place, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const px = lx + 26 + col * (cardW + 14);
    const py = ly + 66 + row * (cardH + 22);

    roundRect(ctx, px, py, cardW, cardH, 14);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = 'rgba(26, 58, 71, 0.14)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Mini scenic header block (real photo when available, gradient fallback)
    ctx.save();
    roundRect(ctx, px + 8, py + 8, cardW - 16, 108, 10);
    ctx.clip();
    if (heroImg && heroImg.width > 0 && heroImg.height > 0) {
      const boxW = cardW - 16;
      const boxH = 108;
      const scale = Math.max(boxW / heroImg.width, boxH / heroImg.height) * (1.08 + (i % 3) * 0.08);
      const sw = heroImg.width * scale;
      const sh = heroImg.height * scale;
      const ox = px + 8 + (boxW - sw) * ((i % 3) * 0.4);
      const oy = py + 8 + (boxH - sh) * (((i + 1) % 2) * 0.5);
      ctx.drawImage(heroImg, ox, oy, sw, sh);
    } else {
      const pg = ctx.createLinearGradient(px, py + 8, px + cardW, py + 116);
      pg.addColorStop(0, tints[i % tints.length]);
      pg.addColorStop(1, '#1A3A47');
      ctx.fillStyle = pg;
      ctx.fillRect(px + 8, py + 8, cardW - 16, 108);

      // Tiny mountain icon fallback
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.beginPath();
      ctx.moveTo(px + cardW / 2 - 42, py + 94);
      ctx.lineTo(px + cardW / 2 - 12, py + 44);
      ctx.lineTo(px + cardW / 2 + 8, py + 72);
      ctx.lineTo(px + cardW / 2 + 24, py + 54);
      ctx.lineTo(px + cardW / 2 + 44, py + 94);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Name & note
    ctx.fillStyle = PALETTE.tealDark;
    ctx.font = 'bold 14.5px Arial, sans-serif';
    ctx.textAlign = 'center';
    const shortName = cleanText(place.attraction_name || 'Scenic Spot');
    ctx.fillText(shortName.length > 18 ? `${shortName.slice(0, 17)}...` : shortName, px + cardW / 2, py + 140);

    ctx.fillStyle = PALETTE.muted;
    ctx.font = '12.5px Arial, sans-serif';
    drawTextWrapped(ctx, place.notes || 'Top winter highlight.', px + cardW / 2, py + 162, cardW - 22, 16, 3);
  });

  // Right card: AT A GLANCE
  const rx = 696;
  const ry = 304;
  const rw = 486;
  const rh = 560;
  roundRect(ctx, rx, ry, rw, rh, 20);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(26, 58, 71, 0.25)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.tealDark;
  ctx.font = 'bold 23px Arial, sans-serif';
  ctx.fillText(`---  ${upper} AT A GLANCE  ---`, rx + rw / 2, ry + 42);

  const glanceItems = [
    { icon: 'mountain', text: `Situated in ${data.region}, ${data.country} with dramatic winter panoramas.` },
    { icon: 'snow', text: `Typical winter temperatures range from ${data.tempRange}.` },
    { icon: 'calendar', text: `Prime travel season: ${data.bestSeasonLabel} (${data.nights}N / ${data.days}D).` },
    { icon: 'food', text: 'Warm local cuisine, hillside cafés, and curated cultural experiences.' },
    { icon: 'shield', text: 'Weather-adaptive itinerary with sheltered indoor backup options.' },
  ];
  glanceItems.forEach((g, i) => {
    const gy = ry + 98 + i * 92;
    drawFeatureIcon(ctx, g.icon, rx + 56, gy + 12, PALETTE.navy);
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.ink;
    ctx.font = '17px Georgia, serif';
    drawTextWrapped(ctx, g.text, rx + 104, gy + 6, rw - 132, 24, 3);
    if (i < glanceItems.length - 1) {
      drawDottedLine(ctx, rx + 34, gy + 58, rx + rw - 34, gy + 58);
    }
  });

  // Middle band: CULTURE & HERITAGE medallions
  const my = 918;
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.tealDark;
  ctx.font = 'bold 24px Arial, sans-serif';
  ctx.fillText('---  CULTURE, WINTER & HERITAGE  ---', PAGE_W / 2, my);

  const medallions = [
    { title: 'WARM\nHOSPITALITY', desc: 'Friendly local hosts & cozy stays', color: '#4B7CA3', icon: 'culture' },
    { title: 'WINTER\nADVENTURE', desc: 'Skiing, gondola & snow trails', color: '#2D5868', icon: 'mountain' },
    { title: 'LOCAL\nCUISINE', desc: 'Authentic regional winter dishes', color: '#8C624A', icon: 'food' },
    { title: 'COZY\nSTAYS', desc: 'Heated boutique hotels & resorts', color: '#4B355C', icon: 'pine' },
    { title: 'SCENIC\nVIEWS', desc: 'Golden hour lakes & ridges', color: '#1B4B37', icon: 'camera' },
    { title: 'SAFE\nTRAVEL', desc: 'Verified routes & weather alerts', color: '#0F3D5E', icon: 'shield' },
  ];
  const mColW = (PAGE_W - 116) / medallions.length;
  medallions.forEach((m, i) => {
    const cx = 58 + mColW * i + mColW / 2;
    const cy = my + 90;
    ctx.fillStyle = m.color;
    ctx.beginPath();
    ctx.arc(cx, cy, 56, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 4;
    ctx.stroke();
    drawFeatureIcon(ctx, m.icon, cx, cy, '#FFFFFF');

    ctx.fillStyle = PALETTE.tealDark;
    ctx.font = 'bold 14.5px Arial, sans-serif';
    m.title.split('\n').forEach((line, li) => ctx.fillText(line, cx, cy + 82 + li * 18));
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '12.5px Arial, sans-serif';
    drawTextWrapped(ctx, m.desc, cx, cy + 124, mColW - 14, 16, 2);
  });

  // Bottom dual columns: UNFORGETTABLE EXPERIENCES & BEST TIME TO VISIT
  const by = 1220;
  // Left
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.tealDark;
  ctx.font = 'bold 21px Arial, sans-serif';
  ctx.fillText('---  UNFORGETTABLE EXPERIENCES  ---', 64, by);
  const experiences = [
    `Explore ${data.displayName}'s iconic winter viewpoints at sunrise.`,
    'Pair high-altitude excursions with sheltered local cafés.',
    'Capture postcard mountain ridges & crisp evening skies.',
    'Enjoy hearty regional dishes in warm heritage dining rooms.',
    'Travel seamlessly with live MUSAFIR weather pivots.',
  ];
  experiences.forEach((exp, i) => {
    const ey = by + 44 + i * 48;
    drawCheckBadge(ctx, 78, ey - 5, 11, PALETTE.slateBlue, 'check');
    ctx.fillStyle = PALETTE.ink;
    ctx.font = '16.5px Georgia, serif';
    drawTextWrapped(ctx, exp, 102, ey, 490, 22, 2);
  });

  // Right
  const bx2 = 668;
  ctx.fillStyle = PALETTE.tealDark;
  ctx.font = 'bold 21px Arial, sans-serif';
  ctx.fillText('---  BEST TIME TO VISIT  ---', bx2, by);
  const seasons = [
    { name: 'SPRING (MAR - MAY)', desc: 'Fresh blooms, pleasant days & clear valley views.' },
    { name: 'SUMMER (JUN - AUG)', desc: 'Ideal for sightseeing, treks & outdoor routes.' },
    { name: 'AUTUMN (SEP - NOV)', desc: 'Golden foliage, crisp mornings & fewer crowds.' },
    { name: 'WINTER (DEC - FEB)', desc: 'Peak snow landscapes, skiing & cozy winter escapes!' },
  ];
  seasons.forEach((s, i) => {
    const sy = by + 44 + i * 62;
    const isWinter = i === 3;
    if (isWinter) {
      roundRect(ctx, bx2 - 12, sy - 24, 514, 54, 10);
      ctx.fillStyle = 'rgba(75, 124, 163, 0.14)';
      ctx.fill();
    }
    drawFeatureIcon(ctx, isWinter ? 'snow' : 'pin', bx2 + 12, sy - 2, isWinter ? PALETTE.navy : PALETTE.tealMid);
    ctx.fillStyle = isWinter ? PALETTE.navy : PALETTE.tealDark;
    ctx.font = 'bold 15px Arial, sans-serif';
    ctx.fillText(s.name, bx2 + 44, sy - 6);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '14px Georgia, serif';
    ctx.fillText(s.desc, bx2 + 44, sy + 16);
  });

  // Essential travel info footer bar
  const ey = 1524;
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.tealDark;
  ctx.font = 'bold 21px Arial, sans-serif';
  ctx.fillText('---  ESSENTIAL TRAVEL INFORMATION  ---', PAGE_W / 2, ey);

  roundRect(ctx, 56, ey + 22, PAGE_W - 112, 92, 16);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(26, 58, 71, 0.25)';
  ctx.lineWidth = 2;
  ctx.stroke();

  const essentials = [
    { icon: 'calendar', k: 'BEST SEASON', v: data.bestSeasonLabel },
    { icon: 'plane', k: 'TEMPERATURE', v: data.tempRange },
    { icon: 'shirt', k: 'CLOTHING', v: 'Warm thermal layers' },
    { icon: 'wallet', k: 'CURRENCY', v: `${data.currency} accepted` },
    { icon: 'shield', k: 'PLAN MODE', v: 'Weather-Adaptive' },
  ];
  const eColW = (PAGE_W - 136) / essentials.length;
  essentials.forEach((item, i) => {
    const ex = 68 + eColW * i + eColW / 2;
    drawFeatureIcon(ctx, item.icon, ex - 60, ey + 68, PALETTE.tealDark);
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.tealDark;
    ctx.font = 'bold 13px Arial, sans-serif';
    ctx.fillText(item.k, ex - 26, ey + 62);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '13.5px Georgia, serif';
    ctx.fillText(item.v, ex - 26, ey + 84);
  });

  drawMountainHorizon(ctx, 1690, 95, '#A9BCC7', '#557A8E', '#1F3F4F', false);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#F5EFE3';
  ctx.font = 'italic 24px Georgia, serif';
  ctx.fillText(`${data.displayName} is not just a place, it's a feeling you carry forever.`, PAGE_W / 2, 1712);

  return canvas;
}

/* ---------------- PAGES 3 & 4: DAY-BY-DAY ITINERARY ---------------- */
function renderItineraryPage(data, daysSlice, isFirstSlice) {
  const { canvas, ctx } = makeCanvas();
  drawParchmentBase(ctx);

  // Decorative side vertical rules
  ctx.strokeStyle = 'rgba(26, 58, 71, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(46, 150);
  ctx.lineTo(46, 1180);
  ctx.moveTo(PAGE_W - 46, 150);
  ctx.lineTo(PAGE_W - 46, 1180);
  ctx.stroke();

  drawCornerFlourish(ctx, 32, 32, 1.35, 1.35, PALETTE.tealDark);
  drawCornerFlourish(ctx, PAGE_W - 32, 32, -1.35, 1.35, PALETTE.tealDark);

  // Top centered emblem
  drawEmblemLogo(ctx, PAGE_W / 2, 108, 60);

  // Left tagline
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.tealDark;
  ctx.font = '18px Georgia, serif';
  ctx.fillText('Same Earth', 195, 150);
  ctx.font = 'italic 29px Georgia, serif';
  ctx.fillText('More Beautiful', 195, 186);
  ctx.font = 'bold 16px Arial, sans-serif';
  ctx.fillText(`IN  ${data.displayName.toUpperCase()}`, 195, 214);

  // Right tagline
  ctx.font = 'italic 24px Georgia, serif';
  ctx.fillStyle = PALETTE.tealDark;
  ctx.fillText('Mountains', PAGE_W - 195, 146);
  ctx.fillText('Meadows', PAGE_W - 195, 174);
  ctx.fillText('Memories', PAGE_W - 195, 202);
  ctx.fillText('Forever', PAGE_W - 195, 230);

  if (isFirstSlice) {
    ctx.fillStyle = PALETTE.crimson;
    ctx.font = 'bold 34px Georgia, serif';
    ctx.fillText(`${data.nights} Nights  ${data.days} Days`, PAGE_W / 2, 234);
  }

  let y = isFirstSlice ? 300 : 280;
  daysSlice.forEach((d) => {
    // Day slate-blue pill header
    const pillText = `DAY ${d.day} :  ${d.title}`;
    ctx.font = 'italic bold 31px Georgia, serif';
    const pw = Math.min(PAGE_W - 180, Math.max(460, ctx.measureText(pillText).width + 64));
    roundRect(ctx, 106, y, pw, 58, 16);
    ctx.fillStyle = PALETTE.slateBlue;
    ctx.fill();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(pillText, 134, y + 40);
    y += 88;

    // Bullets
    d.bullets.forEach((b) => {
      ctx.fillStyle = PALETTE.crimson;
      ctx.beginPath();
      ctx.arc(124, y - 6, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.ink;
      ctx.font = '23px Georgia, serif';
      y = drawTextWrapped(ctx, b, 144, y, PAGE_W - 246, 33, 4);
      y += 12;
    });

    // Coral-rose Meals pill
    y += 6;
    const mealLabel = `Meals : ${d.meals}`;
    ctx.font = 'bold 21px Arial, sans-serif';
    const mw = ctx.measureText(mealLabel).width + 38;
    roundRect(ctx, 106, y - 24, mw, 38, 10);
    ctx.fillStyle = PALETTE.rosePill;
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(mealLabel, 125, y + 2);
    y += 74;
  });

  // Bottom decorative alpine valley illustration
  drawMountainHorizon(ctx, 1590, 260, '#CAD8E0', '#8EA8B8', '#416575', true);

  // Wooden signpost illustration right side
  ctx.save();
  ctx.fillStyle = '#5D4037';
  ctx.fillRect(PAGE_W - 360, 1400, 18, 200);
  ['Explore', 'Experience', 'Belong'].forEach((word, i) => {
    ctx.save();
    ctx.translate(PAGE_W - 350, 1425 + i * 48);
    ctx.rotate(i % 2 === 0 ? -0.07 : 0.06);
    roundRect(ctx, -84, -18, 168, 34, 6);
    ctx.fillStyle = '#704C3C';
    ctx.fill();
    ctx.fillStyle = '#F5EFE3';
    ctx.font = 'italic bold 18px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(word, 0, 5);
    ctx.restore();
  });
  ctx.restore();

  // Left poetic caption
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.ivory;
  ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText('REAL PLACES', 78, 1646);
  ctx.fillText('REAL PEOPLE', 78, 1672);
  ctx.fillText('TIMELESS BEAUTY', 78, 1698);

  // Right destination stamp
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.ivory;
  ctx.font = 'italic bold 54px Georgia, serif';
  ctx.fillText(data.displayName, PAGE_W - 76, 1674);
  ctx.font = 'bold 15px Arial, sans-serif';
  ctx.fillText('A FEELING LIKE NO OTHER', PAGE_W - 76, 1702);

  return canvas;
}

/* ---------------- PAGE 5: TOUR COST & INSTALMENTS ---------------- */
function renderCostPage(data) {
  const { canvas, ctx } = makeCanvas();
  drawParchmentBase(ctx);
  drawFlightTrail(ctx, 20, 180, 290, 96);
  drawCompassWatermark(ctx, PAGE_W - 150, 170, 128, 0.17);
  drawCompassWatermark(ctx, 160, 1180, 136, 0.1);

  drawEmblemLogo(ctx, PAGE_W / 2, 118, 66);

  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.navy;
  ctx.font = 'italic bold 74px Georgia, serif';
  ctx.fillText('Tour Cost', PAGE_W / 2, 296);

  ctx.font = 'bold 28px Arial, sans-serif';
  ctx.fillStyle = PALETTE.tealMid;
  ctx.fillText('Transparent Price,  Unforgettable Memories', PAGE_W / 2, 348);

  roundRect(ctx, 290, 376, PAGE_W - 580, 44, 22);
  ctx.fillStyle = PALETTE.navy;
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 18px Arial, sans-serif';
  ctx.fillText('CHOOSE THE PACKAGE THAT SUITS YOU THE BEST', PAGE_W / 2, 405);

  // 3-Column pricing cards
  const cols = [
    {
      header: 'ROOM SHARING',
      rows: [
        { label: 'QUAD SHARING', bg: PALETTE.amberSoft, fg: PALETTE.ink },
        { label: 'TRIPLE SHARING', bg: PALETTE.navy, fg: '#FFFFFF' },
        { label: 'DOUBLE SHARING', bg: PALETTE.amberSoft, fg: PALETTE.ink },
      ],
    },
    {
      header: 'STANDARD WINTER',
      rows: [
        { label: formatMoney(data.pricing.quad, data.currency), bg: PALETTE.amberSoft, fg: PALETTE.ink },
        { label: formatMoney(data.pricing.triple, data.currency), bg: PALETTE.navy, fg: '#FFFFFF' },
        { label: formatMoney(data.pricing.double, data.currency), bg: PALETTE.amberSoft, fg: PALETTE.ink },
      ],
    },
    {
      header: 'PREMIUM DELUXE',
      rows: [
        { label: formatMoney(data.pricing.premiumQuad, data.currency), bg: PALETTE.amberSoft, fg: PALETTE.ink },
        { label: formatMoney(data.pricing.premiumTriple, data.currency), bg: PALETTE.navy, fg: '#FFFFFF' },
        { label: formatMoney(data.pricing.premiumDouble, data.currency), bg: PALETTE.amberSoft, fg: PALETTE.ink },
      ],
    },
  ];
  const cw = 356;
  const cxStart = 58;
  const cy = 482;
  cols.forEach((col, i) => {
    const x = cxStart + i * (cw + 28);
    roundRect(ctx, x, cy, cw, 286, 18);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.fill();
    ctx.strokeStyle = PALETTE.crimson;
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Header band
    roundRect(ctx, x, cy, cw, 62, 16);
    ctx.fillStyle = PALETTE.crimson;
    ctx.fill();
    ctx.fillRect(x, cy + 44, cw, 18);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 23px Arial, sans-serif';
    ctx.fillText(col.header, x + cw / 2, cy + 40);

    col.rows.forEach((r, ri) => {
      const ry = cy + 84 + ri * 64;
      roundRect(ctx, x + 22, ry, cw - 44, 48, 24);
      ctx.fillStyle = r.bg;
      ctx.fill();
      ctx.fillStyle = r.fg;
      ctx.font = 'bold 22px Arial, sans-serif';
      ctx.fillText(r.label, x + cw / 2, ry + 32);
    });
  });

  // Instalment schedule table
  const tx = 200;
  const ty = 852;
  const tw = PAGE_W - 400;
  const rowH = 74;

  // Header
  ctx.fillStyle = '#9E4026';
  ctx.fillRect(tx, ty, 330, rowH);
  ctx.fillStyle = PALETTE.navy;
  ctx.fillRect(tx + 334, ty, tw - 334, rowH);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 24px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('INSTALMENT', tx + 165, ty + 46);
  ctx.fillText('QUAD / TRIPLE / DOUBLE SHARING', tx + 334 + (tw - 334) / 2, ty + 46);

  const instRows = [
    ['1st Instalment', `${formatMoney(data.pricing.firstInst, data.currency)} (30% Advance)`],
    ['2nd Instalment', `${formatMoney(data.pricing.secondInst, data.currency)} (40% Pre-Trip)`],
    ['3rd Instalment', 'Remaining Balance (15 days prior)'],
  ];
  instRows.forEach((pair, ri) => {
    const ry = ty + (ri + 1) * (rowH + 4);
    ctx.fillStyle = PALETTE.navy;
    ctx.fillRect(tx, ry, 330, rowH);
    ctx.fillStyle = '#C9A255';
    ctx.fillRect(tx + 334, ry, tw - 334, rowH);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 23px Georgia, serif';
    ctx.fillText(pair[0], tx + 165, ry + 45);
    ctx.font = 'bold 24px Arial, sans-serif';
    ctx.fillText(pair[1], tx + 334 + (tw - 334) / 2, ry + 45);
  });

  // Please Note box
  const ny = 1236;
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.navy;
  ctx.font = 'bold 26px Arial, sans-serif';
  ctx.fillText('PLEASE NOTE', 96, ny);
  const notes = [
    'Estimated package prices are calculated per traveller based on MUSAFIR budget benchmarks.',
    'First instalment confirms hotels, heated rooms, and winter local transfers.',
    'Rates may vary for peak holiday dates (Christmas / New Year) and optional excursions.',
    'Group discounts apply automatically for 6+ travellers.',
  ];
  notes.forEach((n, i) => {
    ctx.fillStyle = PALETTE.navy;
    ctx.beginPath();
    ctx.arc(106, ny + 38 + i * 38, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.ink;
    ctx.font = '21px Georgia, serif';
    ctx.fillText(n, 126, ny + 45 + i * 38);
  });

  // Horizon footer
  drawMountainHorizon(ctx, 1650, 180, '#B9CBD4', '#6E91A1', '#2B4B59', true);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#F5EFE3';
  ctx.font = 'bold 17px Arial, sans-serif';
  ctx.fillText('MUSAFIR  |  Transparent Group Travel Estimator', PAGE_W / 2, 1712);

  return canvas;
}

/* ---------------- PAGE 6: INCLUSIONS & EXCLUSIONS ---------------- */
function renderInclusionsExclusionsPage(data) {
  const { canvas, ctx } = makeCanvas();
  drawParchmentBase(ctx);
  drawFlightTrail(ctx, 20, 180, 290, 96);
  drawCompassWatermark(ctx, PAGE_W - 150, 170, 120, 0.16);
  drawEmblemLogo(ctx, PAGE_W / 2, 114, 62);

  ctx.textAlign = 'center';
  ctx.font = 'italic bold 60px Georgia, serif';
  ctx.fillStyle = PALETTE.tealDark;
  ctx.fillText('Inclusions', PAGE_W / 2 - 190, 276);
  ctx.fillStyle = PALETTE.navy;
  ctx.fillText('&', PAGE_W / 2 + 12, 276);
  ctx.fillStyle = PALETTE.crimson;
  ctx.fillText('Exclusions', PAGE_W / 2 + 195, 276);

  // INCLUSIONS card
  const x = 58;
  const w = PAGE_W - 116;
  const iy = 326;
  const ih = 510;
  roundRect(ctx, x, iy, w, ih, 26);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.fill();
  ctx.strokeStyle = PALETTE.forest;
  ctx.lineWidth = 2.6;
  ctx.stroke();

  roundRect(ctx, x, iy, w, 66, 24);
  ctx.fillStyle = PALETTE.forest;
  ctx.fill();
  ctx.fillRect(x, iy + 40, w, 26);
  drawCheckBadge(ctx, x + 66, iy + 33, 38, '#FFFFFF', 'none');
  drawCheckBadge(ctx, x + 66, iy + 33, 31, PALETTE.forest, 'check');

  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 30px Arial, sans-serif';
  ctx.fillText('INCLUSIONS', PAGE_W / 2, iy + 44);

  const inclusions = [
    `Above quote is prepared for ${data.travellers} (${data.nights} Nights / ${data.days} Days in ${data.displayName}).`,
    'Daily breakfast & dinner at heated hotel/resort as per itinerary.',
    'All transfers and sightseeing by private winter-ready vehicle.',
    'Accommodation on Double / Triple / Quad sharing basis.',
    'All toll taxes, parking charges, and experienced driver allowances.',
    'MUSAFIR live weather monitoring & indoor backup recommendations.',
    'All currently applicable hotel taxes (excluding GST @ current rate).',
  ];
  inclusions.forEach((line, i) => {
    const ry = iy + 114 + i * 56;
    drawCheckBadge(ctx, x + 42, ry - 7, 15, PALETTE.forest, 'check');
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.ink;
    ctx.font = 'italic 22px Georgia, serif';
    ctx.fillText(line, x + 74, ry);
    drawDottedLine(ctx, x + 36, ry + 18, x + w - 36, ry + 18);
  });

  // Forest trust bar
  const ty = iy + ih + 22;
  roundRect(ctx, x, ty, w, 96, 18);
  ctx.fillStyle = PALETTE.forest;
  ctx.fill();
  [
    { k: '24x7 TRAVEL ASSISTANCE', v: 'We are with you, anytime, anywhere.' },
    { k: 'SAFE & SECURE', v: 'Your safety is our first priority.' },
    { k: 'WEATHER-ADAPTIVE', v: 'Smart backups before storms hit.' },
  ].forEach((b, i) => {
    const bx = x + 38 + i * 370;
    drawCheckBadge(ctx, bx + 20, ty + 48, 22, PALETTE.amber, 'check');
    ctx.textAlign = 'left';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 16px Arial, sans-serif';
    ctx.fillText(b.k, bx + 54, ty + 42);
    ctx.fillStyle = '#D9EAD3';
    ctx.font = '14.5px Georgia, serif';
    ctx.fillText(b.v, bx + 54, ty + 66);
  });

  // EXCLUSIONS card
  const ey = ty + 132;
  const eh = 500;
  roundRect(ctx, x, ey, w, eh, 26);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.fill();
  ctx.strokeStyle = PALETTE.crimson;
  ctx.lineWidth = 2.6;
  ctx.stroke();

  roundRect(ctx, x, ey, w, 66, 24);
  ctx.fillStyle = PALETTE.crimson;
  ctx.fill();
  ctx.fillRect(x, ey + 40, w, 26);
  drawCheckBadge(ctx, x + 66, ey + 33, 38, '#FFFFFF', 'none');
  drawCheckBadge(ctx, x + 66, ey + 33, 31, PALETTE.crimson, 'x');

  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 30px Arial, sans-serif';
  ctx.fillText('EXCLUSIONS', PAGE_W / 2, ey + 44);

  const exclusions = [
    'Domestic / international airfare or train tickets (unless specified).',
    'Travel & medical insurance coverage.',
    'Personal expenses such as room heaters, tips, laundry, and snacks.',
    'Lunches and meals not explicitly listed on day itinerary pages.',
    'Monument entrance fees, permits, gondola, pony & guide charges.',
    'Optional snow sports, ski rentals, and private union cabs.',
    'Early check-in, late check-out, or anything not in Inclusions.',
  ];
  exclusions.forEach((line, i) => {
    const ry = ey + 114 + i * 54;
    drawCheckBadge(ctx, x + 42, ry - 7, 15, PALETTE.crimson, 'x');
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.ink;
    ctx.font = 'italic 22px Georgia, serif';
    ctx.fillText(line, x + 74, ry);
    drawDottedLine(ctx, x + 36, ry + 18, x + w - 36, ry + 18);
  });

  // Crimson promise bar
  const py = ey + eh + 22;
  roundRect(ctx, x, py, w, 96, 18);
  ctx.fillStyle = PALETTE.crimson;
  ctx.fill();
  [
    { k: 'GROUP READY PDF', v: 'Built to share on WhatsApp & email.' },
    { k: 'MEMORABLE EXPERIENCES', v: 'Handcrafted winter journeys.' },
    { k: 'BEST VALUE GUARANTEE', v: 'Smart budget allocation per person.' },
  ].forEach((b, i) => {
    const bx = x + 38 + i * 370;
    drawCheckBadge(ctx, bx + 20, py + 48, 22, PALETTE.amber, 'dot');
    ctx.textAlign = 'left';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 16px Arial, sans-serif';
    ctx.fillText(b.k, bx + 54, py + 42);
    ctx.fillStyle = '#FDE2E2';
    ctx.font = '14.5px Georgia, serif';
    ctx.fillText(b.v, bx + 54, py + 66);
  });

  drawMountainHorizon(ctx, 1695, 72, '#C7B8A8', '#8D7F70', '#38302A', false);
  return canvas;
}

/* ---------------- PAGE 7: TERMS, PAYMENT & CANCELLATION ---------------- */
function renderPoliciesPage(data) {
  const { canvas, ctx } = makeCanvas();
  drawParchmentBase(ctx);
  drawFlightTrail(ctx, 20, 175, 285, 92);
  drawCompassWatermark(ctx, PAGE_W - 140, 165, 114, 0.15);
  drawEmblemLogo(ctx, PAGE_W / 2, 112, 60);

  const drawPolicyCard = (x, y, w, h, color, title, items, symbol = 'dot') => {
    roundRect(ctx, x, y, w, h, 24);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.74)';
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.4;
    ctx.stroke();

    roundRect(ctx, x, y, w, 60, 22);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.fillRect(x, y + 38, w, 22);
    drawCheckBadge(ctx, x + 48, y + 30, 20, '#FFFFFF', 'none');
    drawCheckBadge(ctx, x + 48, y + 30, 15, color, symbol);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 26px Arial, sans-serif';
    ctx.fillText(title, x + w / 2, y + 40);

    items.forEach((line, i) => {
      const ry = y + 102 + i * 44;
      if (ry > y + h - 18) return;
      drawCheckBadge(ctx, x + 36, ry - 6, 11, color, symbol);
      ctx.textAlign = 'left';
      ctx.fillStyle = PALETTE.ink;
      ctx.font = 'italic 19.5px Georgia, serif';
      drawTextWrapped(ctx, line, x + 60, ry, w - 92, 24, 2);
      drawDottedLine(ctx, x + 30, ry + 15, x + w - 30, ry + 15);
    });
  };

  const x = 58;
  const w = PAGE_W - 116;

  drawPolicyCard(x, 228, w, 390, PALETTE.plum, 'TERMS & CONDITIONS', [
    'Rates are subject to availability at the time of booking confirmation.',
    'Itinerary may be adjusted dynamically for snowfall, wind, or pass closures.',
    'Standard hotel check-in is 2:00 PM; check-out is 11:00 AM.',
    'All guests must carry a valid government photo ID (or passport/visa for global trips).',
    'AC units do not operate in sub-zero / hilly winter regions; heaters may incur extra charge.',
    'Base category rooms are quoted unless upgraded to Premium Deluxe.',
  ]);

  drawPolicyCard(x, 650, w, 250, PALETTE.amber, 'IMPORTANT NOTES', [
    data.advisory,
    data.tips[0] || 'Carry thermal base layers, gloves, and waterproof snow boots.',
    'Arrive at airport/station at least 2-3 hours prior to departure in winter weather.',
  ]);

  drawPolicyCard(x, 932, w, 280, PALETTE.navy, 'PAYMENT TERMS', [
    '30% Advance - at the time of booking to confirm your package.',
    '40% Payment - 45 days before departure date.',
    '30% Final Balance - 15 days before travel date (100% cleared prior to check-in).',
    'Payment slabs may adjust slightly for last-minute bookings.',
  ]);

  drawPolicyCard(x, 1244, w, 290, PALETTE.plum, 'CANCELLATION POLICY', [
    '25% cancellation fee if cancelled 30+ days before departure.',
    '50% cancellation fee if cancelled within 20 days of departure.',
    '75% cancellation fee if cancelled within 15 days; no refund during tour.',
    'Flight/train ticket refunds follow carrier rules; climatic closures handled case-by-case.',
  ]);

  // Footer
  drawMountainHorizon(ctx, 1665, 110, '#A5BBC8', '#527387', '#1B3847', true);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#F5EFE3';
  ctx.font = 'bold 17px Arial, sans-serif';
  ctx.fillText(`MUSAFIR  |  ${data.displayName} Tour Brochure  |  Ready to Share with Your Group`, PAGE_W / 2, 1714);

  return canvas;
}

/* ---------------- JPEG-TO-PDF 1.4 BINARY PACKER ---------------- */
function base64ToUint8(b64) {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function packJpegPagesToPdf(pageJpegs) {
  const encoder = new TextEncoder();
  const chunks = [];
  let cursor = 0;
  const pushStr = (s) => {
    const b = encoder.encode(s);
    chunks.push(b);
    cursor += b.length;
  };
  const pushBytes = (b) => {
    chunks.push(b);
    cursor += b.length;
  };

  const offsets = [0]; // 1-based objects
  let nextId = 1;
  const reserveId = () => nextId++;

  const catalogId = reserveId(); // 1
  const pagesId = reserveId();   // 2
  const pageIds = [];

  pushStr('%PDF-1.4\n');
  pushBytes(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));

  const writeObj = (id, headerStr, binaryStream = null, footerStr = '') => {
    offsets[id] = cursor;
    pushStr(`${id} 0 obj\n${headerStr}`);
    if (binaryStream) {
      pushBytes(binaryStream);
      pushStr(footerStr);
    }
    pushStr('\nendobj\n');
  };

  for (const { bytes, width, height } of pageJpegs) {
    const imgId = reserveId();
    const contentId = reserveId();
    const pageId = reserveId();
    pageIds.push(pageId);

    writeObj(
      imgId,
      `<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${bytes.length} >>\nstream\n`,
      bytes,
      '\nendstream'
    );

    const contentStream = `q\n${PDF_W.toFixed(2)} 0 0 ${PDF_H.toFixed(2)} 0 0 cm\n/Im0 Do\nQ\n`;
    writeObj(contentId, `<< /Length ${contentStream.length} >>\nstream\n${contentStream}endstream`);

    writeObj(
      pageId,
      `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${PDF_W.toFixed(2)} ${PDF_H.toFixed(2)}] /Resources << /XObject << /Im0 ${imgId} 0 R >> >> /Contents ${contentId} 0 R >>`
    );
  }

  writeObj(catalogId, `<< /Type /Catalog /Pages ${pagesId} 0 R >>`);
  writeObj(pagesId, `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`);

  const xrefPos = cursor;
  pushStr(`xref\n0 ${nextId}\n`);
  pushStr('0000000000 65535 f \n');
  for (let i = 1; i < nextId; i += 1) {
    pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }
  pushStr(`trailer\n<< /Size ${nextId} /Root ${catalogId} 0 R >>\nstartxref\n${xrefPos}\n%%EOF`);

  return new Blob(chunks, { type: 'application/pdf' });
}

export async function generateTripPlanPdfBlob({ messages = [], tripContext = null } = {}) {
  const data = resolveBrochureData(messages, tripContext);
  const heroImg = await loadImageWithTimeout(data.heroUrl, 4500);

  const canvases = [
    renderCoverPage(data, heroImg),
    renderDiscoverPage(data, heroImg),
    renderItineraryPage(data, data.itineraryDays.slice(0, 3), true),
    renderItineraryPage(data, data.itineraryDays.slice(3, 5), false),
    renderCostPage(data),
    renderInclusionsExclusionsPage(data),
    renderPoliciesPage(data),
  ];

  const pageJpegs = canvases.map((c) => {
    const dataUrl = c.toDataURL('image/jpeg', 0.85);
    const b64 = dataUrl.split(',')[1];
    return { bytes: base64ToUint8(b64), width: c.width, height: c.height };
  });

  return {
    blob: packJpegPagesToPdf(pageJpegs),
    destination: data.displayName,
  };
}

export async function downloadTripPlanPdf({ messages = [], tripContext = null, filename } = {}) {
  const { blob, destination } = await generateTripPlanPdfBlob({ messages, tripContext });
  const slug = String(destination || 'Trip-Plan')
    .trim()
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'Trip-Plan';
  const finalName = filename || `MUSAFIR-${slug}-Brochure.pdf`;

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = finalName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  return finalName;
}
