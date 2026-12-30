import { Music } from 'lucide-react'
import { useI18n } from '@/shared/i18n'
import { safeMusicUrl } from '../model/schema'

interface MusicLinkProps {
  url?: string
  className: string
  size: number
}

export function MusicLink({ url, className, size }: MusicLinkProps) {
  const { t } = useI18n()
  const href = safeMusicUrl(url)
  if (!href) return null
  return (
    <a className={className} href={href} target="_blank" rel="noopener noreferrer"
      aria-label={t('openMusic')} title={t('openMusic')} onClick={event => event.stopPropagation()}>
      <Music size={size} aria-hidden="true" />
    </a>
  )
}
