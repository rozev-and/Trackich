import { createLucideIcon, type LucideIcon } from 'lucide-react'

/**
 * Достопримечательности стран — свои рисунки в стиле lucide (сетка 24×24, линия 2, скруглённые концы),
 * поэтому выглядят как остальные иконки и красятся в цвет проекта. В данных — «sight:FR».
 * По одной на каждую из 30 стран выбора флага; новые добавлять сюда же и в ORDER
 */
type Node = Parameters<typeof createLucideIcon>[1]
const icon = (name: string, paths: string[], extra: Node = []): LucideIcon =>
  createLucideIcon(name, [...paths.map((d, i) => ['path', { d, key: `p${i}` }] as Node[number]), ...extra])

const LIST: { code: string; country: string; name: string; Icon: LucideIcon }[] = [
  {
    code: 'FR',
    country: 'Франция',
    name: 'Эйфелева башня',
    Icon: icon('eiffel', ['M12 2v3', 'M10.5 5h3', 'M10.5 5 9 12l-3 10', 'M13.5 5 15 12l3 10', 'M8.5 12h7', 'M7.65 16.5h8.7', 'M9.5 22a2.5 2.5 0 0 1 5 0']),
  },
  {
    code: 'IT',
    country: 'Италия',
    name: 'Колизей',
    Icon: icon('colosseum', [
      // овал в три яруса; правый край ниже — обрушенная часть, по ней Колизей и узнают
      'M2 20V8.5C5 7 8.5 6.5 12 6.5c3 0 5.5.3 7.5.9L22 11v9',
      'M2 12.5c3-1 6.5-1.5 10-1.5s7 .5 10 1.5',
      'M2 16.5c3-1 6.5-1.5 10-1.5s7 .5 10 1.5',
      'M4 20v-1.5a1 1 0 0 1 2 0V20',
      'M8 20v-1.5a1 1 0 0 1 2 0V20',
      'M12 20v-1.5a1 1 0 0 1 2 0V20',
      'M16 20v-1.5a1 1 0 0 1 2 0V20',
      'M4 16v-1.5a1 1 0 0 1 2 0V16',
      'M8 15.5V14a1 1 0 0 1 2 0v1.5',
      'M12 15.5V14a1 1 0 0 1 2 0v1.5',
      'M16 16v-1.5a1 1 0 0 1 2 0V16',
      'M5 10.5V9.5', 'M9 10V9', 'M13 10V9', 'M17 10.5v-1',
      'M1 20h22',
    ]),
  },
  {
    code: 'GB',
    country: 'Британия',
    name: 'Биг-Бен',
    Icon: icon('big-ben', ['M12 2 9.5 6h5z', 'M9.5 6v16', 'M14.5 6v16', 'M9.5 14h5', 'M6 22h12'], [['circle', { cx: '12', cy: '10', r: '2', key: 'c' }]]),
  },
  {
    code: 'US',
    country: 'США',
    name: 'Статуя Свободы',
    Icon: icon(
      'liberty',
      ['M15.5 2v3', 'M14.5 5h2', 'M12.5 10 15.5 5', 'M9 5.5 8 4.5', 'M11 5V3.5', 'M13 5.5l1-1', 'M9 10h4l1 8H8z', 'M6 18h10v4H6z'],
      [['circle', { cx: '11', cy: '7.5', r: '1.5', key: 'c' }]],
    ),
  },
  {
    code: 'RU',
    country: 'Россия',
    name: 'Собор Василия Блаженного',
    Icon: icon('st-basil', [
      'M12 1v1.5',
      'M12 2.5c-1 2-3 3-3 5h6c0-2-2-3-3-5z',
      'M10 7.5h4V22',
      'M10 7.5V22',
      'M6 9c-.7 1.3-2 2-2 3.3h4c0-1.3-1.3-2-2-3.3z',
      'M4.5 12.3V22',
      'M7.5 12.3V22',
      'M18 9c-.7 1.3-2 2-2 3.3h4c0-1.3-1.3-2-2-3.3z',
      'M16.5 12.3V22',
      'M19.5 12.3V22',
      'M2 22h20',
    ]),
  },
  {
    code: 'DE',
    country: 'Германия',
    name: 'Бранденбургские ворота',
    Icon: icon('brandenburg', ['M10 4V2h4v2', 'M5 4h14v3H5z', 'M3 7h18', 'M5 7v13', 'M9 7v13', 'M15 7v13', 'M19 7v13', 'M3 20h18']),
  },
  {
    code: 'JP',
    country: 'Япония',
    name: 'Тории',
    Icon: icon('torii', ['M2 5c4 1 16 1 20 0', 'M4 9h16', 'M7 5.8V22', 'M17 5.8V22', 'M12 6v3']),
  },
  {
    code: 'CN',
    country: 'Китай',
    name: 'Фонарик',
    // традиционный квадратный фонарь: крыша с загнутыми краями, рамка со стенками, кисточка снизу
    Icon: icon('lantern', [
      'M12 1v2.5',
      'M4.5 6 8 3.5h8L19.5 6z',
      'M7 6h10v12H7z',
      'M7 9h10',
      'M7 15h10',
      'M10 9v6',
      'M14 9v6',
      'M9 18v2h6v-2',
      'M12 20v3',
    ]),
  },
  {
    code: 'IN',
    country: 'Индия',
    name: 'Тадж-Махал',
    Icon: icon('taj-mahal', [
      'M12 1v2',
      'M12 3c-2 2-4 3-4 6h8c0-3-2-4-4-6z',
      'M7 9h10v13',
      'M7 9v13',
      'M10.5 22v-4a1.5 1.5 0 0 1 3 0v4',
      'M3 22V9',
      'M21 22V9',
      'M3 7v2',
      'M21 7v2',
      'M1.5 22h21',
    ]),
  },
  {
    code: 'GR',
    country: 'Греция',
    name: 'Парфенон',
    Icon: icon('parthenon', ['M2 8l10-5 10 5z', 'M3 10h18', 'M5 10v9', 'M8.5 10v9', 'M12 10v9', 'M15.5 10v9', 'M19 10v9', 'M3 19h18', 'M2 22h20']),
  },
  {
    code: 'NL',
    country: 'Голландия',
    name: 'Мельница',
    Icon: icon('windmill', ['M10 10h4l2 12H8z', 'M10 10l2-2 2 2', 'M12 8 6 2', 'M12 8l6-6', 'M12 8l-6 6', 'M12 8l6 6', 'M11 22v-3h2v3']),
  },
  {
    code: 'BR',
    country: 'Бразилия',
    name: 'Христос-Искупитель',
    Icon: icon('redeemer', ['M4 8h16', 'M10 7h4l.5 9h-5z', 'M2 22l6-5 4 1 4-2 6 6'], [['circle', { cx: '12', cy: '4', r: '1.5', key: 'c' }]]),
  },
  {
    code: 'MX',
    country: 'Мексика',
    name: 'Пирамида',
    Icon: icon('pyramid-mx', ['M3 21h18L16 9H8z', 'M5 17h14', 'M6.5 13h11', 'M10 9V6h4v3', 'M11 21V9', 'M13 21V9']),
  },
  {
    code: 'ES',
    country: 'Испания',
    name: 'Саграда Фамилия',
    Icon: icon('sagrada', ['M3 22V12l1.5-5L6 12v10', 'M7.5 22V9L9 2l1.5 7v13', 'M13.5 22V9L15 2l1.5 7v13', 'M18 22V12l1.5-5L21 12v10', 'M10.5 22v-3a1.5 1.5 0 0 1 3 0v3', 'M2 22h20']),
  },
  {
    code: 'PT',
    country: 'Португалия',
    name: 'Башня Белен',
    Icon: icon('belem', ['M9 22V7h6v15', 'M8 7h8', 'M8 7V5', 'M10.7 7V5', 'M13.3 7V5', 'M16 7V5', 'M4 22v-6h5', 'M20 22v-6h-5', 'M11 11h2v3h-2z', 'M2 22h20']),
  },
  {
    code: 'UA',
    country: 'Украина',
    name: 'Лавра',
    Icon: icon('lavra', ['M12 1v3', 'M10.5 2.5h3', 'M12 4c-1.5 1.2-3 2.5-3 4a3 3 0 0 0 6 0c0-1.5-1.5-2.8-3-4z', 'M10 11v3', 'M14 11v3', 'M5 14h14', 'M6 14v8', 'M18 14v8', 'M10.5 22v-3a1.5 1.5 0 0 1 3 0v3', 'M3 22h18']),
  },
  {
    code: 'PL',
    country: 'Польша',
    name: 'Дворец культуры',
    Icon: icon('pkin', ['M12 1v3', 'M10.5 4h3v4h-3z', 'M9 8h6v6H9z', 'M7 14h10v8H7z', 'M3 22v-5h4', 'M21 22v-5h-4', 'M2 22h20']),
  },
  {
    code: 'CZ',
    country: 'Чехия',
    name: 'Карлов мост',
    Icon: icon('charles-bridge', ['M15 14V5h5v9', 'M15 5l2.5-3L20 5', 'M2 14h20', 'M2 14v8', 'M22 14v8', 'M4 22v-2a3 3 0 0 1 6 0v2', 'M14 22v-2a3 3 0 0 1 6 0v2']),
  },
  {
    code: 'SE',
    country: 'Швеция',
    name: 'Корабль викингов',
    Icon: icon('viking-ship', ['M2 15h20l-3 5H5z', 'M12 15V3', 'M7 4h10l-1 8H8z', 'M2 15c0-2 1-3 2-3', 'M22 15c0-2-1-3-2-3']),
  },
  {
    code: 'NO',
    country: 'Норвегия',
    name: 'Фьорд',
    Icon: icon('fjord', ['M2 17 8 7l4 6 3-4 7 8', 'M6.2 10 8 11l1.8-1', 'M2 21c2 0 2-1 4-1s2 1 4 1 2-1 4-1 2 1 4 1 2-1 4-1']),
  },
  {
    code: 'FI',
    country: 'Финляндия',
    name: 'Собор в Хельсинки',
    Icon: icon('helsinki', ['M12 2v3', 'M8 9a4 4 0 0 1 8 0', 'M8 9v4', 'M16 9v4', 'M4 13a1.5 1.5 0 0 1 3 0', 'M17 13a1.5 1.5 0 0 1 3 0', 'M4 13h16', 'M4 13v9', 'M20 13v9', 'M9 16v6', 'M12 16v6', 'M15 16v6', 'M3 22h18']),
  },
  {
    code: 'TR',
    country: 'Турция',
    name: 'Голубая мечеть',
    Icon: icon('blue-mosque', ['M7 14a5 5 0 0 1 10 0', 'M12 9V6', 'M6 14h12v8H6z', 'M10.5 22v-3a1.5 1.5 0 0 1 3 0v3', 'M3 3v19', 'M21 3v19', 'M2 10h2', 'M20 10h2', 'M1.5 22h21']),
  },
  {
    code: 'SA',
    country: 'Арабский',
    name: 'Пальма в пустыне',
    Icon: icon('palm', ['M12 20c0-4 1-7 0-10', 'M12 10c-2-3-5-3-7-2', 'M12 10c2-3 5-3 7-2', 'M12 10c-1-3-3-5-6-5', 'M12 10c1-3 3-5 6-5', 'M2 22c3-3 7-4 10-4s7 1 10 4']),
  },
  {
    code: 'IL',
    country: 'Израиль',
    name: 'Башня Давида',
    Icon: icon('david-tower', ['M12 5V2', 'M9 8a3 3 0 0 1 6 0', 'M9 22V8h6v14', 'M11.5 11h1', 'M2 22v-7h7', 'M22 22v-7h-7', 'M3 15v-2', 'M6 15v-2', 'M18 15v-2', 'M21 15v-2']),
  },
  {
    code: 'KR',
    country: 'Корея',
    name: 'Башня Намсан',
    Icon: icon('namsan', ['M12 1v5', 'M9 6h6l-1 3h-4z', 'M11 9v8', 'M13 9v8', 'M2 22c3-4 6-5 10-5s7 1 10 5']),
  },
  {
    code: 'VN',
    country: 'Вьетнам',
    name: 'Шляпа нон',
    Icon: icon('non-la', ['M2 17 12 4l10 13c-3 1.5-7 2-10 2s-7-.5-10-2z', 'M7 18.5c1 2.5 3 3.5 5 3.5s4-1 5-3.5', 'M12 4 9 18.5', 'M12 4l3 14.5']),
  },
  {
    code: 'TH',
    country: 'Таиланд',
    name: 'Ступа',
    Icon: icon('chedi', ['M12 1v6', 'M12 7c-1 2-5 4-5 8h10c0-4-4-6-5-8z', 'M6 15h12v3H6z', 'M4 18h16v4H4z']),
  },
  {
    code: 'ID',
    country: 'Индонезия',
    name: 'Боробудур',
    Icon: icon('borobudur', ['M12 10V6', 'M9 13a3 3 0 0 1 6 0', 'M7 16v-3h10v3', 'M5 19v-3h14v3', 'M3 22v-3h18v3', 'M2 22h20']),
  },
  {
    code: 'GE',
    country: 'Грузия',
    name: 'Храм Джвари',
    Icon: icon('jvari', ['M9 7l3-5 3 5z', 'M9 7h6v5H9z', 'M12 9v1.5', 'M5 12h14', 'M5 12v10', 'M19 12v10', 'M10.5 22v-3a1.5 1.5 0 0 1 3 0v3', 'M3 22h18']),
  },
  {
    code: 'KZ',
    country: 'Казахстан',
    name: 'Байтерек',
    Icon: icon('baiterek', ['M12 22v-7', 'M12 15c-3-1-5-4-5-8', 'M12 15c3-1 5-4 5-8', 'M8 22h8'], [['circle', { cx: '12', cy: '7', r: '3', key: 'c' }]]),
  },
]

// в том же порядке, что флаги в выборе страны
const ORDER = 'GB US ES MX FR DE IT PT BR RU UA PL CZ NL SE NO FI GR TR SA IL IN CN JP KR VN TH ID GE KZ'.split(' ')
export const SIGHTS = [...LIST].sort((a, b) => ORDER.indexOf(a.code) - ORDER.indexOf(b.code))

const BY_CODE = new Map(SIGHTS.map((s) => [s.code, s]))

/** «sight:FR» → рисунок Эйфелевой башни; не достопримечательность — null */
export const sightByKey = (key?: string): LucideIcon | null => (key?.startsWith('sight:') ? (BY_CODE.get(key.slice(6))?.Icon ?? null) : null)
