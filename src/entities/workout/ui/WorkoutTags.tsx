import { BicepsFlexed, Dumbbell, Heart, House, Sun } from 'lucide-react'
import { tagLabels, useI18n } from '@/shared/i18n'
import { isPresetTag, normalizeTags } from '../model/tags'

const icons = {
  cardio: Heart, strength: BicepsFlexed, equipment: Dumbbell, 'no-equipment': Dumbbell,
  outdoor: Sun, indoor: House,
}

export function TagIcon({ tag }: { tag: string }) {
  const { locale } = useI18n()
  if (!isPresetTag(tag)) return <span className="truncate" title={tag}>{tag}</span>
  const label = tagLabels[tag][locale]
  const Icon = tag === '15min' || tag === '30min' || tag === '45min' ? null : icons[tag]
  return (
    <span role="img" aria-label={label} title={label} className="relative inline-flex items-center text-xs font-bold">
      {Icon ? <Icon size={19} aria-hidden="true" /> : tag}
      {tag === 'no-equipment' && <svg aria-hidden="true" className="absolute inset-0 size-full" viewBox="0 0 24 24">
        <path d="M2 2l20 20" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
      </svg>}
    </span>
  )
}

export function WorkoutTags({ tags }: { tags: string[] }) {
  return (
    <div className="flex flex-wrap gap-1.5 text-xs text-muted">
      {normalizeTags(tags).map(tag => (
        <span key={tag} className="inline-flex min-h-8 max-w-full items-center rounded-lg bg-white/5 px-2.5 py-1">
          <TagIcon tag={tag} />
        </span>
      ))}
    </div>
  )
}
