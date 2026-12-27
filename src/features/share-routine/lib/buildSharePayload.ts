import { brioCodec, durationSeconds, type Routine } from '@/entities/workout'
import { formatTime } from '@/shared/lib/format'
import { slug } from '@/shared/lib/download'

function shareFile(text: string, name: string) {
  const file = new File([text], name, { type: 'text/plain' })
  try {
    if (navigator.canShare?.({ files: [file] }) === false) {
      return new File([file], name + '.txt', { type: 'text/plain' })
    }
  } catch { /* The original file can still be downloaded. */ }
  return file
}

export function buildSharePayload(routine: Routine, limits: { mailto?: number } = {}) {
  const text = brioCodec.serialize(routine)
  const title = [routine.name, formatTime(durationSeconds(routine))].join(' · ')
  const subject = [title, routine.tags.join(', ')]
    .filter(Boolean).join(' · ').replace(/[\r\n]+/g, ' ')
  // The summary is a comment, so recipients can paste the entire message.
  const summary = '# ' + subject
  const message = text.split(/\r?\n/, 1)[0] === summary ? text : summary + '\n\n' + text
  const crlfBody = message.replace(/\r\n?|\n/g, '\r\n')
  const mailtoUrl = 'mailto:?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(crlfBody)
  const filename = slug(routine.name, 'rutina') + '.brio'
  return {
    title, message, subject, text, mailtoUrl, filename, file: shareFile(text, filename),
    mailtoTooLong: mailtoUrl.length > (limits.mailto ?? 1800),
  }
}
