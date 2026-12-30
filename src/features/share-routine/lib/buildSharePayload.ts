import { brioCodec, type Routine } from '@/entities/workout'
import { BRAND_NAME } from '@/shared/config'
import { slug } from '@/shared/lib/download'

export function buildSharePayload(routine: Routine, locale = 'es') {
  const text = brioCodec.serialize(routine)
  const encoded = encodeURIComponent(text)
  const name = routine.name.replace(/[\r\n]+/g, ' ')
  const brand = BRAND_NAME.toUpperCase()
  const subject = locale === 'en'
    ? `Import workout: ${name} in ${brand}`
    : `Importa el entrenamiento: ${name} en ${brand}`
  const body = encodeURIComponent(text.replace(/\r\n?|\n/g, '\r\n'))
  const filename = slug(name, 'rutina') + '.brio'
  return {
    text, subject, filename,
    file: new File([text], filename, { type: 'text/plain' }),
    whatsappUrl: 'https://wa.me/?text=' + encoded,
    telegramUrl: 'https://t.me/share/url?url=&text=' + encoded,
    mailtoUrl: 'mailto:?subject=' + encodeURIComponent(subject) + '&body=' + body,
  }
}
