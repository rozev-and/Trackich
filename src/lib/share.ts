import { Capacitor } from '@capacitor/core'
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'

/**
 * Отдать файл: на телефоне — через «Поделиться» (в Telegram, на Диск, в Файлы), в браузере — скачать.
 * 'error' — файл не записался: об этом надо сказать, иначе кажется, что архив сохранён
 */
export async function shareFile(name: string, text: string, mime: string): Promise<'ok' | 'cancel' | 'error'> {
  if (Capacitor.isNativePlatform()) {
    let uri: string
    try {
      uri = (await Filesystem.writeFile({ path: name, data: text, directory: Directory.Cache, encoding: Encoding.UTF8 })).uri
    } catch {
      return 'error'
    }
    try {
      await Share.share({ title: name, files: [uri] })
      return 'ok'
    } catch {
      return 'cancel' // закрыла окно «Поделиться» — ничего страшного
    }
  }
  try {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([text], { type: mime }))
    a.download = name
    a.click()
    // ссылку убираем не сразу: часть браузеров начинает скачивание уже после click()
    setTimeout(() => URL.revokeObjectURL(a.href), 10000)
    return 'ok'
  } catch {
    return 'error'
  }
}

/** Деньги: «12 500 ₽» */
export const money = (v: number, cur: string) => `${Math.round(v).toLocaleString('ru-RU')} ${cur}`
