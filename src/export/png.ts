export function exportPng(
  canvas: HTMLCanvasElement,
  sketchName: string,
  scale: number = 1,
): void {
  if (scale === 1) {
    // Export at current canvas resolution
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, filename(sketchName));
    }, 'image/png');
    return;
  }

  // Export at higher resolution by creating an offscreen canvas
  const offscreen = document.createElement('canvas');
  const dpr = window.devicePixelRatio || 1;
  // The canvas already renders at DPR, so the "logical" size is canvas.width/dpr
  const logicalWidth = canvas.width / dpr;
  const logicalHeight = canvas.height / dpr;
  offscreen.width = logicalWidth * scale;
  offscreen.height = logicalHeight * scale;

  const ctx = offscreen.getContext('2d')!;
  // Scale up the source canvas content
  ctx.drawImage(canvas, 0, 0, offscreen.width, offscreen.height);

  offscreen.toBlob((blob) => {
    if (blob) downloadBlob(blob, filename(sketchName));
  }, 'image/png');
}

function filename(sketchName: string): string {
  const slug = sketchName.toLowerCase().replace(/\s+/g, '-');
  const ts = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  return `${slug}-${ts}.png`;
}

function downloadBlob(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  // Defer revocation so the browser has time to start the download
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
