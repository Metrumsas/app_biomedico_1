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
  const nom = Number(nominal) || 0
  const valores = [Number(toma1) || 0, Number(toma2) || 0, Number(toma3) || 0]
  const suma = Number((valores[0] + valores[1] + valores[2]).toFixed(4))
  const promedio = Number((suma / 3).toFixed(2))

  // Error = Promedio de las variaciones absolutas de cada toma respecto al valor nominal
  // (|T1 - N| + |T2 - N| + |T3 - N|) / 3, evitando que desviaciones positivas y negativas se anulen entre sí.
  const sumaVariacionesAbs =
    Math.abs(valores[0] - nom) +
    Math.abs(valores[1] - nom) +
    Math.abs(valores[2] - nom)
  const errorExacto = sumaVariacionesAbs / 3
  const error = Number(errorExacto.toFixed(2))

  // Desviación estándar muestral (n - 1 = 2) de las 3 lecturas
  const mediaExacta = suma / 3
  const varianzaMuestral =
    valores.reduce((acc, val) => acc + Math.pow(val - mediaExacta, 2), 0) / 2
  const desviacion = Number(Math.sqrt(varianzaMuestral).toFixed(2))

  // Incertidumbre combinada estimada: raíz((s/sqrt(3))^2 + (resolución/(2*sqrt(3)))^2) * k(2)
  const uTipoA = desviacion / Math.sqrt(3)
  const uResolucion = (Number(divisionEscala) || 0.1) / (2 * Math.sqrt(3))
  const incertidumbre = Number((2 * Math.sqrt(uTipoA * uTipoA + uResolucion * uResolucion)).toFixed(2))

  // Comparación contra el Error Máximo Permitido (MEP)
  const aprobado = error <= Number(mep) + 1e-9

  return {
    nominal: nom,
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
