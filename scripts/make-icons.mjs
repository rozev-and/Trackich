// Иконка TRACKICH в стиле Nothing (как у MUSICH): белый круг, чёрный секундомер, красная стрелка.
// Запуск: npm run icons → public/favicon.svg и android mipmap-*/ic_launcher*.png
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import sharp from 'sharp'

const PAPER = '#f4f4f4'
const INK = '#111111'
const RED = '#d71921'

// секундомер в координатах круга радиусом 70 с центром в 0,0: корпус, кнопка сверху, циферблат, метки, стрелка
const ticks = Array.from({ length: 12 }, (_, i) => {
  const a = (i * Math.PI) / 6
  const r1 = i % 3 === 0 ? 19 : 21.5
  const [x1, y1, x2, y2] = [Math.sin(a) * r1, 6 - Math.cos(a) * r1, Math.sin(a) * 24, 6 - Math.cos(a) * 24]
  return `<line x1="${x1.toFixed(2)}" y1="${y1.toFixed(2)}" x2="${x2.toFixed(2)}" y2="${y2.toFixed(2)}" stroke="${INK}" stroke-width="${i % 3 === 0 ? 2.6 : 1.6}" stroke-linecap="round"/>`
}).join('')
const GLYPH = `
  <rect x="-7" y="-41" width="14" height="9" rx="3" fill="${INK}"/>
  <rect x="-2.5" y="-34" width="5" height="6" fill="${INK}"/>
  <rect x="22" y="-28" width="9" height="7" rx="2.5" fill="${INK}" transform="rotate(45 26.5 -24.5)"/>
  <circle cx="0" cy="6" r="35" fill="${INK}"/>
  <circle cx="0" cy="6" r="28" fill="${PAPER}"/>
  ${ticks}
  <path d="M0 6 L13 -9" stroke="${RED}" stroke-width="4" stroke-linecap="round"/>
  <circle cx="0" cy="6" r="4.5" fill="${RED}"/>
  <circle cx="0" cy="6" r="1.6" fill="${INK}"/>`

const svg = ({ bg = 'circle', scale = 1 } = {}) => {
  const back = bg === 'circle' ? `<circle r="70" fill="${PAPER}"/>` : bg === 'square' ? `<rect x="-70" y="-70" width="140" height="140" fill="${PAPER}"/>` : ''
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-70 -70 140 140">${back}<g transform="scale(${scale})">${GLYPH}</g></svg>`
}
const png = (s, size) => sharp(Buffer.from(s), { density: Math.max(72, (72 * size) / 140) * 2 }).resize(size, size).png().toBuffer()

writeFileSync(new URL('../public/favicon.svg', import.meta.url), svg())

const res = new URL('../android/app/src/main/res/', import.meta.url)
if (existsSync(res)) {
  const DENSITIES = { mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 }
  for (const [d, size] of Object.entries(DENSITIES)) {
    const dir = new URL(`mipmap-${d}/`, res)
    mkdirSync(dir, { recursive: true })
    writeFileSync(new URL('ic_launcher.png', dir), await png(svg(), size))
    writeFileSync(new URL('ic_launcher_round.png', dir), await png(svg(), size))
    // слой адаптивной иконки: холст 108dp, система показывает середину ~66dp
    writeFileSync(new URL('ic_launcher_foreground.png', dir), await png(svg({ bg: 'none', scale: 66 / 108 }), Math.round((size * 108) / 48)))
  }
  writeFileSync(
    new URL('values/ic_launcher_background.xml', res),
    `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">${PAPER}</color>\n</resources>\n`,
  )
  console.log('android: mipmap-*/ic_launcher*.png')
}
console.log('public/favicon.svg')
