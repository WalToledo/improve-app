// Regenera todos los íconos desde src/app/icon.svg: `node scripts/generar-iconos.mjs` (y `npm run build` para chequear).
import { chromium } from "@playwright/test";
import { readFileSync, writeFileSync } from "node:fs";
const fuente = readFileSync("src/app/icon.svg", "utf8");
// Maskable: Android recorta hasta un círculo del 80 %; achico el dibujo para que la hoja no quede al borde.
const maskable = fuente.replace('<g transform="translate(0 -34)">', '<g transform="translate(256 256) scale(0.74) translate(-256 -290)">');
const b = await chromium.launch();
const p = await b.newPage();
async function png(svg, size) {
  await p.setViewportSize({ width: size, height: size });
  await p.setContent('<body style="margin:0">' + svg.replace("<svg ", '<svg width="' + size + '" height="' + size + '" ') + "</body>");
  return p.screenshot({ clip: { x: 0, y: 0, width: size, height: size }, omitBackground: true });
}
writeFileSync("src/app/apple-icon.png", await png(fuente, 180));
writeFileSync("public/icon-192.png", await png(fuente, 192));
writeFileSync("public/icon-512.png", await png(fuente, 512));
writeFileSync("public/icon-maskable-512.png", await png(maskable, 512));

// favicon.ico con PNGs adentro (16, 32, 48): cabecera + directorio + datos.
const imgs = [16, 32, 48];
const datos = [];
// El decodificador de ICO exige PNG RGBA: las capturas salen RGB, así que estos se exportan desde un canvas.
await p.setContent("<body></body>");
for (const s of imgs) {
  const b64 = await p.evaluate(async ([svg, s]) => {
    const img = new Image(); img.src = "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svg))); await img.decode();
    const c = document.createElement("canvas"); c.width = c.height = s; c.getContext("2d").drawImage(img, 0, 0, s, s);
    return c.toDataURL("image/png").split(",")[1];
  }, [fuente, s]);
  datos.push(Buffer.from(b64, "base64"));
}
const cab = Buffer.alloc(6); cab.writeUInt16LE(0, 0); cab.writeUInt16LE(1, 2); cab.writeUInt16LE(imgs.length, 4);
let offset = 6 + 16 * imgs.length;
const dir = imgs.map((s, i) => { const e = Buffer.alloc(16); e.writeUInt8(s, 0); e.writeUInt8(s, 1); e.writeUInt16LE(1, 4); e.writeUInt16LE(32, 6);
  e.writeUInt32LE(datos[i].length, 8); e.writeUInt32LE(offset, 12); offset += datos[i].length; return e; });
writeFileSync("src/app/favicon.ico", Buffer.concat([cab, ...dir, ...datos]));
await b.close();
