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
  // Subtle plank seams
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

  // Rich deep burgundy-red cloth grain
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

  // Embossed spine crease band on left
  ctx.fillStyle = 'rgba(20,5,5,0.38)';
  ctx.fillRect(0, 0, 38, 680);
  ctx.fillStyle = '#D9A73E';
  ctx.fillRect(38, 0, 5, 680);

  // Double gold filigreed frame
  ctx.strokeStyle = '#E8BE5A';
  ctx.lineWidth = 8;
  ctx.strokeRect(64, 48, 404, 584);
  ctx.lineWidth = 2.5;
  ctx.strokeRect(80, 64, 372, 552);

  // Decorative top emblem (rising sun & tiny seven hills motif — original artwork)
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

  // Title "My journey"
  ctx.fillStyle = '#330A08';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('My', 268, 304);
  ctx.fillText('journey', 268, 372);

  ctx.fillStyle = '#F7D778';
  ctx.fillText('My', 266, 301);
  ctx.fillText('journey', 266, 369);

  // Divider ornament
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

  // Subtitle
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

/** Handmade cream paper page with faint grain, warm edges, and gutter shadow. */
export function makePaperTexture(side: 'left' | 'right', withTrack = false): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 680;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#F3EAD5';
  ctx.fillRect(0, 0, 512, 680);

  // Subtle paper fibers
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = i % 3 === 0 ? 'rgba(130,104,70,0.06)' : 'rgba(255,252,240,0.22)';
    const x = (i * 97) % 512;
    const y = (i * 53) % 680;
    ctx.fillRect(x, y, 2 + (i % 8), 1.5);
  }

  // Aged border tint
  ctx.strokeStyle = 'rgba(166,138,94,0.35)';
  ctx.lineWidth = 14;
  ctx.strokeRect(0, 0, 512, 680);

  // Fine ink frame
  ctx.strokeStyle = 'rgba(65,48,32,0.22)';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, 464, 632);

  // Gutter crease shadow
  const gx = side === 'left' ? 512 : 0;
  const grad = ctx.createLinearGradient(gx, 0, side === 'left' ? 430 : 82, 0);
  grad.addColorStop(0, 'rgba(64,40,20,0.38)');
  grad.addColorStop(1, 'rgba(64,40,20,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(side === 'left' ? 430 : 0, 0, 82, 680);

  // Painted grass ground & morning athletics track across S1 spread
  if (withTrack) {
    const grass = ctx.createLinearGradient(0, 390, 0, 660);
    grass.addColorStop(0, '#96BF75');
    grass.addColorStop(1, '#6C9B52');
    ctx.fillStyle = grass;
    ctx.fillRect(26, 390, 460, 260);

    // Subtle cream running track lanes curving across both pages
    ctx.save();
    ctx.strokeStyle = '#C9683B';
    ctx.lineWidth = 46;
    ctx.beginPath();
    if (side === 'left') {
      ctx.arc(470, 535, 195, Math.PI * 0.55, Math.PI * 1.45);
    } else {
      ctx.arc(42, 535, 195, -Math.PI * 0.45, Math.PI * 0.45);
    }
    ctx.stroke();

    ctx.strokeStyle = '#F5E7CC';
    ctx.lineWidth = 3;
    [ -14, 0, 14 ].forEach((rOff) => {
      ctx.beginPath();
      if (side === 'left') {
        ctx.arc(470, 535, 195 + rOff, Math.PI * 0.55, Math.PI * 1.45);
      } else {
        ctx.arc(42, 535, 195 + rOff, -Math.PI * 0.45, Math.PI * 0.45);
      }
      ctx.stroke();
    });
    ctx.restore();

    // Small illustrated caption on left page
    if (side === 'left') {
      ctx.fillStyle = '#3C2819';
      ctx.font = 'bold 26px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('Chapter One', 240, 90);
      ctx.font = 'italic 20px Georgia, serif';
      ctx.fillStyle = '#6B4828';
      ctx.fillText('Morning bells & running tracks', 240, 124);
      ctx.strokeStyle = 'rgba(201,104,59,0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(110, 144);
      ctx.lineTo(370, 144);
      ctx.stroke();

      // Drawn ink sketch of running shoes / laurel ribbon on left page
      ctx.fillStyle = '#7A502D';
      ctx.font = 'bold 17px sans-serif';
      ctx.fillText('SV VIDYALAYA · 2020–21', 240, 190);
      ctx.fillStyle = '#4E3724';
      ctx.font = '18px Georgia, serif';
      ctx.fillText('Where curiosity began', 240, 232);
      ctx.fillText('with morning assemblies,', 240, 260);
      ctx.fillText('playground races, and a', 240, 288);
      ctx.fillText('first athletics trophy.', 240, 316);
      ctx.fillStyle = '#C9683B';
      ctx.font = 'bold 18px Georgia, serif';
      ctx.fillText('★  Class V Champion · 2015–16  ★', 240, 358);
    }
  }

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

/** S1 BACK pop-up cutout: morning sky arc, golden sun, rays, clouds, hills & leafy trees. */
export function makeS1BackLayerTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 1024, 512);

  // Outer thick white die-cut paper silhouette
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

  // Clip inside paper border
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

  // Warm morning sky gradient
  const sky = ctx.createLinearGradient(0, 40, 0, 480);
  sky.addColorStop(0, '#8AD0E3');
  sky.addColorStop(0.55, '#FBE2A0');
  sky.addColorStop(1, '#F6B96E');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1024, 512);

  // Rising golden sun + rays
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

  // Soft white painted clouds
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

  // Distant green rolling hills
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

  // Leafy rounded trees flanking the school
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

/** S1 MIDDLE pop-up cutout: illustrated school building, roof, windows, bell arch. */
export function makeS1MiddleLayerTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 440;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 1024, 440);

  // White die-cut paper silhouette around school + bell arch + flagpole base
  ctx.fillStyle = '#FBF6EA';
  ctx.strokeStyle = '#2E2118';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(108, 128, 700, 304, 18);
  ctx.fill();
  ctx.stroke();
  // Gable peak behind roof
  ctx.beginPath();
  ctx.moveTo(96, 164);
  ctx.lineTo(458, 34);
  ctx.lineTo(820, 164);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Side stone bell arch paper backing
  ctx.beginPath();
  ctx.roundRect(816, 178, 168, 254, 24);
  ctx.fill();
  ctx.stroke();

  // School main cream walls
  ctx.fillStyle = '#F5E6C8';
  ctx.strokeStyle = '#33251B';
  ctx.lineWidth = 4;
  ctx.fillRect(136, 164, 644, 252);
  ctx.strokeRect(136, 164, 644, 252);

  // Terracotta pitched roof
  ctx.fillStyle = '#C95434';
  ctx.beginPath();
  ctx.moveTo(116, 164);
  ctx.lineTo(458, 56);
  ctx.lineTo(800, 164);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Roof tile scallops
  ctx.strokeStyle = 'rgba(70,22,10,0.45)';
  ctx.lineWidth = 3;
  for (let row = 0; row < 3; row++) {
    const ry = 100 + row * 22;
    const span = 120 + row * 120;
    ctx.beginPath();
    ctx.moveTo(458 - span, ry);
    ctx.lineTo(458 + span, ry);
    ctx.stroke();
  }

  // Banner board above entrance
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

  // Warm arched entrance doorway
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

  // Classroom windows (2 rows flanking entrance)
  const winCols = [174, 266, 562, 654];
  winCols.forEach((wx) => {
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

  // Stone bell arch frame (right side — moving bell hangs separately!)
  ctx.fillStyle = '#C9B190';
  ctx.strokeStyle = '#33251B';
  ctx.lineWidth = 4;
  ctx.fillRect(838, 206, 24, 210);
  ctx.strokeRect(838, 206, 24, 210);
  ctx.fillRect(938, 206, 24, 210);
  ctx.strokeRect(938, 206, 24, 210);
  ctx.fillRect(828, 196, 144, 28);
  ctx.strokeRect(828, 196, 144, 28);

  // Small label under bell
  ctx.fillStyle = '#6B4226';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('BELL', 900, 398);

  return finishTex(c);
}

/** S1 FRONT pop-up cutout: dignified illustrated children, swing set, gold trophy & flowers. */
export function makeS1FrontLayerTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 360;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 1024, 360);

  // Grassy paper base strip with white die-cut border
  ctx.fillStyle = '#FBF6EA';
  ctx.strokeStyle = '#2E2118';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(16, 224, 992, 128, 30);
  ctx.fill();
  ctx.stroke();

  // Backing silhouettes behind swing, children & trophy
  ctx.beginPath();
  ctx.roundRect(78, 56, 240, 220, 24);
  ctx.roundRect(380, 118, 230, 160, 30);
  ctx.roundRect(720, 74, 210, 200, 30);
  ctx.fill();
  ctx.stroke();

  // Grass paint inside strip
  ctx.fillStyle = '#73AC58';
  ctx.beginPath();
  ctx.roundRect(30, 238, 964, 100, 22);
  ctx.fill();

  // Simple wildflowers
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

  // 1. SWING SET (left)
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

  // 2. HAPPY ILLUSTRATED CHILDREN (centre — joyful, dignified)
  const drawKid = (x: number, shirt: string, hair: string, armsUp: boolean) => {
    // Legs
    ctx.fillStyle = '#2B3A42';
    ctx.fillRect(x - 14, 240, 11, 44);
    ctx.fillRect(x + 3, 240, 11, 44);
    // Shirt
    ctx.fillStyle = shirt;
    ctx.strokeStyle = '#2B2018';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(x - 22, 184, 44, 58, 10);
    ctx.fill();
    ctx.stroke();
    // Arms
    ctx.strokeStyle = shirt;
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 20, 196);
    ctx.lineTo(x - 36, armsUp ? 162 : 224);
    ctx.moveTo(x + 20, 196);
    ctx.lineTo(x + 36, armsUp ? 162 : 224);
    ctx.stroke();
    // Head
    ctx.fillStyle = '#C98E64';
    ctx.strokeStyle = '#2B2018';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(x, 158, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Hair
    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.arc(x, 150, 22, Math.PI, 0);
    ctx.fill();
    // Smile
    ctx.strokeStyle = '#2B2018';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x, 160, 8, 0.2, Math.PI - 0.2);
    ctx.stroke();
  };
  drawKid(438, '#E0452F', '#221A16', true);
  drawKid(505, '#3E8C84', '#1E1815', false);
  drawKid(568, '#F7C843', '#221A16', true);

  // 3. GOLD ATHLETICS TROPHY (right, with "2015–16")
  ctx.fillStyle = '#6B241E';
  ctx.strokeStyle = '#2B2018';
  ctx.lineWidth = 4;
  ctx.fillRect(772, 228, 106, 52);
  ctx.strokeRect(772, 228, 106, 52);
  ctx.fillStyle = '#F7C843';
  ctx.font = 'bold 18px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('2015–16', 825, 259);
  // Stem & cup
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
  // Handles
  ctx.strokeStyle = '#E8BE42';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(768, 138, 18, Math.PI * 0.5, Math.PI * 1.5);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(882, 138, 18, -Math.PI * 0.5, Math.PI * 0.5);
  ctx.stroke();
  // Star highlight
  ctx.fillStyle = '#FFF3B0';
  ctx.font = 'bold 42px Georgia, serif';
  ctx.fillText('★', 825, 160);

  return finishTex(c);
}

/** Pull tab paper strip texture ("RING BELL ▸"). */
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
