// The picture to keep: 1080x1920, the size of a phone story, in the look the guest has on.
const W = 1080, H = 1920;
const LOOKS = {
  midnight: { ground: '#2a1b33', ink: '#fbf3e4', big: '#e2bd62' },
  morning: { ground: '#f9d972', ink: '#33203d', big: '#c8321f' },
};
const CONFETTI = ['#e2bd62', '#e0708f', '#9cb48a', '#fbf3e4'];

async function load(src) {
  const img = new Image();
  img.src = src;
  await img.decode();
  return img;
}

function wrap(x, text, max) {
  const lines = [];
  let line = '';
  for (const w of text.split(' ')) {
    const next = line ? `${line} ${w}` : w;
    if (line && x.measureText(next).width > max) { lines.push(line); line = w; } else line = next;
  }
  return [...lines, line];
}

function ground(x, look) {
  x.fillStyle = LOOKS[look].ground;
  x.fillRect(0, 0, W, H);
  if (look === 'morning') {
    x.fillStyle = '#f3c23c70';
    for (let i = 0; i < W; i += 120) x.fillRect(i, 0, 60, H);
    for (let i = 0; i < H; i += 120) x.fillRect(0, i, W, 60);
    return;
  }
  const g = x.createRadialGradient(W / 2, 560, 60, W / 2, 560, 900);
  g.addColorStop(0, '#6b3a5c');
  g.addColorStop(1, '#6b3a5c00');
  x.fillStyle = g;
  x.fillRect(0, 0, W, H);
  for (let i = 0; i < 60; i++) { // scattered by the golden angle, so it is the same every time
    x.save();
    x.translate((i * 0.618034 % 1) * W, (i * 0.7548777 % 1) * 1080); // above the words
    x.rotate(i * 2.4);
    x.fillStyle = CONFETTI[i % 4];
    x.fillRect(-6, -10, 9 + (i % 3) * 3, 18 + (i % 4) * 3);
    x.restore();
  }
}

function card(x, img, cx, y, w, tilt = 0) {
  const h = w * 1.5;
  x.save();
  x.translate(cx, y + h / 2);
  x.rotate((tilt * Math.PI) / 180);
  x.beginPath();
  x.roundRect(-w / 2, -h / 2, w, h, w * 0.045);
  x.shadowColor = '#1a0f2199';
  x.shadowBlur = w * 0.08;
  x.shadowOffsetY = w * 0.03;
  x.fillStyle = '#f0dfb4';
  x.fill();
  x.shadowColor = 'transparent';
  x.clip();
  x.drawImage(img, -w / 2, -h / 2, w, h);
  x.restore();
}

export async function drawPicture(year, look) {
  const c = LOOKS[look];
  const [art, logo, ...rest] = await Promise.all([
    load(`cards/${year.card.id}.webp`), load('img/logo.png'), ...year.seasons.map((s) => load(`cards/${s.card.id}.webp`)),
    document.fonts.load('700 100px Fraunces'), document.fonts.load('600 30px "Instrument Sans"'),
  ]);
  const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H });
  const x = canvas.getContext('2d');
  x.imageSmoothingQuality = 'high';
  ground(x, look);
  x.textAlign = 'center';

  x.fillStyle = c.big;
  x.font = '700 470px Fraunces, Georgia, serif';
  x.letterSpacing = '-20px';
  x.fillText('2027', W / 2 - 10, 400);
  x.letterSpacing = '0px';
  card(x, art, W / 2, 270, 520, -2);

  x.fillStyle = c.ink;
  let size = 76, lines;
  do { size -= 4; x.font = `600 ${size}px Fraunces, Georgia, serif`; lines = wrap(x, year.tagline, 940); } while (lines.length > 2);
  const top = 1150 + (lines.length === 1 ? 34 : 0);
  lines.forEach((l, i) => x.fillText(l, W / 2, top + i * size * 1.08));

  rest.slice(0, 4).forEach((img, i) => {
    const cx = 150 + i * 260;
    card(x, img, cx, 1290, 212, [-2, 1.5, -1, 2][i]);
    x.fillStyle = c.ink;
    x.font = '600 32px Fraunces, Georgia, serif';
    wrap(x, year.seasons[i].dish, 236).forEach((l, n) => x.fillText(l, cx, 1660 + n * 36));
  });

  // the logo, tinted to the look
  const lh = 84, lw = (logo.width / logo.height) * lh;
  const tint = Object.assign(document.createElement('canvas'), { width: lw * 2, height: lh * 2 });
  const t = tint.getContext('2d');
  t.drawImage(logo, 0, 0, lw * 2, lh * 2);
  t.globalCompositeOperation = 'source-in';
  t.fillStyle = c.ink;
  t.fillRect(0, 0, lw * 2, lh * 2);
  x.font = '600 32px "Instrument Sans", sans-serif';
  const label = 'thefreckledfork.com', tw = x.measureText(label).width, left = (W - lw - 22 - tw) / 2;
  x.drawImage(tint, left, 1800, lw, lh);
  x.textAlign = 'left';
  x.fillStyle = c.ink;
  x.fillText(label, left + lw + 22, 1800 + lh / 2 + 11);
  return canvas;
}
