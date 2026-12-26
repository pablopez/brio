interface PhaseIconProps {
  type: 'work' | 'rest'
  size?: number
  className?: string
}

export function PhaseIcon({ type, size = 28, className }: PhaseIconProps) {
  return (
    <svg aria-hidden="true" width={size} height={size} className={className} viewBox="0 0 48 48"
      stroke="currentColor" fill="none" strokeLinecap="round" strokeLinejoin="round">
      {type === 'work' ? (
        <g transform="translate(-1 -3) scale(.22)">
          <circle cx="161" cy="56" r="20" fill="currentColor" stroke="none" />
          <path d="m136 87-30 44" strokeWidth="31" />
          <path d="m68 107 29-24 40 4 27 31 29-26" strokeWidth="20" />
          <path d="m36 149 44 19 26-37 45 9-16 45" strokeWidth="24" />
        </g>
      ) : (
        <>
          <circle cx="9.5" cy="27.5" r="5.1" fill="currentColor" stroke="none" />
          <path d="M18 31h9" strokeWidth="7.5" />
          <path d="M26 31l9-8 9 9M24 32h17" strokeWidth="4.8" />
          <path d="M4 39h40" strokeWidth="3.5" />
          <path d="M7 11h7l-7 7h7M21 5h10L21 15h10" strokeWidth="3.2" />
        </>
      )}
    </svg>
  )
}
