import sharp from 'sharp'
import { mkdir, writeFile } from 'node:fs/promises'

const publicDir = new URL('../public/', import.meta.url)
await mkdir(new URL('icons/', publicDir), { recursive: true })

// Negra provisional. Se conserva el nombre de cada recurso instalado.
const source = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="1024" height="1024">
  <rect width="64" height="64" fill="#1a1d1c"/>
  <g fill="#f2ede0">
    <ellipse cx="28" cy="44" rx="13" ry="8.5" transform="rotate(-24 28 44)"/>
    <rect x="35" y="10" width="5" height="32" rx="2.5"/>
  </g>
</svg>`)
await writeFile(new URL('icon.png', publicDir), await sharp(source).png().toBuffer())

async function raster(size) {
  // Toda la nota queda a menos del 40% del centro en la versión maskable.
  return sharp(source).resize(size, size).png().toBuffer()
}

for (const size of [192, 512]) {
  await writeFile(new URL(`icons/ydale-${size}.png`, publicDir), await raster(size))
  await writeFile(new URL(`icons/ydale-maskable-${size}.png`, publicDir), await raster(size))
}
for (const size of [152, 167, 180]) {
  const name = size === 180 ? 'apple-touch-icon.png' : `icons/ydale-apple-${size}.png`
  await writeFile(new URL(name, publicDir), await raster(size))
}
for (const size of [16, 32]) {
  await writeFile(new URL(`icons/ydale-favicon-${size}.png`, publicDir), await raster(size))
}

// ICO con tres imágenes PNG reales, cada una rasterizada desde la fuente.
const sizes = [16, 32, 48]
const images = await Promise.all(sizes.map((size) => raster(size)))
const header = Buffer.alloc(6 + 16 * sizes.length)
header.writeUInt16LE(1, 2)
header.writeUInt16LE(sizes.length, 4)
let offset = header.length
images.forEach((bytes, index) => {
  const entry = 6 + index * 16
  header[entry] = sizes[index]
  header[entry + 1] = sizes[index]
  header.writeUInt16LE(1, entry + 4)
  header.writeUInt16LE(32, entry + 6)
  header.writeUInt32LE(bytes.length, entry + 8)
  header.writeUInt32LE(offset, entry + 12)
  offset += bytes.length
})
await writeFile(new URL('favicon.ico', publicDir), Buffer.concat([header, ...images]))
console.log('Iconos PWA, maskable, Apple y favicon generados desde la nota provisional.')
