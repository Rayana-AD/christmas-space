import * as THREE from 'three';

function makeTexture(draw, size = 512, repeatX = 1, repeatY = 1) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  draw(ctx, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  texture.needsUpdate = true;
  return texture;
}

export function woodFloorTexture() {
  return makeTexture((ctx, size) => {
    ctx.fillStyle = '#6a3d24';
    ctx.fillRect(0, 0, size, size);
    const plankH = 42;
    for (let y = 0, row = 0; y < size; y += plankH, row += 1) {
      const offset = row % 2 === 0 ? 0 : 70;
      for (let x = -offset; x < size; x += 150) {
        const shade = 92 + ((x * 13 + y * 7) % 28);
        ctx.fillStyle = `rgb(${shade + 28}, ${shade - 8}, ${shade - 36})`;
        ctx.fillRect(x + 2, y + 2, 146, plankH - 4);
        ctx.strokeStyle = 'rgba(70, 36, 18, 0.28)';
        ctx.beginPath();
        for (let i = 0; i < 5; i += 1) {
          const gy = y + 8 + i * 7;
          ctx.moveTo(x + 6, gy);
          ctx.bezierCurveTo(x + 40, gy + 2, x + 90, gy - 2, x + 140, gy + 1);
        }
        ctx.stroke();
      }
    }
  }, 512, 7, 6);
}

export function plasterTexture() {
  return makeTexture((ctx, size) => {
    ctx.fillStyle = '#f0e2cf';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 1800; i += 1) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      ctx.fillStyle = `rgba(180, 140, 100, ${Math.random() * 0.08})`;
      ctx.fillRect(x, y, 2, 2);
    }
  }, 512, 3, 2);
}

export function rugTexture() {
  return makeTexture((ctx, size) => {
    ctx.fillStyle = '#8d2430';
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = '#e8c27a';
    ctx.lineWidth = 18;
    ctx.strokeRect(28, 28, size - 56, size - 56);
    ctx.lineWidth = 6;
    ctx.strokeRect(52, 52, size - 104, size - 104);
    ctx.fillStyle = '#f3ddb0';
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(size / 2 + Math.cos(a) * 120, size / 2 + Math.sin(a) * 120, 16, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, 54, 0, Math.PI * 2);
    ctx.fill();
  }, 512, 1, 1);
}

export function snowTexture() {
  return makeTexture((ctx, size) => {
    ctx.fillStyle = '#dfe9f7';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 2400; i += 1) {
      ctx.fillStyle = `rgba(255,255,255,${0.15 + Math.random() * 0.4})`;
      ctx.fillRect(Math.random() * size, Math.random() * size, 2, 2);
    }
  }, 512, 18, 18);
}

export function barkTexture() {
  return makeTexture((ctx, size) => {
    ctx.fillStyle = '#5a3824';
    ctx.fillRect(0, 0, size, size);
    for (let x = 0; x < size; x += 10) {
      ctx.fillStyle = `rgba(40, 22, 12, ${0.15 + (x % 20) / 80})`;
      ctx.fillRect(x, 0, 4, size);
    }
  }, 256, 1, 2);
}

export function fabricTexture(base = '#9d2b32') {
  return makeTexture((ctx, size) => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    for (let i = 0; i < size; i += 6) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, size);
      ctx.stroke();
    }
  }, 256, 2, 2);
}

export function knitTexture(base, accent) {
  return makeTexture((ctx, size) => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = accent;
    for (let y = 0; y < size; y += 28) {
      for (let x = 0; x < size; x += 28) {
        ctx.beginPath();
        ctx.moveTo(x + 14, y + 4);
        ctx.lineTo(x + 24, y + 14);
        ctx.lineTo(x + 14, y + 24);
        ctx.lineTo(x + 4, y + 14);
        ctx.closePath();
        ctx.fill();
      }
    }
  }, 256, 2, 2);
}
