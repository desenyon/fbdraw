// fbdraw - Export: SVG
import * as THREE from 'three';

export function exportSVG(sceneManager) {
    const width = sceneManager.container.clientWidth;
    const height = sceneManager.container.clientHeight;

    sceneManager.renderOnce();

    const dataURL = sceneManager.renderer.domElement.toDataURL('image/png');

    const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg"
     xmlns:xlink="http://www.w3.org/1999/xlink"
     width="${width}" height="${height}"
     viewBox="0 0 ${width} ${height}">
  <defs>
    <style>
      .fbdraw-bg { fill: #0a0a0f; }
      text { font-family: 'SF Mono', 'Fira Code', monospace; fill: #e2e8f0; }
    </style>
  </defs>
  <rect class="fbdraw-bg" width="100%" height="100%"/>
  <image xlink:href="${dataURL}" width="${width}" height="${height}"/>
  <text x="10" y="${height - 10}" font-size="10" fill="#475569">fbdraw</text>
</svg>`;

    return svg;
}
