import { brioCodec, durationSeconds, type Routine } from '@/entities/workout'
import { formatTime } from '@/shared/lib/format'
import { slug } from '@/shared/lib/download'

export const BRIO_MIME = 'text/plain;charset=utf-8'

export function buildSharePayload(routine: Routine, limits: { mailto?: number; whatsapp?: number } = {}) {
  const text = brioCodec.serialize(routine)
  const subject = [routine.name, formatTime(durationSeconds(routine)), routine.tags.join(', ')]
    .filter(Boolean).join(' · ').replace(/[\r\n]+/g, ' ')
  // The summary is a comment, so recipients can paste the entire message.
  const summary = '# ' + subject
  const message = text.split(/\r?\n/, 1)[0] === summary ? text : summary + '\n\n' + text
  const crlfBody = message.replace(/\r\n?|\n/g, '\r\n')
  const mailtoUrl = 'mailto:?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(crlfBody)
  const whatsappUrl = 'https://wa.me/?text=' + encodeURIComponent(message)
  return {
    message, subject, text, mailtoUrl, whatsappUrl,
    mailtoTooLong: mailtoUrl.length > (limits.mailto ?? 1800),
    whatsappTooLong: whatsappUrl.length > (limits.whatsapp ?? 4000),
    filename: slug(routine.name) + '.brio',
  }
}
