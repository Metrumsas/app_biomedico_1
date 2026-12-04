export type ValidityTone = 'current' | 'six-months' | 'three-months' | 'expired' | 'unknown'
export type DocumentValidity = { tone: ValidityTone; label: string; due: string; countdown: string }

export const documentTypes = {
  politica: 'Política',
  manual: 'Manual',
  procedimiento: 'Procedimiento',
  protocolo: 'Protocolo',
  programa: 'Programa',
  instructivo: 'Instructivo',
  guia: 'Guía',
  formato: 'Formato',
  anexo: 'Anexo',
  externo: 'Documento externo',
  acta: 'Acta',
} as const

export type DocumentType = keyof typeof documentTypes

export const documentAcceptAttribute =
  '.pdf,.doc,.docx,.xls,.xlsx,.txt,.csv,.png,.jpg,.jpeg,.webp,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/plain,text/csv,image/png,image/jpeg,image/webp'

export const documentMaxBytes = 10 * 1024 * 1024

export function typeLabel(key: string): string {
  const normalized = key.trim().toLowerCase()
  if (Object.hasOwn(documentTypes, normalized)) {
    return documentTypes[normalized as DocumentType]
  }
  return key || 'Documento'
}

function calendarDate(value: string) {
  const clean = value.slice(0, 10)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(clean)) return null
  const date = new Date(`${clean}T00:00:00Z`)
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === clean ? date : null
}

function shiftMonths(date: Date, months: number) {
  const result = new Date(date)
  result.setUTCDate(1)
  result.setUTCMonth(result.getUTCMonth() + months)
  const lastDay = new Date(result)
  lastDay.setUTCMonth(lastDay.getUTCMonth() + 1, 0)
  result.setUTCDate(Math.min(date.getUTCDate(), lastDay.getUTCDate()))
  return result
}

export function documentValidity(documentDate: string, today: string): DocumentValidity {
  const base = calendarDate(documentDate)
  const day = calendarDate(today)
  if (!day) {
    return {
      tone: 'unknown',
      label: 'Sin fecha actual',
      due: '',
      countdown: 'No se puede calcular la vigencia.',
    }
  }
  if (!base) {
    return {
      tone: 'unknown',
      label: documentDate ? 'Fecha no válida' : 'Sin fecha documental',
      due: '',
      countdown: 'No se puede calcular la vigencia.',
    }
  }
  const due = shiftMonths(base, 24)
  const dueLabel = due.toISOString().split('T')[0]
  if (base > day) {
    return {
      tone: 'unknown',
      label: 'Fecha futura',
      due: dueLabel,
      countdown: 'La fecha documental aún no ha llegado.',
    }
  }
  const days = Math.round((due.getTime() - day.getTime()) / 86400000)
  const countdown =
    days === 0
      ? 'Vence hoy'
      : days > 0
        ? `Faltan ${days} ${days === 1 ? 'día' : 'días'}`
        : `Vencido hace ${-days} ${days === -1 ? 'día' : 'días'}`

  if (days <= 0) return { tone: 'expired', label: 'Vencido', due: dueLabel, countdown }
  if (day >= shiftMonths(due, -3)) {
    return { tone: 'three-months', label: 'Vence en 3 meses o menos', due: dueLabel, countdown }
  }
  if (day >= shiftMonths(due, -6)) {
    return { tone: 'six-months', label: 'Vence en 6 meses o menos', due: dueLabel, countdown }
  }
  return { tone: 'current', label: 'Vigente · Más de 6 meses', due: dueLabel, countdown }
}
