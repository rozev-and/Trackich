/**
 * Шрифты для настроек — набор как в MUSICH. Два выбора:
 * шрифт текста (всё, кроме логотипа) и шрифт цифр (таймеры, суммы, время).
 * Все шрифты лежат в приложении (fontsource): офлайн работают.
 */
export interface FontChoice {
  id: string
  name: string
  /** CSS font-family; null — «как в теме» (только для текста) */
  family: string | null
}

export const TEXT_FONTS: FontChoice[] = [
  { id: 'theme', name: 'Как в теме', family: null },
  { id: 'inter', name: 'Inter', family: '"Inter Variable"' },
  { id: 'golos', name: 'Golos', family: '"Golos Text Variable"' },
  { id: 'manrope', name: 'Manrope', family: '"Manrope Variable"' },
  { id: 'montserrat', name: 'Montserrat', family: '"Montserrat Variable"' },
  { id: 'rubik', name: 'Rubik', family: '"Rubik Variable"' },
  { id: 'roboto', name: 'Roboto', family: '"Roboto Variable"' },
  { id: 'nunito', name: 'Nunito', family: '"Nunito Variable"' },
  { id: 'comfortaa', name: 'Comfortaa', family: '"Comfortaa Variable"' },
  { id: 'unbounded', name: 'Unbounded', family: '"Unbounded Variable"' },
  { id: 'jetbrains', name: 'JetBrains Mono', family: '"JetBrains Mono"' },
  { id: 'plex', name: 'IBM Plex Mono', family: '"IBM Plex Mono"' },
  { id: 'pixel', name: 'Press Start 2P', family: '"Press Start 2P"' },
  { id: 'system', name: 'Системный', family: 'system-ui, "Segoe UI", sans-serif' },
]

/** Цифры по умолчанию — Doto, точечный шрифт Nothing; остальное — те же шрифты, что для текста */
export const DEFAULT_DIGIT_FONT = 'doto'
export const DIGIT_FONTS: FontChoice[] = [
  { id: 'doto', name: 'Doto (Nothing)', family: '"Doto"' },
  ...TEXT_FONTS.filter((f) => f.family !== null),
]

/** Шрифт текста из настроек → --user-font (null — шрифт темы) */
export const textFamily = (id: string | null | undefined) => TEXT_FONTS.find((f) => f.id === id)?.family ?? null
/** Шрифт цифр → --num-font (null — Doto из CSS) */
export const digitFamily = (id: string | null | undefined) => DIGIT_FONTS.find((f) => f.id === id)?.family ?? null
