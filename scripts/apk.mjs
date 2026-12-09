// Собирает APK и кладёт его в корень проекта как TRACKICH.apk.
// Есть ключ подписи (TRACKICH_KEYSTORE… или MUSICH_KEYSTORE… в переменных окружения) — релизная сборка, подписанная им:
// такой APK ставится поверх прошлого на любом компьютере. Ключа нет — отладочная, как раньше (только для проверки)
import { execSync } from 'node:child_process'
import { copyFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const env = (name) => process.env[`TRACKICH_${name}`] || process.env[`MUSICH_${name}`]
const release = !!env('KEYSTORE')
if (release) for (const n of ['KEYSTORE_PASSWORD', 'KEY_ALIAS', 'KEY_PASSWORD']) if (!env(n)) throw new Error(`Есть KEYSTORE, но нет ${n} — задай TRACKICH_${n} или MUSICH_${n}`)

const android = fileURLToPath(new URL('../android/', import.meta.url))
const gradlew = join(android, process.platform === 'win32' ? 'gradlew.bat' : 'gradlew')
execSync(`"${gradlew}" ${release ? 'assembleRelease' : 'assembleDebug'} --console=plain -q`, { cwd: android, stdio: 'inherit', shell: true })
const out = release ? 'app/build/outputs/apk/release/app-release.apk' : 'app/build/outputs/apk/debug/app-debug.apk'
copyFileSync(join(android, out), fileURLToPath(new URL('../TRACKICH.apk', import.meta.url)))
console.log(`→ TRACKICH.apk (${release ? 'подписан ключом' : 'отладочный — только для проверки'})`)
