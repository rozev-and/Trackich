import { useState } from 'react'
import type { LucideIcon } from 'lucide-react'
import {
  Apple,
  Baby,
  Bed,
  Bike,
  BookOpen,
  Brain,
  Briefcase,
  Calculator,
  Calendar,
  Car,
  Camera,
  Cake,
  ChefHat,
  ChessKnight,
  Clapperboard,
  Clock,
  Code,
  Coffee,
  Croissant,
  Dices,
  Dog,
  Drum,
  Dumbbell,
  Film,
  Flag,
  Landmark,
  FlaskConical,
  Flower2,
  Footprints,
  Gamepad2,
  Gift,
  GraduationCap,
  Guitar,
  Hammer,
  Headphones,
  Heart,
  House,
  IceCreamCone,
  Joystick,
  Languages,
  Laptop,
  Leaf,
  Lightbulb,
  Medal,
  Mic,
  Moon,
  Music,
  NotebookPen,
  Palette,
  PenTool,
  PersonStanding,
  Pizza,
  Phone,
  Piano,
  Plane,
  Presentation,
  Puzzle,
  Rocket,
  Scissors,
  ShoppingCart,
  Smile,
  Soup,
  Spade,
  SprayCan,
  Star,
  Stethoscope,
  Target,
  TreePine,
  Trophy,
  Utensils,
  Volleyball,
  Wallet,
  Waves,
  Wrench,
} from 'lucide-react'
import { Sheet } from './ui'
import { SIGHTS, sightByKey } from './Sights'

type Item = { key: string; name: string; Icon: LucideIcon }

/**
 * Иконки для проектов и дел — по группам того, на что засекают время. В каждой группе по 6: ровно ряд сетки.
 * Ключ сохраняется в данных: у старых ключей значок не меняем
 */
export const GROUPS: { title: string; icons: Item[] }[] = [
  {
    title: 'Учёба',
    icons: [
      { key: 'book-open', name: 'Чтение', Icon: BookOpen },
      { key: 'graduation', name: 'Учёба', Icon: GraduationCap },
      { key: 'languages', name: 'Языки', Icon: Languages },
      { key: 'calculator', name: 'Математика', Icon: Calculator },
      { key: 'flask', name: 'Наука', Icon: FlaskConical },
      { key: 'notebook', name: 'Конспекты', Icon: NotebookPen },
    ],
  },
  {
    title: 'Спорт',
    icons: [
      { key: 'dumbbell', name: 'Зал', Icon: Dumbbell },
      { key: 'footprints', name: 'Бег', Icon: Footprints },
      { key: 'bike', name: 'Велосипед', Icon: Bike },
      { key: 'waves', name: 'Плавание', Icon: Waves },
      { key: 'ball', name: 'Игры с мячом', Icon: Volleyball },
      { key: 'medal', name: 'Достижения', Icon: Medal },
    ],
  },
  {
    title: 'Музыка',
    icons: [
      { key: 'music', name: 'Музыка', Icon: Music },
      { key: 'guitar', name: 'Гитара', Icon: Guitar },
      { key: 'piano', name: 'Пианино', Icon: Piano },
      { key: 'drum', name: 'Барабаны', Icon: Drum },
      { key: 'mic', name: 'Вокал', Icon: Mic },
      { key: 'headphones', name: 'Сведение', Icon: Headphones },
    ],
  },
  {
    title: 'Творчество и увлечения',
    icons: [
      { key: 'palette', name: 'Рисование', Icon: Palette },
      { key: 'pen-tool', name: 'Дизайн', Icon: PenTool },
      { key: 'camera', name: 'Фото', Icon: Camera },
      { key: 'clapperboard', name: 'Видео', Icon: Clapperboard },
      { key: 'scissors', name: 'Шитьё', Icon: Scissors },
      { key: 'chef-hat', name: 'Готовка', Icon: ChefHat },
    ],
  },
  {
    title: 'Работа',
    icons: [
      { key: 'briefcase', name: 'Работа', Icon: Briefcase },
      { key: 'code', name: 'Код', Icon: Code },
      { key: 'laptop', name: 'Компьютер', Icon: Laptop },
      { key: 'presentation', name: 'Презентации', Icon: Presentation },
      { key: 'lightbulb', name: 'Идеи', Icon: Lightbulb },
      { key: 'target', name: 'Цель', Icon: Target },
    ],
  },
  {
    title: 'Забота о себе',
    icons: [
      { key: 'brain', name: 'Медитация', Icon: Brain },
      { key: 'heart', name: 'Здоровье', Icon: Heart },
      { key: 'moon', name: 'Сон', Icon: Moon },
      { key: 'apple', name: 'Питание', Icon: Apple },
      { key: 'person', name: 'Йога', Icon: PersonStanding },
      { key: 'smile', name: 'Настроение', Icon: Smile },
    ],
  },
  {
    title: 'Еда',
    icons: [
      { key: 'pizza', name: 'Пицца', Icon: Pizza },
      { key: 'cake', name: 'Торт', Icon: Cake },
      { key: 'coffee', name: 'Кофе', Icon: Coffee },
      { key: 'soup', name: 'Суп', Icon: Soup },
      { key: 'ice-cream', name: 'Мороженое', Icon: IceCreamCone },
      { key: 'croissant', name: 'Выпечка', Icon: Croissant },
    ],
  },
  {
    title: 'Дом и быт',
    icons: [
      { key: 'house', name: 'Дом', Icon: House },
      { key: 'wrench', name: 'Ремонт', Icon: Wrench },
      { key: 'spray', name: 'Уборка', Icon: SprayCan },
      { key: 'shopping-cart', name: 'Покупки', Icon: ShoppingCart },
      { key: 'wallet', name: 'Деньги', Icon: Wallet },
      { key: 'dog', name: 'Питомец', Icon: Dog },
    ],
  },
  {
    title: 'Игры',
    icons: [
      { key: 'gamepad', name: 'Видеоигры', Icon: Gamepad2 },
      { key: 'joystick', name: 'Аркады', Icon: Joystick },
      { key: 'chess', name: 'Шахматы', Icon: ChessKnight },
      { key: 'dices', name: 'Настолки', Icon: Dices },
      { key: 'puzzle', name: 'Головоломки', Icon: Puzzle },
      { key: 'cards', name: 'Карты', Icon: Spade },
    ],
  },
]

/** Все иконки выбора одним списком */
export const ICONS: Item[] = GROUPS.flatMap((g) => g.icons)

// прежний набор: в выборе их больше нет, но у проектов, где они уже стоят, значок остаётся
const LEGACY: [string, LucideIcon][] = [
  ['bed', Bed],
  ['stethoscope', Stethoscope],
  ['hammer', Hammer],
  ['utensils', Utensils],
  ['gift', Gift],
  ['plane', Plane],
  ['car', Car],
  ['film', Film],
  ['phone', Phone],
  ['calendar', Calendar],
  ['clock', Clock],
  ['star', Star],
  ['rocket', Rocket],
  ['trophy', Trophy],
  ['baby', Baby],
  ['tree', TreePine],
  ['leaf', Leaf],
  ['flower', Flower2],
]

const BY_KEY = new Map<string, LucideIcon>([...LEGACY, ...ICONS.map((i) => [i.key, i.Icon] as [string, LucideIcon])])

/** Значок по ключу (и достопримечательность «sight:FR»); нет такого (или это флаг) — null */
export const iconByKey = (key?: string): LucideIcon | null => (key ? (BY_KEY.get(key) ?? sightByKey(key)) : null)

/**
 * Флаги — для языков и стран: 30 самых изучаемых. В данных — «flag:IT», рисуется картинкой
 * (не эмодзи: Windows эмодзи-флаги не рисует, показывает две буквы)
 */
export const FLAGS: { code: string; name: string }[] = [
  { code: 'GB', name: 'Британия' },
  { code: 'US', name: 'США' },
  { code: 'ES', name: 'Испания' },
  { code: 'MX', name: 'Мексика' },
  { code: 'FR', name: 'Франция' },
  { code: 'DE', name: 'Германия' },
  { code: 'IT', name: 'Италия' },
  { code: 'PT', name: 'Португалия' },
  { code: 'BR', name: 'Бразилия' },
  { code: 'RU', name: 'Россия' },
  { code: 'UA', name: 'Украина' },
  { code: 'PL', name: 'Польша' },
  { code: 'CZ', name: 'Чехия' },
  { code: 'NL', name: 'Голландия' },
  { code: 'SE', name: 'Швеция' },
  { code: 'NO', name: 'Норвегия' },
  { code: 'FI', name: 'Финляндия' },
  { code: 'GR', name: 'Греция' },
  { code: 'TR', name: 'Турция' },
  { code: 'SA', name: 'Арабский' },
  { code: 'IL', name: 'Израиль' },
  { code: 'IN', name: 'Индия' },
  { code: 'CN', name: 'Китай' },
  { code: 'JP', name: 'Япония' },
  { code: 'KR', name: 'Корея' },
  { code: 'VN', name: 'Вьетнам' },
  { code: 'TH', name: 'Таиланд' },
  { code: 'ID', name: 'Индонезия' },
  { code: 'GE', name: 'Грузия' },
  { code: 'KZ', name: 'Казахстан' },
]

// картинки флагов из пакета flag-icons (MIT): в сборку попадают только эти 30.
// wide (4×3) — в выборе, square (1×1) — в аватарке, чтобы флаг заполнял её целиком
// (путь — одной строкой: Vite не разрешает собирать его из частей; список кодов — тот же, что FLAGS ниже)
const WIDE = import.meta.glob<string>('/node_modules/flag-icons/flags/4x3/{gb,us,es,mx,fr,de,it,pt,br,ru,ua,pl,cz,nl,se,no,fi,gr,tr,sa,il,in,cn,jp,kr,vn,th,id,ge,kz}.svg', { eager: true, query: '?url', import: 'default' })
const SQUARE = import.meta.glob<string>('/node_modules/flag-icons/flags/1x1/{gb,us,es,mx,fr,de,it,pt,br,ru,ua,pl,cz,nl,se,no,fi,gr,tr,sa,il,in,cn,jp,kr,vn,th,id,ge,kz}.svg', { eager: true, query: '?url', import: 'default' })
const urlOf = (set: Record<string, string>, code: string) => Object.entries(set).find(([p]) => p.endsWith(`/${code.toLowerCase()}.svg`))?.[1]

export type FlagPics = { wide: string; square: string }

/** «flag:IT» → картинки флага Италии; не флаг (или такого нет в наборе) — null */
export const flagByKey = (key?: string): FlagPics | null => {
  if (!key?.startsWith('flag:')) return null
  const code = key.slice(5)
  const wide = urlOf(WIDE, code)
  const square = urlOf(SQUARE, code)
  return wide && square ? { wide, square } : null
}

const tile = (on: boolean) => `flex aspect-square items-center justify-center rounded-2xl transition-colors ${on ? 'bg-card-3 ring-2 ring-sel' : 'bg-card-2'}`

/** Выбор иконки по группам и её цвета (по умолчанию — цвет проекта); внизу — «Страна»: шторка с флагами */
export function IconPicker({ icon, iconColor, color, onChange }: { icon?: string; iconColor?: string; color: string; onChange: (icon: string, iconColor?: string) => void }) {
  const current = iconColor ?? color
  const [flags, setFlags] = useState(false)
  const [sights, setSights] = useState(false)
  const flag = flagByKey(icon)
  const Sight = sightByKey(icon)
  return (
    <>
      <div className="flex flex-col gap-4">
        {GROUPS.map((g) => (
          <div key={g.title}>
            <div className="label mb-2 text-muted">{g.title}</div>
            <div className="grid grid-cols-6 gap-2">
              {g.icons.map(({ key, name, Icon }) => (
                <button type="button" key={key} title={name} aria-label={name} onClick={() => onChange(key, iconColor)} className={tile(icon === key)}>
                  <Icon size={22} style={{ color: current }} />
                </button>
              ))}
            </div>
          </div>
        ))}
        <div>
          <div className="label mb-2 text-muted">Страна</div>
          <div className="grid grid-cols-6 gap-2">
            <button type="button" title="Флаг страны" aria-label="Флаг страны" onClick={() => setFlags(true)} className={tile(!!flag)}>
              {flag ? <img src={flag.wide} alt="" className="w-3/5 rounded-[3px]" draggable={false} /> : <Flag size={22} style={{ color: current }} />}
            </button>
            <button type="button" title="Достопримечательность" aria-label="Достопримечательность" onClick={() => setSights(true)} className={tile(!!Sight)}>
              {Sight ? <Sight size={22} style={{ color: current }} /> : <Landmark size={22} style={{ color: current }} />}
            </button>
          </div>
        </div>
      </div>
      {flags && (
        <Sheet title="Флаг страны" onBack={() => setFlags(false)} onClose={() => setFlags(false)}>
          <div className="grid grid-cols-5 gap-2">
            {FLAGS.map(({ code, name }) => (
              <button
                type="button"
                key={code}
                title={name}
                aria-label={name}
                onClick={() => {
                  onChange(`flag:${code}`, iconColor)
                  setFlags(false)
                }}
                className={`${tile(icon === `flag:${code}`)} flex-col gap-1.5`}
              >
                <img src={flagByKey(`flag:${code}`)?.wide} alt="" className="w-3/5 rounded-[3px]" draggable={false} />
                <span className="w-full text-center text-[9px] leading-tight whitespace-nowrap text-muted">{name}</span>
              </button>
            ))}
          </div>
        </Sheet>
      )}
      {sights && (
        <Sheet title="Символ страны" onBack={() => setSights(false)} onClose={() => setSights(false)}>
          <div className="grid grid-cols-5 gap-2">
            {SIGHTS.map(({ code, country, name, Icon }) => (
              <button
                type="button"
                key={code}
                title={`${country}: ${name}`}
                aria-label={`${country}: ${name}`}
                onClick={() => {
                  onChange(`sight:${code}`, iconColor)
                  setSights(false)
                }}
                className={`${tile(icon === `sight:${code}`)} flex-col gap-1.5`}
              >
                <Icon size={34} strokeWidth={1.75} style={{ color: current }} />
                <span className="w-full text-center text-[9px] leading-tight whitespace-nowrap text-muted">{country}</span>
              </button>
            ))}
          </div>
        </Sheet>
      )}
    </>
  )
}
