export const presetTags = [
  'cardio', 'strength', 'equipment', 'no-equipment', '15min', '30min', '45min', 'outdoor', 'indoor',
] as const
export type PresetTag = typeof presetTags[number]

const aliases = new Map<string, PresetTag>([
  ['fuerza', 'strength'], ['conmaterial', 'equipment'], ['withequipment', 'equipment'],
  ['sinmaterial', 'no-equipment'], ['withoutequipment', 'no-equipment'],
  ['exterior', 'outdoor'], ['interior', 'indoor'],
])
for (const tag of presetTags) aliases.set(tag.replaceAll('-', ''), tag)

export function normalizeTag(tag: string): string {
  const key = tag.normalize('NFD').toLowerCase().replace(/[\p{M}\s-]/gu, '')
  return aliases.get(key) ?? tag.trim()
}

export function normalizeTags(tags: string[]) {
  return [...new Set(tags.map(normalizeTag).filter(Boolean))]
}

export function isPresetTag(tag: string): tag is PresetTag {
  return presetTags.some(preset => preset === tag)
}
