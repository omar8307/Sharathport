import * as THREE from 'three';

export function createMeadowTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#96B27A';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle organic meadow variation
  const tones = ['#8CA870', '#A1BD84', '#90AC74', '#9EB880'];
  for (let i = 0; i < 1600; i++) {
    ctx.fillStyle = tones[i % tones.length];
    const x = ((i * 73) % 512);
    const y = ((i * 137) % 512);
    const r = 2 + (i % 5);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createStoneTexture(maxAnisotropy: number, baseHex = '#E6D8C3'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle flagstone mottling
  for (let i = 0; i < 420; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(138,114,106,0.09)';
    const x = (i * 59) % 256;
    const y = (i * 97) % 256;
    ctx.fillRect(x, y, 6 + (i % 8), 4 + (i % 6));
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createSignTexture(
  label: string,
  accentHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 512, 128);

  // Warm card background with crisp border
  ctx.fillStyle = '#FEF9F2';
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.roundRect(10, 12, 492, 104, 24);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#1D1C18';
  ctx.font = 'bold 34px "Syne", "Instrument Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 256, 65);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  grad.addColorStop(0, 'rgba(29, 28, 24, 0.42)');
  grad.addColorStop(0.55, 'rgba(29, 28, 24, 0.16)');
  grad.addColorStop(1, 'rgba(29, 28, 24, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
