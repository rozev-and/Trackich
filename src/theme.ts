import { useEffect, useState } from 'react'
import { useStore } from './store'
import { applyTheme } from './lib/themes'
import { digitFamily, textFamily } from './lib/fonts'

const media = () => window.matchMedia('(prefers-color-scheme: dark)')
export const systemDark = () => media().matches

/** Применяет оформление из настроек и следит за системной темой, если выбрано «Как в системе» */
export function useLook() {
  const look = useStore((s) => s.look)
  const [dark, setDark] = useState(systemDark())
  useEffect(() => {
    const m = media()
    const on = () => setDark(m.matches)
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [])
  useEffect(() => {
    const mode = look.mode === 'system' ? (dark ? 'dark' : 'light') : look.mode
    applyTheme(mode, look.palette, look.accent, look.blocks)
    // все размеры в rem — один размер шрифта у <html> масштабирует весь интерфейс
    document.documentElement.style.setProperty('--rk', String(look.radius ?? 1))
    // шрифты: текст и цифры выбираются отдельно; без выбора остаётся шрифт темы и Doto
    const text = textFamily(look.textFont)
    const digits = digitFamily(look.digitFont)
    if (text) document.documentElement.style.setProperty('--user-font', text)
    else document.documentElement.style.removeProperty('--user-font')
    if (digits) document.documentElement.style.setProperty('--num-font', digits)
    else document.documentElement.style.removeProperty('--num-font')
    document.documentElement.style.fontSize = `${16 * (look.scale || 1)}px`
  }, [look, dark])
}
