import { BRAND_NAME } from '../config/brand'
export function Brand() {
  return (
    <div className="flex items-center gap-2.5 select-none" aria-label={BRAND_NAME}>
      <img src="/favicon.svg" width="42" height="42" alt="" />
      <span className="display text-[36px] tracking-[-.045em] text-accent">{BRAND_NAME}</span>
    </div>
  )
}
