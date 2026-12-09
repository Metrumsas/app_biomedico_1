export type PuntoCalibracionMedido = {
  variable?: string
  unidad?: string
  rango_medicion?: string
  rango_calibracion?: string
  division_escala?: number
  nominal: number
  toma1: number
  toma2: number
  toma3: number
  suma: number
  promedio: number
  error: number
  desviacion: number
  incertidumbre: number
  mep: number
  aprobado: boolean
}

export function calcularPuntoMetrologico(
  nominal: number,
  toma1: number,
  toma2: number,
  toma3: number,
  mep: number,
  divisionEscala = 0.1,
): PuntoCalibracionMedido {
  const valores = [Number(toma1) || 0, Number(toma2) || 0, Number(toma3) || 0]
  const suma = Number((valores[0] + valores[1] + valores[2]).toFixed(4))
  const promedio = Number((suma / 3).toFixed(2))
  const error = Number(Math.abs(promedio - nominal).toFixed(2))

  // Desviación estándar muestral (o poblacional de las 3 lecturas según estándar AppSheet)
  const mediaExacta = suma / 3
  const varianza =
    valores.reduce((acc, val) => acc + Math.pow(val - mediaExacta, 2), 0) / 3
  const desviacion = Number(Math.sqrt(varianza).toFixed(2))

  // Incertidumbre combinada estimada: raíz((s/sqrt(3))^2 + (resolución/(2*sqrt(3)))^2) * k(2)
  const uTipoA = desviacion / Math.sqrt(3)
  const uResolucion = (Number(divisionEscala) || 0.1) / (2 * Math.sqrt(3))
  const incertidumbre = Number((2 * Math.sqrt(uTipoA * uTipoA + uResolucion * uResolucion)).toFixed(2))

  const aprobado = error <= Number(mep)

  return {
    nominal: Number(nominal),
    toma1: valores[0],
    toma2: valores[1],
    toma3: valores[2],
    suma,
    promedio,
    error,
    desviacion,
    incertidumbre,
    mep: Number(mep),
    aprobado,
  }
}

export function estadoGlobalCalibracion(puntos: PuntoCalibracionMedido[]): 'Aprobado' | 'Rechazado' {
  if (!puntos.length) return 'Aprobado'
  return puntos.every(p => p.aprobado) ? 'Aprobado' : 'Rechazado'
}

export function calcularProximoMantenimiento(fechaBase: string, frecuencia: string): string {
  const base = fechaBase ? new Date(`${fechaBase}T12:00:00Z`) : new Date()
  if (Number.isNaN(base.getTime())) return ''
  const f = frecuencia.trim().toLowerCase()
  let meses = 4
  if (f.includes('trimestral')) meses = 3
  else if (f.includes('cuatrimestral')) meses = 4
  else if (f.includes('semestral')) meses = 6
  else if (f.includes('anual')) meses = 12
  else if (f.includes('no aplica')) return ''

  const next = new Date(base)
  next.setUTCMonth(next.getUTCMonth() + meses)
  return next.toISOString().slice(0, 10)
}
