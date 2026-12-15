import { createStore } from './createStore'

export interface Notice {
  id: number
  tone: 'info' | 'success' | 'error'
  message: string
}

let nextId = 1

export function createNoticeStore(initial: Notice | null = null) {
  const store = createStore<Notice | null>(initial)
  return {
    ...store,
    show(message: string, tone: Notice['tone'] = 'info') {
      store.set({ id: nextId++, tone, message })
    },
    dismiss() {
      store.set(null)
    },
  }
}

export type NoticeStore = ReturnType<typeof createNoticeStore>
