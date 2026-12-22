/**
 * Canvas helpers that render crisp local data-URL textures for
 * Lanyard 3D badges, PaperCrumple ticket previews, and MaskedHeading fills.
 * Zero external image URLs or watermarked stock assets.
 */

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawPseudoQr(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  seedText: string,
) {
  const cells = 17;
  const step = size / cells;
  let hash = 2166136261;
  for (let i = 0; i < seedText.length; i += 1) {
    hash ^= seedText.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const drawFinder = (cx: number, cy: number) => {
    ctx.fillStyle = "#141A45";
    ctx.fillRect(x + cx * step, y + cy * step, 5 * step, 5 * step);
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(x + (cx + 1) * step, y + (cy + 1) * step, 3 * step, 3 * step);
    ctx.fillStyle = "#141A45";
    ctx.fillRect(x + (cx + 1.8) * step, y + (cy + 1.8) * step, 1.4 * step, 1.4 * step);
  };

  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(x - 10, y - 10, size + 20, size + 20);
  drawFinder(0, 0);
  drawFinder(cells - 5, 0);
  drawFinder(0, cells - 5);

  ctx.fillStyle = "#141A45";
  for (let r = 0; r < cells; r += 1) {
    for (let c = 0; c < cells; c += 1) {
      const inTL = r < 6 && c < 6;
      const inTR = r < 6 && c >= cells - 6;
      const inBL = r >= cells - 6 && c < 6;
      if (inTL || inTR || inBL) continue;
      hash ^= (r * 31 + c * 17) & 0xff;
      hash = Math.imul(hash, 16777619);
      if ((hash >>> 0) % 10 > 4) {
        ctx.fillRect(x + c * step, y + r * step, step + 0.4, step + 0.4);
      }
    }
  }
}

export interface PassCardSpec {
  clubName: string;
  clubColor: string;
  eventTitle: string;
  holderName: string;
  categoryName?: string;
  dateLabel: string;
  venue: string;
  code: string;
  statusLabel?: string;
  dark?: boolean;
}

export function renderPassFrontDataUrl(spec: PassCardSpec): string {
  const canvas = document.createElement("canvas");
  canvas.width = 620;
  canvas.height = 860;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  const bg = spec.dark ? "#131A33" : "#FFFFFF";
  const ink = spec.dark ? "#EAF0FF" : "#141A45";
  const muted = spec.dark ? "#98A3C7" : "#5D6485";
  const seam = spec.dark ? "#2A355C" : "#D9CEB8";

  // Base surface
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle top accent band
  ctx.fillStyle = spec.clubColor || "#1F2A7A";
  ctx.fillRect(0, 0, canvas.width, 190);

  // Diagonal geometric stripe inside header
  ctx.fillStyle = "rgba(255,255,255,0.09)";
  ctx.beginPath();
  ctx.moveTo(410, 0);
  ctx.lineTo(620, 0);
  ctx.lineTo(620, 190);
  ctx.lineTo(310, 190);
  ctx.closePath();
  ctx.fill();

  // Brand lockup text
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.font = "700 26px 'Space Grotesk', system-ui, sans-serif";
  ctx.fillText("EventCheck", 44, 72);
  ctx.font = "500 18px system-ui, sans-serif";
  ctx.fillStyle = "rgba(255,255,255,0.78)";
  ctx.fillText("for ESTIN Amizour", 44, 100);

  // Club badge text
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "700 32px 'Space Grotesk', system-ui, sans-serif";
  ctx.fillText(spec.clubName.toUpperCase(), 44, 158);

  // Status badge on top right
  const badgeText = spec.statusLabel || "FREE PASS";
  ctx.fillStyle = "rgba(255,255,255,0.22)";
  roundRect(ctx, 430, 48, 146, 38, 19);
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "700 16px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(badgeText, 503, 73);
  ctx.textAlign = "left";

  // Event title (wrapped cleanly to 2 lines)
  ctx.fillStyle = muted;
  ctx.font = "700 16px ui-monospace, monospace";
  ctx.fillText("CAMPUS EVENT PASS", 44, 248);

  ctx.fillStyle = ink;
  ctx.font = "700 36px 'Space Grotesk', system-ui, sans-serif";
  const words = spec.eventTitle.split(" ");
  let line = "";
  let y = 298;
  let lineCount = 0;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > 530 && line) {
      ctx.fillText(line, 44, y);
      line = w;
      y += 44;
      lineCount += 1;
      if (lineCount >= 2) break;
    } else {
      line = test;
    }
  }
  if (line && lineCount < 2) ctx.fillText(line, 44, y);

  // Meta rows
  ctx.fillStyle = muted;
  ctx.font = "600 17px system-ui, sans-serif";
  ctx.fillText("ATTENDEE", 44, 415);
  ctx.fillText("CATEGORY", 340, 415);
  ctx.fillStyle = ink;
  ctx.font = "700 24px system-ui, sans-serif";
  ctx.fillText(spec.holderName.slice(0, 20), 44, 448);
  ctx.fillText((spec.categoryName || "Participant").slice(0, 14), 340, 448);

  ctx.fillStyle = muted;
  ctx.font = "600 17px system-ui, sans-serif";
  ctx.fillText("DATE", 44, 500);
  ctx.fillText("VENUE", 340, 500);
  ctx.fillStyle = ink;
  ctx.font = "600 20px system-ui, sans-serif";
  ctx.fillText(spec.dateLabel.slice(0, 22), 44, 530);
  ctx.fillText(spec.venue.slice(0, 18), 340, 530);

  // Dashed seam
  ctx.strokeStyle = seam;
  ctx.lineWidth = 3;
  ctx.setLineDash([12, 10]);
  ctx.beginPath();
  ctx.moveTo(36, 578);
  ctx.lineTo(584, 578);
  ctx.stroke();
  ctx.setLineDash([]);

  // QR block
  drawPseudoQr(ctx, 225, 610, 170, spec.code);

  // Footer verification line
  ctx.fillStyle = spec.dark ? "#2DD4B5" : "#0B8F78";
  ctx.font = "700 18px ui-monospace, monospace";
  ctx.textAlign = "center";
  ctx.fillText(`VALID · ${spec.code}`, 310, 822);
  ctx.textAlign = "left";

  return canvas.toDataURL("image/png");
}

export function renderPassBackDataUrl(clubName: string, clubColor: string): string {
  const canvas = document.createElement("canvas");
  canvas.width = 620;
  canvas.height = 860;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  const grad = ctx.createLinearGradient(0, 0, 620, 860);
  grad.addColorStop(0, "#141A45");
  grad.addColorStop(0.55, "#1F2A7A");
  grad.addColorStop(1, clubColor || "#14B8A0");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 620, 860);

  ctx.strokeStyle = "rgba(255,255,255,0.16)";
  ctx.lineWidth = 2;
  roundRect(ctx, 36, 36, 548, 788, 28);
  ctx.stroke();

  ctx.fillStyle = "#2DD4B5";
  ctx.font = "700 20px ui-monospace, monospace";
  ctx.textAlign = "center";
  ctx.fillText("ESTIN AMIZOUR · BEJAIA", 310, 340);

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "700 54px 'Space Grotesk', system-ui, sans-serif";
  ctx.fillText("EventCheck", 310, 415);

  ctx.fillStyle = "rgba(234,240,255,0.85)";
  ctx.font = "500 24px system-ui, sans-serif";
  ctx.fillText(`Official ${clubName} Check-In Pass`, 310, 465);

  ctx.fillStyle = "rgba(255,255,255,0.68)";
  ctx.font = "500 18px system-ui, sans-serif";
  ctx.fillText("Single-use signed QR · Free admission", 310, 520);
  ctx.fillText("Click to flip back to QR code", 310, 760);
  ctx.textAlign = "left";

  return canvas.toDataURL("image/png");
}

export function renderHeadingMeshDataUrl(dark = false): string {
  const canvas = document.createElement("canvas");
  canvas.width = 960;
  canvas.height = 360;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  const grad = ctx.createLinearGradient(0, 0, 960, 360);
  if (dark) {
    grad.addColorStop(0, "#8FA2FF");
    grad.addColorStop(0.45, "#2DD4B5");
    grad.addColorStop(0.8, "#5DA9E9");
    grad.addColorStop(1, "#EAF0FF");
  } else {
    grad.addColorStop(0, "#141A45");
    grad.addColorStop(0.45, "#1F2A7A");
    grad.addColorStop(0.78, "#0B8F78");
    grad.addColorStop(1, "#14B8A0");
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 960, 360);

  // Subtle luminous orbs for drifting texture inside letters
  const addOrb = (x: number, y: number, r: number, color: string) => {
    const rad = ctx.createRadialGradient(x, y, 0, x, y, r);
    rad.addColorStop(0, color);
    rad.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, 960, 360);
  };
  addOrb(220, 120, 240, dark ? "rgba(45,212,181,0.55)" : "rgba(20,184,160,0.45)");
  addOrb(720, 210, 280, dark ? "rgba(143,162,255,0.5)" : "rgba(31,42,122,0.55)");

  return canvas.toDataURL("image/png");
}

function loadImageElement(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export interface ClubBadgeSpec {
  name: string;
  tagline: string;
  color: string;
  logoUrl?: string | null;
  eventsCount: number;
  reservedCount: number;
  dark?: boolean;
}

/**
 * Generates high-resolution front & back PNG textures for a club's interactive 3D Lanyard badge,
 * embedding the club's real local logo asset when available.
 */
export async function renderClubBadgeDataUrls(
  spec: ClubBadgeSpec,
): Promise<{ front: string; back: string }> {
  const logoImg = spec.logoUrl ? await loadImageElement(spec.logoUrl) : null;
  const accent = spec.color || "#1F2A7A";

  // Front canvas
  const fc = document.createElement("canvas");
  fc.width = 620;
  fc.height = 860;
  const f = fc.getContext("2d");
  if (!f) {
    return { front: "", back: "" };
  }

  const bg = spec.dark ? "#131A33" : "#FFFFFF";
  const ink = spec.dark ? "#EAF0FF" : "#0F1B44";
  const muted = spec.dark ? "#98A3C7" : "#5D6485";
  const seam = spec.dark ? "#2A355C" : "#E3D9C4";

  f.fillStyle = bg;
  f.fillRect(0, 0, 620, 860);

  // Header band in club color
  f.fillStyle = accent;
  f.fillRect(0, 0, 620, 220);

  // Soft diagonal gloss stripe
  f.fillStyle = "rgba(255,255,255,0.12)";
  f.beginPath();
  f.moveTo(370, 0);
  f.lineTo(620, 0);
  f.lineTo(620, 220);
  f.lineTo(270, 220);
  f.closePath();
  f.fill();

  // Top labels
  f.fillStyle = "rgba(255,255,255,0.92)";
  f.font = "700 22px 'Space Grotesk', system-ui, sans-serif";
  f.fillText("ESTIN CLUB PASS", 44, 68);

  f.fillStyle = "rgba(255,255,255,0.24)";
  roundRect(f, 434, 42, 142, 38, 19);
  f.fill();
  f.fillStyle = "#FFFFFF";
  f.font = "700 15px system-ui, sans-serif";
  f.textAlign = "center";
  f.fillText("OFFICIAL", 505, 67);
  f.textAlign = "left";

  // Floating white tile holding real club logo (overlapping header seam)
  f.save();
  f.shadowColor = "rgba(15,27,68,0.16)";
  f.shadowBlur = 24;
  f.shadowOffsetY = 8;
  f.fillStyle = "#FFFFFF";
  roundRect(f, 210, 128, 200, 200, 38);
  f.fill();
  f.restore();

  f.strokeStyle = spec.dark ? "rgba(255,255,255,0.2)" : "rgba(232,223,203,0.9)";
  f.lineWidth = 3;
  roundRect(f, 210, 128, 200, 200, 38);
  f.stroke();

  if (logoImg) {
    f.save();
    roundRect(f, 222, 140, 176, 176, 28);
    f.clip();
    const scale = Math.min(176 / logoImg.width, 176 / logoImg.height);
    const dw = logoImg.width * scale;
    const dh = logoImg.height * scale;
    f.drawImage(logoImg, 310 - dw / 2, 228 - dh / 2, dw, dh);
    f.restore();
  } else {
    f.fillStyle = accent;
    roundRect(f, 226, 144, 168, 168, 28);
    f.fill();
    f.fillStyle = "#FFFFFF";
    f.font = "700 62px 'Space Grotesk', system-ui, sans-serif";
    f.textAlign = "center";
    f.fillText(spec.name.slice(0, 2).toUpperCase(), 310, 248);
    f.textAlign = "left";
  }

  // Club name & tagline
  f.fillStyle = ink;
  f.font = "700 50px 'Space Grotesk', system-ui, sans-serif";
  f.textAlign = "center";
  f.fillText(spec.name, 310, 404);

  f.fillStyle = muted;
  f.font = "500 22px system-ui, sans-serif";
  const tagWords = spec.tagline.split(" ");
  let line = "";
  let ty = 448;
  let lines = 0;
  for (const w of tagWords) {
    const test = line ? `${line} ${w}` : w;
    if (f.measureText(test).width > 500 && line) {
      f.fillText(line, 310, ty);
      line = w;
      ty += 30;
      lines += 1;
      if (lines >= 2) break;
    } else {
      line = test;
    }
  }
  if (line && lines < 2) f.fillText(line, 310, ty);
  f.textAlign = "left";

  // Perforated dashed seam
  f.strokeStyle = seam;
  f.lineWidth = 3;
  f.setLineDash([12, 10]);
  f.beginPath();
  f.moveTo(38, 535);
  f.lineTo(582, 535);
  f.stroke();
  f.setLineDash([]);

  // Two clean stats boxes
  f.fillStyle = spec.dark ? "#0B1020" : "#FBF6EC";
  roundRect(f, 52, 575, 244, 118, 20);
  f.fill();
  roundRect(f, 324, 575, 244, 118, 20);
  f.fill();

  f.textAlign = "center";
  f.fillStyle = accent;
  f.font = "700 44px 'Space Grotesk', system-ui, sans-serif";
  f.fillText(String(spec.eventsCount), 174, 636);
  f.fillStyle = ink;
  f.fillText(String(spec.reservedCount), 446, 636);

  f.fillStyle = muted;
  f.font = "600 17px system-ui, sans-serif";
  f.fillText("EVENTS", 174, 668);
  f.fillText("SEATS RESERVED", 446, 668);

  // Subtle verification strip
  f.fillStyle = spec.dark ? "#2DD4B5" : "#0A9B7E";
  f.font = "700 18px ui-monospace, monospace";
  f.fillText(`EVENTCHECK · ESTIN AMIZOUR`, 310, 764);
  f.fillStyle = muted;
  f.font = "500 16px system-ui, sans-serif";
  f.fillText("Click badge to flip", 310, 804);
  f.textAlign = "left";

  // Back canvas
  const bc = document.createElement("canvas");
  bc.width = 620;
  bc.height = 860;
  const b = bc.getContext("2d");
  if (!b) {
    return { front: fc.toDataURL("image/png"), back: "" };
  }

  const grad = b.createLinearGradient(0, 0, 620, 860);
  grad.addColorStop(0, "#0F1B44");
  grad.addColorStop(0.55, "#182761");
  grad.addColorStop(1, accent);
  b.fillStyle = grad;
  b.fillRect(0, 0, 620, 860);

  b.strokeStyle = "rgba(255,255,255,0.18)";
  b.lineWidth = 2.5;
  roundRect(b, 38, 38, 544, 784, 30);
  b.stroke();

  if (logoImg) {
    b.save();
    b.fillStyle = "rgba(255,255,255,0.95)";
    roundRect(b, 235, 220, 150, 150, 30);
    b.fill();
    roundRect(b, 245, 230, 130, 130, 22);
    b.clip();
    const s = Math.min(130 / logoImg.width, 130 / logoImg.height);
    const dw = logoImg.width * s;
    const dh = logoImg.height * s;
    b.drawImage(logoImg, 310 - dw / 2, 295 - dh / 2, dw, dh);
    b.restore();
  }

  b.textAlign = "center";
  b.fillStyle = "#2DD4B5";
  b.font = "700 18px ui-monospace, monospace";
  b.fillText("ESTIN AMIZOUR · BÉJAÏA", 310, 428);

  b.fillStyle = "#FFFFFF";
  b.font = "700 50px 'Space Grotesk', system-ui, sans-serif";
  b.fillText(spec.name, 310, 492);

  b.fillStyle = "rgba(234,240,255,0.84)";
  b.font = "500 22px system-ui, sans-serif";
  b.fillText("Official EventCheck Member Pass", 310, 538);

  // Subtle QR mark on back
  drawPseudoQr(b, 246, 588, 128, `club-${spec.name}`);

  b.fillStyle = "rgba(255,255,255,0.7)";
  b.font = "500 17px system-ui, sans-serif";
  b.fillText("Free campus admission · Signed QR", 310, 774);
  b.textAlign = "left";

  return {
    front: fc.toDataURL("image/png"),
    back: bc.toDataURL("image/png"),
  };
}

