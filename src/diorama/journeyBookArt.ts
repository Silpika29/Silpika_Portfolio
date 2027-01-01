import * as THREE from 'three';

function finishTex(canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  return tex;
}

/** Painted walnut wood-grain texture for the study table. */
export function makeWoodTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#5B3A24';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 64; i++) {
    const y = (i / 64) * 512;
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(40,22,12,0.34)' : 'rgba(130,85,50,0.22)';
    ctx.lineWidth = 2 + (i % 4) * 1.6;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= 512; x += 32) {
      ctx.lineTo(x, y + Math.sin(x * 0.015 + i * 0.7) * 5);
    }
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(22,12,6,0.45)';
  ctx.lineWidth = 3;
  [128, 256, 384].forEach((py) => {
    ctx.beginPath();
    ctx.moveTo(0, py);
    ctx.lineTo(512, py);
    ctx.stroke();
  });
  return finishTex(c);
}

/** Deep red cloth/leather hardbound book cover with gold border & title "My journey". */
export function makeBookCoverTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 680;
  const ctx = c.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 512, 680);
  grad.addColorStop(0, '#8A231E');
  grad.addColorStop(0.5, '#6F1A17');
  grad.addColorStop(1, '#551210');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 680);

  for (let i = 0; i < 420; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,235,200,0.025)' : 'rgba(20,6,5,0.06)';
    ctx.fillRect((i * 73) % 512, (i * 41) % 680, 14, 2);
  }

  ctx.fillStyle = 'rgba(20,5,5,0.38)';
  ctx.fillRect(0, 0, 38, 680);
  ctx.fillStyle = '#D9A73E';
  ctx.fillRect(38, 0, 5, 680);

  ctx.strokeStyle = '#E8BE5A';
  ctx.lineWidth = 8;
  ctx.strokeRect(64, 48, 404, 584);
  ctx.lineWidth = 2.5;
  ctx.strokeRect(80, 64, 372, 552);

  // Rising sun & seven hills motif (original artwork)
  ctx.save();
  ctx.translate(266, 200);
  ctx.fillStyle = '#F7C843';
  ctx.beginPath();
  ctx.arc(0, 0, 34, Math.PI, 0);
  ctx.fill();
  ctx.strokeStyle = '#F7C843';
  ctx.lineWidth = 4;
  for (let r = 0; r < 9; r++) {
    const a = Math.PI + (r / 8) * Math.PI;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 42, Math.sin(a) * 42);
    ctx.lineTo(Math.cos(a) * 60, Math.sin(a) * 60);
    ctx.stroke();
  }
  ctx.fillStyle = '#E8BE5A';
  ctx.beginPath();
  ctx.moveTo(-78, 6);
  ctx.quadraticCurveTo(-48, -20, -24, 6);
  ctx.quadraticCurveTo(0, -28, 24, 6);
  ctx.quadraticCurveTo(50, -18, 78, 6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = '#330A08';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('My', 268, 304);
  ctx.fillText('journey', 268, 372);

  ctx.fillStyle = '#F7D778';
  ctx.fillText('My', 266, 301);
  ctx.fillText('journey', 266, 369);

  ctx.strokeStyle = '#E8BE5A';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(146, 430);
  ctx.lineTo(386, 430);
  ctx.stroke();
  ctx.fillStyle = '#F7D778';
  ctx.beginPath();
  ctx.arc(266, 430, 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#EFE6D2';
  ctx.font = 'italic 24px Georgia, serif';
  ctx.fillText('A Pop-Up Chronicle', 266, 476);
  ctx.fillStyle = '#E8BE5A';
  ctx.font = 'bold 19px sans-serif';
  ctx.fillText('2020 — 2027', 266, 520);
  ctx.fillStyle = 'rgba(239,230,210,0.85)';
  ctx.font = 'bold 17px sans-serif';
  ctx.fillText('CLICK TO OPEN  ▸', 266, 578);

  return finishTex(c);
}

/** Stacked horizontal paper-edge lines for realistic page block thickness. */
export function makePageEdgesTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#E5DAC0';
  ctx.fillRect(0, 0, 256, 64);
  for (let y = 0; y < 64; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? '#C9B996' : '#F4ECE0';
    ctx.fillRect(0, y, 256, 1.5);
  }
  return finishTex(c);
}

/** Cream handmade paper base shared by all spreads, themed per chapter. */
export function makePaperTexture(side: 'left' | 'right', theme: 's1' | 's2' | 's3' | 'end'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 680;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = theme === 's3' ? '#EAE5DA' : '#F3EAD5';
  ctx.fillRect(0, 0, 512, 680);

  for (let i = 0; i < 800; i++) {
    ctx.fillStyle = i % 3 === 0 ? 'rgba(130,104,70,0.055)' : 'rgba(255,252,240,0.22)';
    ctx.fillRect((i * 97) % 512, (i * 53) % 680, 2 + (i % 8), 1.5);
  }

  ctx.strokeStyle = theme === 's3' ? 'rgba(62,140,132,0.32)' : 'rgba(166,138,94,0.34)';
  ctx.lineWidth = 14;
  ctx.strokeRect(0, 0, 512, 680);
  ctx.strokeStyle = theme === 'end' ? '#C99634' : 'rgba(65,48,32,0.24)';
  ctx.lineWidth = theme === 'end' ? 4 : 2;
  ctx.strokeRect(24, 24, 464, 632);

  // Gutter crease shadow
  const gx = side === 'left' ? 512 : 0;
  const grad = ctx.createLinearGradient(gx, 0, side === 'left' ? 430 : 82, 0);
  grad.addColorStop(0, 'rgba(64,40,20,0.36)');
  grad.addColorStop(1, 'rgba(64,40,20,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(side === 'left' ? 430 : 0, 0, 82, 680);

  ctx.textAlign = 'center';

  if (theme === 's1') {
    const grass = ctx.createLinearGradient(0, 390, 0, 660);
    grass.addColorStop(0, '#96BF75');
    grass.addColorStop(1, '#6C9B52');
    ctx.fillStyle = grass;
    ctx.fillRect(26, 390, 460, 260);
    ctx.save();
    ctx.strokeStyle = '#C9683B';
    ctx.lineWidth = 46;
    ctx.beginPath();
    if (side === 'left') ctx.arc(470, 535, 195, Math.PI * 0.55, Math.PI * 1.45);
    else ctx.arc(42, 535, 195, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();
    ctx.strokeStyle = '#F5E7CC';
    ctx.lineWidth = 3;
    [-14, 0, 14].forEach((rOff) => {
      ctx.beginPath();
      if (side === 'left') ctx.arc(470, 535, 195 + rOff, Math.PI * 0.55, Math.PI * 1.45);
      else ctx.arc(42, 535, 195 + rOff, -Math.PI * 0.45, Math.PI * 0.45);
      ctx.stroke();
    });
    ctx.restore();
    if (side === 'left') {
      ctx.fillStyle = '#3C2819';
      ctx.font = 'bold 26px Georgia, serif';
      ctx.fillText('Chapter One', 240, 86);
      ctx.font = 'italic 19px Georgia, serif';
      ctx.fillStyle = '#6B4828';
      ctx.fillText('Morning bells & running tracks', 240, 120);
      ctx.fillStyle = '#C9683B';
      ctx.font = 'bold 17px Georgia, serif';
      ctx.fillText('★  Class V Champion · 2015–16  ★', 240, 166);
    }
  } else if (theme === 's2') {
    const desk = ctx.createLinearGradient(0, 390, 0, 660);
    desk.addColorStop(0, '#8A634A');
    desk.addColorStop(1, '#583A2A');
    ctx.fillStyle = desk;
    ctx.fillRect(26, 390, 460, 260);
    if (side === 'left') {
      ctx.fillStyle = '#3C2819';
      ctx.font = 'bold 26px Georgia, serif';
      ctx.fillText('Chapter Two', 240, 88);
      ctx.font = 'italic 19px Georgia, serif';
      ctx.fillStyle = '#7A4F2B';
      ctx.fillText('Evening lamps & tall book stacks', 240, 122);
      ctx.fillStyle = '#B87A1F';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText('VISWASAI JR. COLLEGE · 91.6%', 240, 166);
    } else {
      ctx.strokeStyle = 'rgba(247,200,67,0.45)';
      ctx.lineWidth = 4;
      ctx.strokeRect(86, 440, 340, 170);
    }
  } else if (theme === 's3') {
    const ground = ctx.createLinearGradient(0, 390, 0, 660);
    ground.addColorStop(0, '#3D5C62');
    ground.addColorStop(1, '#22363E');
    ctx.fillStyle = ground;
    ctx.fillRect(26, 390, 460, 260);
    // Faint campus walkway lines
    ctx.strokeStyle = 'rgba(247,200,67,0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(side === 'left' ? 486 : 26, 410);
    ctx.lineTo(side === 'left' ? 280 : 230, 646);
    ctx.stroke();
    if (side === 'left') {
      ctx.fillStyle = '#1E2C30';
      ctx.font = 'bold 26px Georgia, serif';
      ctx.fillText('Chapter Three', 240, 86);
      ctx.font = 'italic 19px Georgia, serif';
      ctx.fillStyle = '#3E8C84';
      ctx.fillText('Starlit labs & neural networks', 240, 120);
      ctx.fillStyle = '#2B5956';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText('PANIMALAR · CGPA 8.86/10', 240, 164);
    }
  } else if (theme === 'end') {
    if (side === 'left') {
      ctx.fillStyle = '#C99634';
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText('CHRONICLE · 2020 — 2027', 256, 118);
      ctx.strokeStyle = '#C99634';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(116, 146);
      ctx.lineTo(396, 146);
      ctx.stroke();
      ctx.fillStyle = '#3A281A';
      ctx.font = 'bold 26px Georgia, serif';
      ctx.fillText('Three stages so far', 256, 206);
      ctx.font = '20px Georgia, serif';
      ctx.fillStyle = '#5B402C';
      ctx.fillText('2020–21  ·  Class X (84%)', 256, 286);
      ctx.fillText('2022–23  ·  Class XII (91.6%)', 256, 336);
      ctx.fillText('2023–27  ·  B.Tech AI & ML', 256, 386);
      ctx.fillStyle = '#3E8C84';
      ctx.font = 'bold 19px sans-serif';
      ctx.fillText('CGPA 8.86/10 · Expected 2027', 256, 434);
      ctx.fillStyle = '#8C5B32';
      ctx.font = 'italic 18px Georgia, serif';
      ctx.fillText('And the best chapters are ahead.', 256, 520);
    } else {
      // Right page: clean ruled calligraphy lines where animated fountain pen writes "What's next?"
      ctx.strokeStyle = 'rgba(130,104,70,0.28)';
      ctx.lineWidth = 2;
      [250, 340, 430].forEach((ly) => {
        ctx.beginPath();
        ctx.moveTo(76, ly);
        ctx.lineTo(436, ly);
        ctx.stroke();
      });
      ctx.fillStyle = '#6B1916';
      ctx.font = 'bold italic 60px Georgia, serif';
      ctx.fillText("What's", 256, 224);
      ctx.fillText('next?', 256, 314);
      ctx.fillStyle = '#C99634';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText('— SILPIKA JATTIMYNI —', 256, 470);
      ctx.fillStyle = '#3E8C84';
      ctx.font = 'italic 18px Georgia, serif';
      ctx.fillText('Ready to join a team.', 256, 520);
    }
  }

  return finishTex(c);
}

// ======================= SPREAD 1: MORNING (SV VIDYALAYA) =======================
export function makeS1BackLayerTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 1024, 512);
  ctx.fillStyle = '#FBF6EA';
  ctx.strokeStyle = '#33251B';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(28, 502);
  ctx.lineTo(28, 300);
  ctx.quadraticCurveTo(80, 120, 240, 132);
  ctx.quadraticCurveTo(360, 24, 512, 24);
  ctx.quadraticCurveTo(664, 24, 784, 132);
  ctx.quadraticCurveTo(944, 120, 996, 300);
  ctx.lineTo(996, 502);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(46, 492);
  ctx.lineTo(46, 305);
  ctx.quadraticCurveTo(96, 140, 248, 150);
  ctx.quadraticCurveTo(368, 44, 512, 44);
  ctx.quadraticCurveTo(656, 44, 776, 150);
  ctx.quadraticCurveTo(928, 140, 978, 305);
  ctx.lineTo(978, 492);
  ctx.closePath();
  ctx.clip();

  const sky = ctx.createLinearGradient(0, 40, 0, 480);
  sky.addColorStop(0, '#8AD0E3');
  sky.addColorStop(0.55, '#FBE2A0');
  sky.addColorStop(1, '#F6B96E');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1024, 512);

  ctx.fillStyle = 'rgba(255,232,130,0.45)';
  for (let i = 0; i < 12; i++) {
    const a = Math.PI + (i / 11) * Math.PI;
    ctx.beginPath();
    ctx.moveTo(512, 290);
    ctx.arc(512, 290, 320, a - 0.06, a + 0.06);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#FFE066';
  ctx.strokeStyle = '#D9822B';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(512, 285, 86, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const drawCloud = (x: number, y: number, s: number) => {
    ctx.fillStyle = '#FFFDF5';
    ctx.beginPath();
    ctx.arc(x, y, 28 * s, 0, Math.PI * 2);
    ctx.arc(x + 30 * s, y - 10 * s, 34 * s, 0, Math.PI * 2);
    ctx.arc(x + 64 * s, y, 26 * s, 0, Math.PI * 2);
    ctx.fill();
  };
  drawCloud(210, 195, 1.0);
  drawCloud(735, 180, 1.1);

  ctx.fillStyle = '#5D9B6E';
  ctx.beginPath();
  ctx.moveTo(0, 495);
  ctx.quadraticCurveTo(180, 290, 380, 385);
  ctx.quadraticCurveTo(560, 295, 760, 370);
  ctx.quadraticCurveTo(910, 300, 1024, 395);
  ctx.lineTo(1024, 512);
  ctx.lineTo(0, 512);
  ctx.closePath();
  ctx.fill();

  const drawTree = (x: number, y: number, r: number, col: string) => {
    ctx.fillStyle = '#6B4226';
    ctx.fillRect(x - 10, y + r * 0.4, 20, 95);
    ctx.fillStyle = col;
    ctx.strokeStyle = '#2B4229';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.arc(x - r * 0.55, y + r * 0.25, r * 0.68, 0, Math.PI * 2);
    ctx.arc(x + r * 0.55, y + r * 0.22, r * 0.72, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  };
  drawTree(135, 365, 52, '#3D7D48');
  drawTree(240, 385, 42, '#4F9453');
  drawTree(800, 380, 45, '#4F9453');
  drawTree(905, 360, 54, '#3D7D48');
  ctx.restore();
  return finishTex(c);
}

export function makeS1MiddleLayerTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 440;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 1024, 440);
  ctx.fillStyle = '#FBF6EA';
  ctx.strokeStyle = '#2E2118';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(108, 128, 700, 304, 18);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(96, 164);
  ctx.lineTo(458, 34);
  ctx.lineTo(820, 164);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(816, 178, 168, 254, 24);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#F5E6C8';
  ctx.strokeStyle = '#33251B';
  ctx.lineWidth = 4;
  ctx.fillRect(136, 164, 644, 252);
  ctx.strokeRect(136, 164, 644, 252);

  ctx.fillStyle = '#C95434';
  ctx.beginPath();
  ctx.moveTo(116, 164);
  ctx.lineTo(458, 56);
  ctx.lineTo(800, 164);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#3E8C84';
  ctx.fillRect(268, 184, 380, 46);
  ctx.strokeStyle = '#F7C843';
  ctx.lineWidth = 3;
  ctx.strokeRect(268, 184, 380, 46);
  ctx.fillStyle = '#EFE6D2';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SV VIDYALAYA', 458, 208);

  ctx.fillStyle = '#6B3E26';
  ctx.beginPath();
  ctx.moveTo(408, 416);
  ctx.lineTo(408, 304);
  ctx.arc(458, 304, 50, Math.PI, 0);
  ctx.lineTo(508, 416);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#33251B';
  ctx.stroke();

  [174, 266, 562, 654].forEach((wx) => {
    [252, 336].forEach((wy) => {
      ctx.fillStyle = '#FBE29D';
      ctx.fillRect(wx, wy, 58, 56);
      ctx.strokeStyle = '#33251B';
      ctx.lineWidth = 3.5;
      ctx.strokeRect(wx, wy, 58, 56);
      ctx.beginPath();
      ctx.moveTo(wx + 29, wy);
      ctx.lineTo(wx + 29, wy + 56);
      ctx.moveTo(wx, wy + 28);
      ctx.lineTo(wx + 58, wy + 28);
      ctx.stroke();
    });
  });

  ctx.fillStyle = '#C9B190';
  ctx.strokeStyle = '#33251B';
  ctx.lineWidth = 4;
  ctx.fillRect(838, 206, 24, 210);
  ctx.strokeRect(838, 206, 24, 210);
  ctx.fillRect(938, 206, 24, 210);
  ctx.strokeRect(938, 206, 24, 210);
  ctx.fillRect(828, 196, 144, 28);
  ctx.strokeRect(828, 196, 144, 28);
  ctx.fillStyle = '#6B4226';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('BELL', 900, 398);
  return finishTex(c);
}

export function makeS1FrontLayerTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 360;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 1024, 360);
  ctx.fillStyle = '#FBF6EA';
  ctx.strokeStyle = '#2E2118';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(16, 224, 992, 128, 30);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(78, 56, 240, 220, 24);
  ctx.roundRect(380, 118, 230, 160, 30);
  ctx.roundRect(720, 74, 210, 200, 30);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#73AC58';
  ctx.beginPath();
  ctx.roundRect(30, 238, 964, 100, 22);
  ctx.fill();

  [[60, 290], [345, 295], [648, 288], [952, 295]].forEach(([fx, fy], idx) => {
    ctx.fillStyle = idx % 2 === 0 ? '#F7C843' : '#E0452F';
    ctx.beginPath();
    ctx.arc(fx, fy, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFDF5';
    ctx.beginPath();
    ctx.arc(fx, fy, 4, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.strokeStyle = '#8C522E';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(106, 270);
  ctx.lineTo(148, 86);
  ctx.lineTo(246, 86);
  ctx.lineTo(288, 270);
  ctx.stroke();
  ctx.strokeStyle = '#33251B';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(176, 88);
  ctx.lineTo(176, 204);
  ctx.moveTo(216, 88);
  ctx.lineTo(216, 204);
  ctx.stroke();
  ctx.fillStyle = '#E8862E';
  ctx.fillRect(166, 202, 60, 14);
  ctx.strokeRect(166, 202, 60, 14);

  const drawKid = (x: number, shirt: string, hair: string, armsUp: boolean) => {
    ctx.fillStyle = '#2B3A42';
    ctx.fillRect(x - 14, 240, 11, 44);
    ctx.fillRect(x + 3, 240, 11, 44);
    ctx.fillStyle = shirt;
    ctx.strokeStyle = '#2B2018';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(x - 22, 184, 44, 58, 10);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = shirt;
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 20, 196);
    ctx.lineTo(x - 36, armsUp ? 162 : 224);
    ctx.moveTo(x + 20, 196);
    ctx.lineTo(x + 36, armsUp ? 162 : 224);
    ctx.stroke();
    ctx.fillStyle = '#C98E64';
    ctx.strokeStyle = '#2B2018';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(x, 158, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.arc(x, 150, 22, Math.PI, 0);
    ctx.fill();
    ctx.strokeStyle = '#2B2018';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x, 160, 8, 0.2, Math.PI - 0.2);
    ctx.stroke();
  };
  drawKid(438, '#E0452F', '#221A16', true);
  drawKid(505, '#3E8C84', '#1E1815', false);
  drawKid(568, '#F7C843', '#221A16', true);

  ctx.fillStyle = '#6B241E';
  ctx.strokeStyle = '#2B2018';
  ctx.lineWidth = 4;
  ctx.fillRect(772, 228, 106, 52);
  ctx.strokeRect(772, 228, 106, 52);
  ctx.fillStyle = '#F7C843';
  ctx.font = 'bold 18px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('2015–16', 825, 259);
  ctx.fillStyle = '#E8BE42';
  ctx.fillRect(814, 196, 22, 34);
  ctx.strokeRect(814, 196, 22, 34);
  ctx.beginPath();
  ctx.moveTo(772, 102);
  ctx.lineTo(878, 102);
  ctx.quadraticCurveTo(868, 198, 825, 198);
  ctx.quadraticCurveTo(782, 198, 772, 102);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#E8BE42';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(768, 138, 18, Math.PI * 0.5, Math.PI * 1.5);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(882, 138, 18, -Math.PI * 0.5, Math.PI * 0.5);
  ctx.stroke();
  ctx.fillStyle = '#FFF3B0';
  ctx.font = 'bold 42px Georgia, serif';
  ctx.fillText('★', 825, 160);
  return finishTex(c);
}

// ======================= SPREAD 2: EVENING (VISWASAI JR. COLLEGE) =======================
export function makeS2BackLayerTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 1024, 512);
  ctx.fillStyle = '#FBF6EA';
  ctx.strokeStyle = '#2E2118';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(28, 502);
  ctx.lineTo(28, 290);
  ctx.quadraticCurveTo(100, 100, 290, 118);
  ctx.quadraticCurveTo(420, 24, 512, 24);
  ctx.quadraticCurveTo(604, 24, 734, 118);
  ctx.quadraticCurveTo(924, 100, 996, 290);
  ctx.lineTo(996, 502);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(46, 492);
  ctx.lineTo(46, 295);
  ctx.quadraticCurveTo(116, 120, 296, 136);
  ctx.quadraticCurveTo(420, 44, 512, 44);
  ctx.quadraticCurveTo(604, 44, 728, 136);
  ctx.quadraticCurveTo(908, 120, 978, 295);
  ctx.lineTo(978, 492);
  ctx.closePath();
  ctx.clip();

  const dusk = ctx.createLinearGradient(0, 40, 0, 490);
  dusk.addColorStop(0, '#3C2F5A');
  dusk.addColorStop(0.5, '#C0664D');
  dusk.addColorStop(1, '#F2AE57');
  ctx.fillStyle = dusk;
  ctx.fillRect(0, 0, 1024, 512);

  // Crescent evening moon
  ctx.fillStyle = '#FFF0B8';
  ctx.beginPath();
  ctx.arc(240, 190, 48, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#734454';
  ctx.beginPath();
  ctx.arc(262, 178, 42, 0, Math.PI * 2);
  ctx.fill();

  // First evening stars
  ctx.fillStyle = '#FFF6D6';
  [[440, 120], [600, 150], [740, 190], [360, 210], [820, 250], [160, 250]].forEach(([sx, sy]) => {
    ctx.beginPath();
    ctx.arc(sx, sy, 5, 0, Math.PI * 2);
    ctx.fill();
  });

  // Dusk horizon hills
  ctx.fillStyle = '#3B2834';
  ctx.beginPath();
  ctx.moveTo(0, 495);
  ctx.quadraticCurveTo(220, 320, 460, 390);
  ctx.quadraticCurveTo(720, 285, 1024, 385);
  ctx.lineTo(1024, 512);
  ctx.lineTo(0, 512);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  return finishTex(c);
}

export function makeS2MiddleLayerTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 440;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 1024, 440);
  ctx.fillStyle = '#FBF6EA';
  ctx.strokeStyle = '#2B2018';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(110, 96, 684, 336, 18);
  ctx.roundRect(816, 156, 166, 276, 80);
  ctx.fill();
  ctx.stroke();

  // College building body
  ctx.fillStyle = '#E8D6B9';
  ctx.strokeStyle = '#2E2118';
  ctx.lineWidth = 4;
  ctx.fillRect(140, 146, 624, 274);
  ctx.strokeRect(140, 146, 624, 274);
  // Parapet cornice
  ctx.fillStyle = '#8A3E2A';
  ctx.fillRect(128, 120, 648, 32);
  ctx.strokeRect(128, 120, 648, 32);

  // Sign banner
  ctx.fillStyle = '#2F3D4E';
  ctx.fillRect(242, 164, 420, 44);
  ctx.strokeStyle = '#F7C843';
  ctx.lineWidth = 3;
  ctx.strokeRect(242, 164, 420, 44);
  ctx.fillStyle = '#F7E9CC';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('VISWASAI JR. COLLEGE', 452, 186);

  // Regular dimly lit windows
  [180, 270, 566, 656].forEach((wx) => {
    [238, 326].forEach((wy) => {
      ctx.fillStyle = '#4B5563';
      ctx.fillRect(wx, wy, 56, 56);
      ctx.strokeStyle = '#2E2118';
      ctx.lineWidth = 3.5;
      ctx.strokeRect(wx, wy, 56, 56);
    });
  });

  // Central study window frame (glow overlay sits right here!)
  ctx.fillStyle = '#332C2F';
  ctx.fillRect(392, 238, 120, 134);
  ctx.strokeStyle = '#2E2118';
  ctx.lineWidth = 4;
  ctx.strokeRect(392, 238, 120, 134);
  ctx.beginPath();
  ctx.moveTo(452, 238);
  ctx.lineTo(452, 372);
  ctx.moveTo(392, 305);
  ctx.lineTo(512, 305);
  ctx.stroke();

  // Tall vintage clock dial on right cutout
  ctx.fillStyle = '#FFF8E6';
  ctx.strokeStyle = '#2E2118';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(899, 240, 62, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#6B1916';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(899, 240);
  ctx.lineTo(899, 198);
  ctx.moveTo(899, 240);
  ctx.lineTo(932, 256);
  ctx.stroke();
  ctx.fillStyle = '#4B3624';
  ctx.font = 'bold 17px sans-serif';
  ctx.fillText('7:30 PM', 899, 344);
  ctx.fillText('STUDY HOUR', 899, 372);

  return finishTex(c);
}

export function makeS2FrontLayerTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 360;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 1024, 360);
  ctx.fillStyle = '#FBF6EA';
  ctx.strokeStyle = '#2B2018';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(16, 236, 992, 114, 24);
  ctx.roundRect(70, 82, 250, 196, 16);
  ctx.roundRect(710, 66, 250, 212, 16);
  ctx.roundRect(410, 116, 200, 162, 26);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#8C5C3D';
  ctx.beginPath();
  ctx.roundRect(30, 250, 964, 86, 18);
  ctx.fill();

  // Stacked colourful book towers (left & right)
  const drawStack = (x: number, books: Array<[number, number, string, string]>) => {
    let y = 266;
    books.forEach(([w, h, col, label]) => {
      y -= h;
      ctx.fillStyle = col;
      ctx.strokeStyle = '#2B2018';
      ctx.lineWidth = 3.5;
      ctx.fillRect(x - w / 2, y, w, h);
      ctx.strokeRect(x - w / 2, y, w, h);
      ctx.fillStyle = '#FFFDF5';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, x, y + h / 2);
    });
  };
  drawStack(195, [
    [186, 36, '#3E8C84', 'PHYSICS'],
    [168, 36, '#C95434', 'CHEMISTRY'],
    [152, 36, '#3A4F7A', 'MATHS'],
    [136, 34, '#D9A73E', 'NOTES'],
  ]);
  drawStack(835, [
    [192, 38, '#6B1916', 'MPC · XII'],
    [172, 36, '#3E8C84', 'FORMULAS'],
    [154, 34, '#E8862E', 'PRACTICE'],
    [138, 36, '#2D3A4F', 'REVISION'],
  ]);

  // Illustrated warm desk lamp in centre
  ctx.fillStyle = '#D9A73E';
  ctx.strokeStyle = '#2B2018';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(458, 240, 104, 24, 8);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#C99232';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(510, 240);
  ctx.quadraticCurveTo(466, 178, 514, 152);
  ctx.stroke();
  ctx.fillStyle = '#E0452F';
  ctx.beginPath();
  ctx.moveTo(468, 178);
  ctx.lineTo(558, 178);
  ctx.lineTo(536, 134);
  ctx.lineTo(490, 134);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Warm glow cone under shade
  ctx.fillStyle = 'rgba(255,224,130,0.45)';
  ctx.beginPath();
  ctx.moveTo(476, 180);
  ctx.lineTo(550, 180);
  ctx.lineTo(596, 250);
  ctx.lineTo(430, 250);
  ctx.closePath();
  ctx.fill();

  return finishTex(c);
}

// ======================= SPREAD 3: NIGHT (PANIMALAR AI & ML) =======================
export function makeS3BackLayerTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 1024, 512);
  ctx.fillStyle = '#FBF6EA';
  ctx.strokeStyle = '#212B30';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(28, 502);
  ctx.lineTo(28, 290);
  ctx.quadraticCurveTo(100, 100, 290, 118);
  ctx.quadraticCurveTo(420, 24, 512, 24);
  ctx.quadraticCurveTo(604, 24, 734, 118);
  ctx.quadraticCurveTo(924, 100, 996, 290);
  ctx.lineTo(996, 502);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(46, 492);
  ctx.lineTo(46, 295);
  ctx.quadraticCurveTo(116, 120, 296, 136);
  ctx.quadraticCurveTo(420, 44, 512, 44);
  ctx.quadraticCurveTo(604, 44, 728, 136);
  ctx.quadraticCurveTo(908, 120, 978, 295);
  ctx.lineTo(978, 492);
  ctx.closePath();
  ctx.clip();

  const night = ctx.createLinearGradient(0, 40, 0, 490);
  night.addColorStop(0, '#0F1824');
  night.addColorStop(0.65, '#1D3342');
  night.addColorStop(1, '#2D5858');
  ctx.fillStyle = night;
  ctx.fillRect(0, 0, 1024, 512);

  // Twinkling painted stars
  for (let i = 0; i < 42; i++) {
    const sx = 64 + ((i * 197) % 896);
    const sy = 64 + ((i * 89) % 280);
    ctx.fillStyle = i % 3 === 0 ? '#FFE599' : '#E6F5F3';
    ctx.beginPath();
    ctx.arc(sx, sy, i % 4 === 0 ? 4.5 : 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Small glowing neural network constellation across the sky!
  const l1 = [[310, 145], [310, 215], [310, 285]];
  const l2 = [[512, 120], [512, 185], [512, 250], [512, 315]];
  const l3 = [[714, 175], [714, 260]];
  ctx.strokeStyle = 'rgba(110,229,216,0.55)';
  ctx.lineWidth = 2.5;
  l1.forEach(([x1, y1]) => l2.forEach(([x2, y2]) => {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }));
  l2.forEach(([x1, y1]) => l3.forEach(([x2, y2]) => {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }));
  [...l1, ...l2, ...l3].forEach(([nx, ny], i) => {
    ctx.fillStyle = i % 2 === 0 ? '#F7C843' : '#6CE5D8';
    ctx.strokeStyle = '#FFFDF5';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(nx, ny, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  ctx.restore();
  return finishTex(c);
}

export function makeS3MiddleLayerTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 440;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 1024, 440);
  ctx.fillStyle = '#FBF6EA';
  ctx.strokeStyle = '#222A2E';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(70, 126, 560, 306, 16);
  ctx.roundRect(654, 146, 306, 286, 22);
  ctx.fill();
  ctx.stroke();

  // Main campus academic block (left)
  ctx.fillStyle = '#DCE4E3';
  ctx.strokeStyle = '#243033';
  ctx.lineWidth = 4;
  ctx.fillRect(96, 158, 508, 260);
  ctx.strokeRect(96, 158, 508, 260);
  ctx.fillStyle = '#2A635E';
  ctx.fillRect(86, 140, 528, 34);
  ctx.strokeRect(86, 140, 528, 34);
  ctx.fillStyle = '#F7C843';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('AI & ML BLOCK · PANIMALAR', 350, 157);

  // Warm glowing lab windows
  [132, 222, 312, 402, 492].forEach((wx) => {
    [206, 288].forEach((wy) => {
      ctx.fillStyle = (wx + wy) % 3 === 0 ? '#7CE5DA' : '#FFE08A';
      ctx.fillRect(wx, wy, 58, 52);
      ctx.strokeStyle = '#243033';
      ctx.lineWidth = 3;
      ctx.strokeRect(wx, wy, 58, 52);
    });
  });

  // Arched Campus Gate (right)
  ctx.fillStyle = '#D9B68B';
  ctx.strokeStyle = '#243033';
  ctx.lineWidth = 4;
  ctx.fillRect(682, 198, 42, 222);
  ctx.strokeRect(682, 198, 42, 222);
  ctx.fillRect(890, 198, 42, 222);
  ctx.strokeRect(890, 198, 42, 222);
  ctx.fillStyle = '#6B1916';
  ctx.fillRect(674, 168, 266, 44);
  ctx.strokeRect(674, 168, 266, 44);
  ctx.fillStyle = '#F7C843';
  ctx.font = 'bold 18px Georgia, serif';
  ctx.fillText('CAMPUS GATE', 807, 190);
  return finishTex(c);
}

export function makeS3FrontLayerTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 360;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 1024, 360);
  ctx.fillStyle = '#FBF6EA';
  ctx.strokeStyle = '#222A2E';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(16, 236, 992, 114, 24);
  ctx.roundRect(356, 86, 300, 192, 18);
  ctx.roundRect(78, 92, 196, 152, 12);
  ctx.roundRect(740, 88, 210, 156, 12);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#2D5258';
  ctx.beginPath();
  ctx.roundRect(30, 250, 964, 86, 18);
  ctx.fill();

  // Floating code page cards (left & right)
  const drawCodeCard = (x: number, y: number, title: string, lines: string[]) => {
    ctx.fillStyle = '#18242B';
    ctx.strokeStyle = '#3E8C84';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(x, y, 164, 120, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F7C843';
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(title, x + 12, y + 26);
    ctx.fillStyle = '#85E2D7';
    ctx.font = '13px monospace';
    lines.forEach((l, i) => ctx.fillText(l, x + 12, y + 52 + i * 22));
  };
  drawCodeCard(94, 108, 'model.py', ['def train():', '  fit(X, y)', '  return rf']);
  drawCodeCard(756, 104, 'rag.py', ['search(q)', 'cite(src)', 'refuse()']);

  // Glowing open laptop in centre
  ctx.fillStyle = '#243036';
  ctx.strokeStyle = '#111618';
  ctx.lineWidth = 4;
  ctx.fillRect(390, 114, 232, 134);
  ctx.strokeRect(390, 114, 232, 134);
  ctx.fillStyle = '#10242A';
  ctx.fillRect(404, 128, 204, 106);
  ctx.fillStyle = '#6CE5D8';
  ctx.font = 'bold 18px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('> B.Tech AI & ML', 506, 164);
  ctx.fillStyle = '#F7C843';
  ctx.font = 'bold 16px monospace';
  ctx.fillText('GLITCH · VP', 506, 198);
  // Keyboard base
  ctx.fillStyle = '#536269';
  ctx.beginPath();
  ctx.moveTo(372, 250);
  ctx.lineTo(640, 250);
  ctx.lineTo(656, 274);
  ctx.lineTo(356, 274);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  return finishTex(c);
}

/** Tossable graduation cap cutout texture. */
export function makeGradCapTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 160;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 160);
  ctx.fillStyle = '#FBF6EA';
  ctx.strokeStyle = '#15110F';
  ctx.lineWidth = 6;
  // White backing
  ctx.beginPath();
  ctx.moveTo(128, 18);
  ctx.lineTo(240, 66);
  ctx.lineTo(128, 114);
  ctx.lineTo(16, 66);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Dark mortarboard
  ctx.fillStyle = '#1E242B';
  ctx.beginPath();
  ctx.moveTo(128, 28);
  ctx.lineTo(222, 66);
  ctx.lineTo(128, 102);
  ctx.lineTo(34, 66);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(86, 88, 84, 40);
  // Gold tassel
  ctx.strokeStyle = '#F7C843';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(128, 66);
  ctx.lineTo(212, 82);
  ctx.lineTo(216, 134);
  ctx.stroke();
  ctx.fillStyle = '#F7C843';
  ctx.beginPath();
  ctx.arc(216, 138, 10, 0, Math.PI * 2);
  ctx.fill();
  return finishTex(c);
}

/** Crisp golden glow overlay matching all 5 upper & central college study windows on S2! */
export function makeS2WindowGlowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 440;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 1024, 440);
  const glowRect = (x: number, y: number, w: number, h: number) => {
    ctx.fillStyle = 'rgba(255,216,96,0.42)';
    ctx.fillRect(x - 10, y - 10, w + 20, h + 20);
    ctx.fillStyle = '#FFE47A';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#6B4016';
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, w, h);
  };
  [180, 270, 566, 656].forEach((wx) => {
    [238, 326].forEach((wy) => glowRect(wx, wy, 56, 56));
  });
  glowRect(392, 238, 120, 134);
  ctx.strokeStyle = '#6B4016';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(452, 238);
  ctx.lineTo(452, 372);
  ctx.moveTo(392, 305);
  ctx.lineTo(512, 305);
  ctx.stroke();
  return finishTex(c);
}

/** Pull tab paper strip texture. */
export function makePullTabTexture(label: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 80;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#F7C843';
  ctx.fillRect(0, 0, 256, 80);
  ctx.strokeStyle = '#2B2018';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 248, 72);
  ctx.fillStyle = '#15110F';
  ctx.font = 'bold 28px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 128, 42);
  return finishTex(c);
}

/** Brass school bell cutout texture. */
export function makeBellTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 160;
  c.height = 160;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 160, 160);
  ctx.fillStyle = '#E8B838';
  ctx.strokeStyle = '#2B2018';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(80, 20);
  ctx.bezierCurveTo(126, 22, 124, 96, 138, 122);
  ctx.lineTo(22, 122);
  ctx.bezierCurveTo(36, 96, 34, 22, 80, 20);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#6B4226';
  ctx.beginPath();
  ctx.arc(80, 132, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  return finishTex(c);
}
