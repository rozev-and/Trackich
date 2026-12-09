import { Component, type ReactNode } from 'react'
import { useStore } from '../store'

/**
 * Если интерфейс упал с ошибкой — вместо чёрного экрана показать, что случилось, и дать вернуться.
 * Данные не трогаются: они уже сохранены на телефоне
 */
export class Crash extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  render() {
    const { error } = this.state
    if (!error) return this.props.children
    return (
      <div className="mx-auto max-w-lg px-5 pt-16">
        <div className="font-logo mb-6 text-4xl font-black">
          TRACKICH<span className="text-red">.</span>
        </div>
        <div className="widget p-5">
          <div className="text-lg font-semibold">Что-то сломалось</div>
          <div className="mt-1 text-sm text-muted">Твои проекты и время в сохранности. Нажми «Вернуться» — если повторится, пришли текст ниже.</div>
          <pre className="mt-4 max-h-40 overflow-auto whitespace-pre-wrap rounded-2xl bg-card-2 p-3 text-xs text-muted">{String(error.stack ?? error.message).slice(0, 1200)}</pre>
          <button
            onClick={() => {
              useStore.setState({ screen: { name: 'home' }, taskOpen: null })
              this.setState({ error: null })
            }}
            className="mt-4 w-full rounded-full bg-sel py-3 font-semibold text-on-sel"
          >
            Вернуться
          </button>
        </div>
      </div>
    )
  }
}
