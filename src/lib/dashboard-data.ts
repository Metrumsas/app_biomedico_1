import { requireSupabase, supabase } from './supabase'
import {
  DEFAULT_SEDES,
  PROTOCOLOS_PREVENTIVOS_SEED,
  VARIABLES_METROLOGICAS_SEED,
} from './catalogs'

export const sources = {
  sedes: ['sedes', '*'],
  variablesMetrologicas: ['variables_metrologicas', '*'],
  protocolosPreventivos: ['protocolos_preventivos', '*'],
  trazabilidades: ['trazabilidades', '*'],
  trazabilidadesCertificados: ['trazabilidades_certificados', '*'],
  inventario: ['inventario', '*'],
  inventarioAnexos: ['inventario_anexos', '*'],
  reportesMantenimiento: ['reportes_mantenimiento', '*'],
  calibraciones: ['calibraciones', '*'],
  repuestosCotizar: ['repuestos_cotizar', '*'],
  solicitudes: ['solicitudes', '*'],
  planActividades: ['plan_actividades', '*'],
  documentosBiomedicos: ['documentos_biomedicos', '*'],
  documentosVersiones: ['documentos_biomedicos_versiones', '*'],
  perfiles: ['perfiles', '*'],
  perfilesAnexos: ['perfiles_anexos', '*'],
} as const

export type Source = keyof typeof sources
export type DataRow = Record<string, unknown>
export type SourceState = { rows: DataRow[]; error: string | null }
export type DashboardData = Record<Source, SourceState>

const LOCAL_STORAGE_PREFIX = 'biomedico_metrum_store_v1_'

export function emptyData(): DashboardData {
  const empty = (): SourceState => ({ rows: [], error: null })
  return {
    sedes: empty(),
    variablesMetrologicas: empty(),
    protocolosPreventivos: empty(),
    trazabilidades: empty(),
    trazabilidadesCertificados: empty(),
    inventario: empty(),
    inventarioAnexos: empty(),
    reportesMantenimiento: empty(),
    calibraciones: empty(),
    repuestosCotizar: empty(),
    solicitudes: empty(),
    planActividades: empty(),
    documentosBiomedicos: empty(),
    documentosVersiones: empty(),
    perfiles: empty(),
    perfilesAnexos: empty(),
  }
}

function getDefaultLocalRows(source: Source): DataRow[] {
  if (source === 'sedes') {
    return DEFAULT_SEDES.map((nombre, index) => ({
      id: `sede-${index + 1}`,
      nombre,
      ciudad: 'Bucaramanga',
      direccion: `Sede ${nombre}`,
      activa: true,
    }))
  }
  if (source === 'variablesMetrologicas') {
    return VARIABLES_METROLOGICAS_SEED.map((v, index) => ({
      id: `var-${index + 1}`,
      ...v,
    }))
  }
  if (source === 'protocolosPreventivos') {
    return PROTOCOLOS_PREVENTIVOS_SEED.map((p, index) => ({
      id: `prot-${index + 1}`,
      ...p,
    }))
  }
  if (source === 'documentosBiomedicos') {
    return []
  }
  if (source === 'perfiles') {
    return [
      {
        id: 'local-ti-user',
        identificacion: '1098724281',
        nombre_completo: 'Jonathan Martinez Bedoya',
        correo: 'jonathan@metrumsas.com',
        telefono: '3182353603',
        registro_invima: 'RH-11209-505',
        cargo: 'TI / Dirección Ingeniería Biomédica',
        rol: 'ti',
        bloqueado: false,
        intentos_fallidos: 0,
        perfil_completo: true,
      },
    ]
  }
  return []
}

export function readLocalSource(source: Source): DataRow[] {
  try {
    const raw = localStorage.getItem(`${LOCAL_STORAGE_PREFIX}${source}`)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) return parsed as DataRow[]
    }
  } catch {
    // ignore storage parse errors
  }
  const defaults = getDefaultLocalRows(source)
  try {
    localStorage.setItem(`${LOCAL_STORAGE_PREFIX}${source}`, JSON.stringify(defaults))
  } catch {
    // ignore quota errors
  }
  return defaults
}

export function writeLocalSource(source: Source, rows: DataRow[]) {
  try {
    localStorage.setItem(`${LOCAL_STORAGE_PREFIX}${source}`, JSON.stringify(rows))
  } catch {
    // ignore quota errors
  }
}

export async function loadSource(source: Source, signal?: AbortSignal): Promise<SourceState> {
  if (!supabase) {
    return { rows: readLocalSource(source), error: null }
  }

  const [table, columns]: readonly [string, string] = sources[source]
  const rows: DataRow[] = []
  try {
    const db = requireSupabase()
    for (let start = 0; ; start += 500) {
      let query = db.from(table).select(columns).range(start, start + 499)
      if (signal) query = query.abortSignal(signal)
      const { data, error } = await query
      if (error) throw new Error(error.message)
      if (!Array.isArray(data)) throw new Error('El servidor no devolvió una lista de registros.')
      for (const row of data) {
        if (!row || typeof row !== 'object' || Array.isArray(row)) continue
        rows.push(row as DataRow)
      }
      if (data.length < 500) break
    }
    return { rows, error: null }
  } catch (error) {
    return {
      rows: [],
      error: `${table}: ${error instanceof Error ? error.message : 'Error al consultar Supabase.'}`,
    }
  }
}

export async function saveRecord(
  source: Source,
  payload: DataRow,
  id?: string,
): Promise<DataRow> {
  if (!supabase) {
    const rows = readLocalSource(source)
    const now = new Date().toISOString()
    if (id) {
      const idx = rows.findIndex(r => String(r.id) === id)
      const updated = { ...(idx >= 0 ? rows[idx] : {}), ...payload, id, actualizado_en: now }
      if (idx >= 0) rows[idx] = updated
      else rows.unshift(updated)
      writeLocalSource(source, rows)
      return updated
    } else {
      const created: DataRow = {
        id: crypto.randomUUID ? crypto.randomUUID() : `id-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`,
        creado_en: now,
        actualizado_en: now,
        ...payload,
      }
      rows.unshift(created)
      writeLocalSource(source, rows)
      return created
    }
  }

  const [table] = sources[source]
  const db = requireSupabase()
  if (id) {
    const { data, error } = await db.from(table).update(payload).eq('id', id).select().single()
    if (error) throw new Error(error.message)
    return data as DataRow
  } else {
    const { data, error } = await db.from(table).insert(payload).select().single()
    if (error) throw new Error(error.message)
    return data as DataRow
  }
}

export async function deleteRecord(source: Source, id: string): Promise<void> {
  if (!supabase) {
    const rows = readLocalSource(source).filter(r => String(r.id) !== id)
    writeLocalSource(source, rows)
    return
  }
  const [table] = sources[source]
  const { error } = await requireSupabase().from(table).delete().eq('id', id)
  if (error) throw new Error(error.message)
}

export async function uploadBiomedicoFile(
  folder: string,
  file: File,
): Promise<string> {
  if (!supabase) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result || ''))
      reader.onerror = () => reject(new Error('No se pudo leer el archivo local.'))
      reader.readAsDataURL(file)
    })
  }
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
  const path = `${folder}/${Date.now()}_${safeName}`
  const { error } = await requireSupabase()
    .storage.from('biomedico-archivos')
    .upload(path, file, { upsert: true })
  if (error) throw new Error(error.message)
  const { data } = requireSupabase().storage.from('biomedico-archivos').getPublicUrl(path)
  return data.publicUrl
}

export function text(row: DataRow | undefined | null, key: string): string {
  if (!row) return ''
  const value = row[key]
  return typeof value === 'string' || typeof value === 'number' ? String(value) : ''
}

export function number(row: DataRow | undefined | null, key: string): number | null {
  if (!row) return null
  const value = row[key]
  if (value === null || value === undefined || value === '') return null
  const parsed = typeof value === 'number' ? value : typeof value === 'string' ? Number(value) : NaN
  return Number.isFinite(parsed) ? parsed : null
}

export function dateLabel(value: string): string {
  if (!value) return 'Sin fecha'
  if (value.toLowerCase() === 'no aplica') return 'No aplica'
  const date = new Date(value.length === 10 ? `${value}T12:00:00` : value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString('es-CO')
}

export function normalizeGroupText(value: string): string {
  return value.trim().replace(/\s+/g, ' ').toUpperCase()
}

export function extractSedesList(data: DashboardData): string[] {
  const fromTable = data.sedes.rows.map(s => text(s, 'nombre').trim()).filter(Boolean)
  const fromEquipos = data.inventario.rows.map(e => text(e, 'sede').trim()).filter(Boolean)
  const fromReportes = data.reportesMantenimiento.rows.map(r => text(r, 'sede').trim()).filter(Boolean)
  const fromCal = data.calibraciones.rows.map(c => text(c, 'sede').trim()).filter(Boolean)
  const fromSol = data.solicitudes.rows.map(s => text(s, 'sede').trim()).filter(Boolean)
  const fromRep = data.repuestosCotizar.rows.map(r => text(r, 'sede').trim()).filter(Boolean)
  const seen = new Map<string, string>()
  for (const item of [...fromTable, ...fromEquipos, ...fromReportes, ...fromCal, ...fromSol, ...fromRep]) {
    const clean = item.replace(/\s+/g, ' ').trim()
    const key = clean.toLowerCase()
    if (clean && !seen.has(key)) {
      seen.set(key, clean)
    }
  }
  return Array.from(seen.values()).sort((a, b) => a.localeCompare(b, 'es'))
}

export function extractServiciosList(data: DashboardData, sedeFiltro?: string): string[] {
  const filterKey = sedeFiltro && sedeFiltro !== 'Todas' ? sedeFiltro.trim().toLowerCase() : ''
  const matchSede = (row: DataRow) =>
    !filterKey || text(row, 'sede').trim().toLowerCase() === filterKey

  const fromEquipos = data.inventario.rows.filter(matchSede).map(e => text(e, 'servicio').trim()).filter(Boolean)
  const fromReportes = data.reportesMantenimiento.rows.filter(matchSede).map(r => text(r, 'servicio').trim()).filter(Boolean)
  const fromCal = data.calibraciones.rows.filter(matchSede).map(c => text(c, 'servicio').trim()).filter(Boolean)
  const fromSol = data.solicitudes.rows.filter(matchSede).map(s => text(s, 'servicio').trim()).filter(Boolean)
  const fromRep = data.repuestosCotizar.rows.filter(matchSede).map(r => text(r, 'servicio').trim()).filter(Boolean)

  const seen = new Map<string, string>()
  for (const item of [...fromEquipos, ...fromReportes, ...fromCal, ...fromSol, ...fromRep]) {
    const clean = item.replace(/\s+/g, ' ').trim().toUpperCase()
    if (clean && !seen.has(clean)) {
      seen.set(clean, clean)
    }
  }
  return Array.from(seen.values()).sort((a, b) => a.localeCompare(b, 'es', { numeric: true }))
}

export function extractLocalizacionesList(data: DashboardData, sedeFiltro?: string, servicioFiltro?: string): string[] {
  const sedeKey = sedeFiltro && sedeFiltro !== 'Todas' ? sedeFiltro.trim().toLowerCase() : ''
  const servKey = servicioFiltro ? servicioFiltro.trim().toLowerCase() : ''

  const matchRow = (row: DataRow) => {
    if (sedeKey && text(row, 'sede').trim().toLowerCase() !== sedeKey) return false
    if (servKey && text(row, 'servicio').trim().toLowerCase() !== servKey) return false
    return true
  }

  const fromEquipos = data.inventario.rows.filter(matchRow).map(e => text(e, 'localizacion').trim()).filter(Boolean)
  const fromReportes = data.reportesMantenimiento.rows.filter(matchRow).map(r => text(r, 'localizacion').trim()).filter(Boolean)
  const fromRep = data.repuestosCotizar.rows.filter(matchRow).map(r => text(r, 'localizacion').trim()).filter(Boolean)

  const seen = new Map<string, string>()
  for (const item of [...fromEquipos, ...fromReportes, ...fromRep]) {
    const clean = item.replace(/\s+/g, ' ').trim().toUpperCase()
    if (clean && !seen.has(clean)) {
      seen.set(clean, clean)
    }
  }
  return Array.from(seen.values()).sort((a, b) => a.localeCompare(b, 'es', { numeric: true }))
}

export function qrImageUrl(code: string, size = 160): string {
  const target = `${window.location.origin}/equipo-qr?codigo=${encodeURIComponent(code)}`
  return `https://quickchart.io/qr?text=${encodeURIComponent(target)}&size=${size}&margin=1`
}
