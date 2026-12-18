export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob), link = document.createElement('a'); link.href = url; link.download = filename; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export async function exportCharts(root: HTMLElement, title: string) {
  const figures = [...root.querySelectorAll<HTMLElement>('.ui-chart')];
  if (!figures.length) throw new Error('NO_CHARTS');
  const canvas = document.createElement('canvas'); canvas.width = 1280; canvas.height = 80 + figures.length * 400;
  const context = canvas.getContext('2d'); if (!context) throw new Error('CANVAS_UNAVAILABLE');
  const theme = getComputedStyle(root); context.fillStyle = theme.getPropertyValue('--surface').trim() || '#ffffff'; context.fillRect(0, 0, canvas.width, canvas.height); context.fillStyle = theme.getPropertyValue('--text').trim() || '#172B3A'; context.font = '600 20px Inter, sans-serif'; context.fillText(title, 32, 40);
  for (const [index, figure] of figures.entries()) {
    const original = figure.querySelector('svg'); if (!original) continue;
    const copy = original.cloneNode(true) as SVGElement;
    const source = [original, ...original.querySelectorAll('*')], targets = [copy, ...copy.querySelectorAll('*')];
    source.forEach((node, i) => { const style = getComputedStyle(node); for (const key of ['fill', 'stroke', 'color', 'font-family', 'font-size', 'font-weight']) targets[i].setAttribute(key, style.getPropertyValue(key)); });
    copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(copy)], { type: 'image/svg+xml;charset=utf-8' }));
    try { const image = new Image(); image.src = url; await image.decode(); context.font = '500 16px Inter, sans-serif'; context.fillText(figure.querySelector('figcaption')?.textContent ?? '', 32, 80 + index * 400); context.drawImage(image, 32, 96 + index * 400, 1216, 320); } finally { URL.revokeObjectURL(url); }
  }
  const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(b => b ? resolve(b) : reject(new Error('PNG_FAILED')), 'image/png'));
  downloadBlob(blob, 'insights.png');
}
