import { useEffect } from 'react'
import { useServices } from '../state/BuilderContext'
import { useStore } from '../state/createStore'
import { Icon } from './ui/Icon'

const VISIBLE_MS = 5000

/** The live region stays mounted so that screen readers announce each message. */
export function NoticeBar() {
  const { notices } = useServices()
  const notice = useStore(notices, (current) => current)

  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(notices.dismiss, VISIBLE_MS)
    return () => clearTimeout(timer)
  }, [notice, notices])

  return (
    <div className="notice-region" role="status">
      {notice && (
        <div className="notice" data-tone={notice.tone} key={notice.id}>
          <span>{notice.message}</span>
          <button type="button" aria-label="Dismiss message" onClick={notices.dismiss}>
            <Icon name="close" />
          </button>
        </div>
      )}
    </div>
  )
}
