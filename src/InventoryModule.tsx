import { useState } from 'react'
import {
  Download,
  Edit3,
  ExternalLink,
  Eye,
  FilePlus2,
  FileText,
  Filter,
  Package,
  Plus,
  QrCode,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  Wrench,
  X,
} from 'lucide-react'
import {
  calcularMesesCronograma,
  ESTADOS_EQUIPO,
  ESTADOS_FUNCIONAMIENTO,
  extraerPrimerMes,
  FRECUENCIAS_MANTENIMIENTO,
  MESES_ANIO,
  NIVELES_RIESGO,
  NOMBRES_EQUIPOS_CATALOGO,
  PARAMETROS_MEDICION,
  TIPOS_ADQUISICION,
} from './lib/catalogs'
import {
  dateLabel,
  deleteRecord,
  extractLocalizacionesList,
  extractSedesList,
  extractServiciosList,
  normalizeGroupText,
  qrImageUrl,
  saveRecord,
  text,
  uploadBiomedicoFile,
} from './lib/dashboard-data'
import type { DashboardData, DataRow } from './lib/dashboard-data'
import {
  generarCertificadoCalibracionPdf,
  generarHojaVidaPdf,
  generarReporteMantenimientoPdf,
} from './lib/biomedico-pdf'
import { errorMessage, portalRequest } from './lib/portal-api'
import type { Profile } from './lib/portal-api'
import { ImageLightboxModal } from './lib/ImageLightbox'
import type { LightboxImage } from './lib/ImageLightbox'

const TIPOS_ANEXO_SUGERIDOS = [
  'Manual de Usuario',
  'Ficha Técnica del Equipo',
  'Registro Sanitario INVIMA',
  'Factura de Compra / Comodato',
  'Guía Rápida de Uso',
  'Certificado de Calibración',
  'Protocolo de Mantenimiento',
  'Certificado de Conformidad / Garantía',
]

type DraftEquipoAnexo = {
  tempId: string
  existingId?: string
  tipo_anexo: string
  soporte_url: string
  file?: File | null
  fileName?: string
  creado_en?: string
}

function extractTiposAnexoEquipo(data: DashboardData): string[] {
  const map = new Map<string, string>()
  for (const s of TIPOS_ANEXO_SUGERIDOS) {
    map.set(s.toUpperCase(), s)
  }
  for (const row of data.inventarioAnexos.rows) {
    const val = text(row, 'tipo_anexo').trim()
    if (val && !map.has(val.toUpperCase())) {
      map.set(val.toUpperCase(), val)
    }
  }
  return Array.from(map.values())
}

function generarCodigoInternoUnico(existentes: DataRow[]): string {
  const used = new Set(existentes.map(r => text(r, 'codigo_interno').toUpperCase()))
  const year = new Date().getFullYear()
  for (let attempt = 0; attempt < 50; attempt++) {
    const seq = String(existentes.length + 1 + attempt).padStart(4, '0')
    const hash = Math.random().toString(36).slice(2, 6).toUpperCase()
    const candidate = `GF-${year}-${seq}-${hash}`
    if (!used.has(candidate)) return candidate
  }
  return `GF-${year}-${Date.now().toString(36).toUpperCase()}`
}

export default function InventoryModule({
  data,
  user,
  query,
  onlyInactive = false,
  onRefresh,
  onQuickMaintenance,
  onQuickCalibration,
}: {
  data: DashboardData
  user: Profile
  query: string
  onlyInactive?: boolean
  onRefresh: () => void
  onQuickMaintenance: (equipo: DataRow) => void
  onQuickCalibration: (equipo: DataRow) => void
}) {
  const [selectedSede, setSelectedSede] = useState<string>('Todas')
  const [selectedServicio, setSelectedServicio] = useState<string>('Todos')
  const [selectedRiesgo, setSelectedRiesgo] = useState<string>('Todos')
  const [selectedStatus, setSelectedStatus] = useState<string>('Todos')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<DataRow | null>(null)
  const [generatedCode, setGeneratedCode] = useState<string>('')
  const [nombreEquipoForm, setNombreEquipoForm] = useState<string>('')
  const [marcaForm, setMarcaForm] = useState<string>('')
  const [modeloForm, setModeloForm] = useState<string>('')
  const [serieForm, setSerieForm] = useState<string>('')
  const [accesoriosForm, setAccesoriosForm] = useState<string>('')
  const [generalidadesForm, setGeneralidadesForm] = useState<string>('')
  const [generatingAi, setGeneratingAi] = useState<boolean>(false)
  const [fotoEquipoFile, setFotoEquipoFile] = useState<File | null>(null)
  const [fotoPreviewUrl, setFotoPreviewUrl] = useState<string>('')
  const [frecuenciaMantForm, setFrecuenciaMantForm] = useState<string>('')
  const [primerMesMantForm, setPrimerMesMantForm] = useState<string>('')
  const [frecuenciaCalForm, setFrecuenciaCalForm] = useState<string>('')
  const [mesCalibracionForm, setMesCalibracionForm] = useState<string>('')
  const [parametroMedirForm, setParametroMedirForm] = useState<string>('')
  const [draftAnexos, setDraftAnexos] = useState<DraftEquipoAnexo[]>([])
  const [deletedAnexoIds, setDeletedAnexoIds] = useState<string[]>([])
  const [anexoTipoInput, setAnexoTipoInput] = useState<string>('')
  const [anexoFileInput, setAnexoFileInput] = useState<File | null>(null)
  const [anexoUrlInput, setAnexoUrlInput] = useState<string>('')
  const [editingAnexoTempId, setEditingAnexoTempId] = useState<string | null>(null)
  const [anexoInputError, setAnexoInputError] = useState<string>('')
  const [detailEquipo, setDetailEquipo] = useState<DataRow | null>(null)
  const [lightbox, setLightbox] = useState<LightboxImage | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const sedesList = extractSedesList(data)
  const serviciosList = extractServiciosList(data)
  const localizacionesList = extractLocalizacionesList(data)
  const tiposAnexoList = extractTiposAnexoEquipo(data)

  const allEquipos = data.inventario.rows.filter(r =>
    onlyInactive ? text(r, 'estado') === 'Inactivo' : text(r, 'estado') !== 'Inactivo',
  )

  const sedeCounts = sedesList.reduce<Record<string, number>>((acc, s) => {
    acc[s] = allEquipos.filter(e => text(e, 'sede') === s).length
    return acc
  }, {})

  // Equipos pertenecientes a la sede seleccionada para construir el filtro interactivo de Servicios
  const equiposInSelectedSede = allEquipos.filter(
    eq => selectedSede === 'Todas' || text(eq, 'sede') === selectedSede,
  )

  const serviciosInInventario = Array.from(
    new Set(
      equiposInSelectedSede
        .map(eq => normalizeGroupText(text(eq, 'servicio')))
        .filter(Boolean),
    ),
  ).sort((a, b) => a.localeCompare(b, 'es', { numeric: true }))

  const servicioCounts = serviciosInInventario.reduce<Record<string, number>>((acc, srv) => {
    acc[srv] = equiposInSelectedSede.filter(
      e => normalizeGroupText(text(e, 'servicio')) === srv,
    ).length
    return acc
  }, {})

  const effectiveSelectedServicio =
    selectedServicio !== 'Todos' && !serviciosInInventario.includes(selectedServicio)
      ? 'Todos'
      : selectedServicio

  const normalizedQuery = query.trim().toLowerCase()
  const filtered = allEquipos.filter(eq => {
    if (selectedSede !== 'Todas' && text(eq, 'sede') !== selectedSede) return false
    if (
      effectiveSelectedServicio !== 'Todos' &&
      normalizeGroupText(text(eq, 'servicio')) !== effectiveSelectedServicio
    ) {
      return false
    }
    if (selectedRiesgo !== 'Todos' && text(eq, 'nivel_riesgo') !== selectedRiesgo) return false
    if (selectedStatus !== 'Todos' && text(eq, 'status_inventario') !== selectedStatus) return false
    if (!normalizedQuery) return true
    return [
      text(eq, 'codigo_interno'),
      text(eq, 'codigo_inventario'),
      text(eq, 'nombre'),
      text(eq, 'marca'),
      text(eq, 'modelo'),
      text(eq, 'serie'),
      text(eq, 'sede'),
      text(eq, 'servicio'),
      text(eq, 'localizacion'),
      text(eq, 'registro_invima'),
    ].some(v => v.toLowerCase().includes(normalizedQuery))
  })

  // Agrupación por Servicio / Área (orden alfabético/numérico natural) y orden interno por Localización y Nombre
  const groupedByService = (() => {
    const map = new Map<string, DataRow[]>()
    for (const eq of filtered) {
      const srv = normalizeGroupText(text(eq, 'servicio')) || 'SIN SERVICIO ASIGNADO'
      const list = map.get(srv) ?? []
      list.push(eq)
      map.set(srv, list)
    }

    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b, 'es', { numeric: true }))
      .map(([servicioName, rows]) => {
        const sortedRows = [...rows].sort((a, b) => {
          const locA = normalizeGroupText(text(a, 'localizacion')) || 'ZZZZ'
          const locB = normalizeGroupText(text(b, 'localizacion')) || 'ZZZZ'
          const cmpLoc = locA.localeCompare(locB, 'es', { numeric: true })
          if (cmpLoc !== 0) return cmpLoc
          return text(a, 'nombre').localeCompare(text(b, 'nombre'), 'es', { numeric: true })
        })

        // También contamos todos los equipos de este servicio en la base total (para saber cuántos son activos/inactivos)
        const allInService = data.inventario.rows.filter(r => {
          if (selectedSede !== 'Todas' && text(r, 'sede') !== selectedSede) return false
          return (normalizeGroupText(text(r, 'servicio')) || 'SIN SERVICIO ASIGNADO') === servicioName
        })

        const activosCount = allInService.filter(r => text(r, 'estado') !== 'Inactivo').length
        const inactivosCount = allInService.filter(r => text(r, 'estado') === 'Inactivo').length
        const funcionalesCount = sortedRows.filter(
          r => !text(r, 'estado_funcionamiento') || text(r, 'estado_funcionamiento') === 'Normal funcionamiento',
        ).length
        const enRevisionCount = sortedRows.length - funcionalesCount
        const sedesDelGrupo = Array.from(new Set(sortedRows.map(r => text(r, 'sede')).filter(Boolean))).join(', ')

        return {
          servicioName,
          sedesDelGrupo,
          rows: sortedRows,
          totalVisible: sortedRows.length,
          activosCount,
          inactivosCount,
          funcionalesCount,
          enRevisionCount,
        }
      })
  })()

  function openNew() {
    setEditing(null)
    setGeneratedCode(generarCodigoInternoUnico(data.inventario.rows))
    setNombreEquipoForm('')
    setMarcaForm('')
    setModeloForm('')
    setSerieForm('')
    setAccesoriosForm('')
    setGeneralidadesForm('')
    setGeneratingAi(false)
    setFotoEquipoFile(null)
    setFotoPreviewUrl('')
    setFrecuenciaMantForm('')
    setPrimerMesMantForm('')
    setFrecuenciaCalForm('')
    setMesCalibracionForm('')
    setParametroMedirForm('')
    setDraftAnexos([])
    setDeletedAnexoIds([])
    setAnexoTipoInput('')
    setAnexoFileInput(null)
    setAnexoUrlInput('')
    setEditingAnexoTempId(null)
    setAnexoInputError('')
    setError('')
    setModalOpen(true)
  }

  function openEdit(eq: DataRow) {
    const eqId = text(eq, 'id')
    const eqCode = text(eq, 'codigo_interno')
    const currentAnexos: DraftEquipoAnexo[] = data.inventarioAnexos.rows
      .filter(a => text(a, 'inventario_id') === eqId || text(a, 'codigo_interno') === eqCode)
      .map(a => ({
        tempId: text(a, 'id') || `existing-${Math.random().toString(36).slice(2, 8)}`,
        existingId: text(a, 'id'),
        tipo_anexo: text(a, 'tipo_anexo'),
        soporte_url: text(a, 'soporte_url'),
        creado_en: text(a, 'creado_en'),
      }))

    setEditing(eq)
    setGeneratedCode(eqCode || generarCodigoInternoUnico(data.inventario.rows))
    setNombreEquipoForm(text(eq, 'nombre'))
    setMarcaForm(text(eq, 'marca'))
    setModeloForm(text(eq, 'modelo'))
    setSerieForm(text(eq, 'serie'))
    setAccesoriosForm(text(eq, 'accesorios'))
    setGeneralidadesForm(text(eq, 'generalidades'))
    setGeneratingAi(false)
    setFotoEquipoFile(null)
    setFotoPreviewUrl(text(eq, 'imagen_url'))
    setFrecuenciaMantForm(text(eq, 'frecuencia_mantenimiento'))
    setPrimerMesMantForm(extraerPrimerMes(text(eq, 'meses_mantenimiento')))
    const freqCal = text(eq, 'frecuencia_calibracion')
    setFrecuenciaCalForm(freqCal)
    setMesCalibracionForm(freqCal === 'Anual' ? extraerPrimerMes(text(eq, 'meses_calibracion')) : '')
    setParametroMedirForm(freqCal === 'Anual' && text(eq, 'parametro_medir') !== 'No aplica' ? text(eq, 'parametro_medir') : '')
    setDraftAnexos(currentAnexos)
    setDeletedAnexoIds([])
    setAnexoTipoInput('')
    setAnexoFileInput(null)
    setAnexoUrlInput('')
    setEditingAnexoTempId(null)
    setAnexoInputError('')
    setError('')
    setModalOpen(true)
  }

  async function handleGenerateGeneralidadesAi() {
    setError('')
    if (!nombreEquipoForm.trim()) {
      setError('Ingresa primero el Nombre del Equipo Biomédico (y preferiblemente Marca y Modelo) para generar las Generalidades con IA.')
      return
    }
    setGeneratingAi(true)
    try {
      const upperName = nombreEquipoForm.trim().toUpperCase()
      const matchedProto = data.protocolosPreventivos.rows.find(p => {
        const tipo = text(p, 'equipo_tipo').trim().toUpperCase()
        return tipo && (upperName.includes(tipo) || tipo.includes(upperName))
      })
      const rutinaProtocolo = matchedProto ? text(matchedProto, 'rutina') : ''

      const res = await portalRequest<{ ok: boolean; generalidades: string }>({
        action: 'generate-generalidades',
        equipo: nombreEquipoForm.trim(),
        marca: marcaForm.trim(),
        modelo: modeloForm.trim(),
        serie: serieForm.trim(),
        frecMant: frecuenciaMantForm.trim(),
        frecCal: frecuenciaCalForm.trim(),
        rutinaProtocolo,
      })

      if (res.generalidades) {
        setGeneralidadesForm(res.generalidades)
      }
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setGeneratingAi(false)
    }
  }

  function handleSaveDraftAnexo() {
    setAnexoInputError('')
    const tipoClean = anexoTipoInput.trim()
    if (!tipoClean) {
      setAnexoInputError('Escribe o selecciona el nombre / tipo del soporte documental (ej. Manual de Usuario, INVIMA).')
      return
    }

    if (editingAnexoTempId) {
      const target = draftAnexos.find(a => a.tempId === editingAnexoTempId)
      if (!target) return
      if (!anexoFileInput && !anexoUrlInput.trim() && !target.soporte_url && !target.file) {
        setAnexoInputError('Selecciona un archivo PDF o ingresa el enlace del soporte.')
        return
      }
      setDraftAnexos(prev =>
        prev.map(item =>
          item.tempId === editingAnexoTempId
            ? {
                ...item,
                tipo_anexo: tipoClean,
                file: anexoFileInput ?? item.file ?? null,
                fileName: anexoFileInput ? anexoFileInput.name : item.fileName,
                soporte_url: anexoUrlInput.trim() || item.soporte_url,
              }
            : item,
        ),
      )
      setEditingAnexoTempId(null)
      setAnexoTipoInput('')
      setAnexoFileInput(null)
      setAnexoUrlInput('')
      return
    }

    if (!anexoFileInput && !anexoUrlInput.trim()) {
      setAnexoInputError('Adjunta el archivo PDF del soporte o pega su enlace.')
      return
    }

    const newItem: DraftEquipoAnexo = {
      tempId: `draft-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      tipo_anexo: tipoClean,
      soporte_url: anexoUrlInput.trim(),
      file: anexoFileInput,
      fileName: anexoFileInput ? anexoFileInput.name : undefined,
      creado_en: new Date().toISOString(),
    }
    setDraftAnexos(prev => [...prev, newItem])
    setAnexoTipoInput('')
    setAnexoFileInput(null)
    setAnexoUrlInput('')
  }

  function handleEditDraftAnexo(item: DraftEquipoAnexo) {
    setAnexoInputError('')
    setEditingAnexoTempId(item.tempId)
    setAnexoTipoInput(item.tipo_anexo)
    setAnexoFileInput(null)
    setAnexoUrlInput(item.soporte_url)
  }

  function handleRemoveDraftAnexo(item: DraftEquipoAnexo) {
    if (item.existingId) {
      setDeletedAnexoIds(prev => [...prev, item.existingId!])
    }
    setDraftAnexos(prev => prev.filter(a => a.tempId !== item.tempId))
    if (editingAnexoTempId === item.tempId) {
      setEditingAnexoTempId(null)
      setAnexoTipoInput('')
      setAnexoFileInput(null)
      setAnexoUrlInput('')
    }
  }

  async function handleSaveEquipo(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    setBusy(true)
    setError('')
    try {
      const codigoInterno =
        editing && text(editing, 'codigo_interno')
          ? text(editing, 'codigo_interno')
          : generatedCode || generarCodigoInternoUnico(data.inventario.rows)
      const codigoInventario = String(form.get('codigo_inventario') ?? '').trim() || 'No registra'
      const frecuencia = frecuenciaMantForm.trim()
      if (!frecuencia) {
        throw new Error('Selecciona la Frecuencia de Mantenimiento.')
      }

      const mesesMantenimiento =
        frecuencia === 'No aplica'
          ? 'No aplica'
          : calcularMesesCronograma(frecuencia, primerMesMantForm)

      if (frecuencia !== 'No aplica' && !mesesMantenimiento) {
        throw new Error('Selecciona el Mes de Inicio del Cronograma de Mantenimiento.')
      }

      const freqCalibracion = frecuenciaCalForm.trim()
      if (!freqCalibracion) {
        throw new Error('Selecciona la Frecuencia de Calibración (Anual o No aplica).')
      }

      const aplicaCalibracion = freqCalibracion === 'Anual'
      if (aplicaCalibracion && !mesCalibracionForm.trim()) {
        throw new Error('Selecciona el Mes de Calibración anual.')
      }
      if (aplicaCalibracion && !parametroMedirForm.trim()) {
        throw new Error('Selecciona el Parámetro Metrológico a Medir.')
      }

      const mesesCalibracion = aplicaCalibracion ? mesCalibracionForm.trim() : 'No aplica'
      const parametroMedir = aplicaCalibracion ? parametroMedirForm.trim() : 'No aplica'

      const ultimoMant = editing ? text(editing, 'ultimo_mantenimiento') : ''
      const proximoMant = editing ? text(editing, 'proximo_mantenimiento') : ''

      const today = new Date().toISOString().slice(0, 10)
      const statusInv =
        proximoMant && proximoMant < today ? 'Red' : String(form.get('status_inventario') ?? 'Green')

      let imagenUrl = editing ? text(editing, 'imagen_url') || fotoPreviewUrl : fotoPreviewUrl
      if (fotoEquipoFile) {
        try {
          imagenUrl = await uploadBiomedicoFile(`equipos_fotos/${codigoInterno}`, fotoEquipoFile)
        } catch {
          imagenUrl = fotoPreviewUrl || imagenUrl
        }
      }

      const sedeClean = String(form.get('sede') ?? '').trim().replace(/\s+/g, ' ')
      const servicioClean = normalizeGroupText(String(form.get('servicio') ?? ''))
      const localizacionClean = normalizeGroupText(String(form.get('localizacion') ?? ''))

      const payload: DataRow = {
        codigo_interno: codigoInterno,
        codigo_inventario: codigoInventario,
        nombre: normalizeGroupText(nombreEquipoForm || String(form.get('nombre') ?? '')),
        marca: (marcaForm || String(form.get('marca') ?? '')).trim(),
        modelo: (modeloForm || String(form.get('modelo') ?? '')).trim(),
        serie: (serieForm || String(form.get('serie') ?? '')).trim(),
        nivel_riesgo: String(form.get('nivel_riesgo') ?? '').trim(),
        registro_invima: String(form.get('registro_invima') ?? '').trim() || 'No aplica',
        sede: sedeClean,
        servicio: servicioClean,
        localizacion: localizacionClean,
        accesorios: (accesoriosForm || String(form.get('accesorios') ?? '')).trim(),
        generalidades: (generalidadesForm || String(form.get('generalidades') ?? '')).trim(),
        frecuencia_mantenimiento: frecuencia,
        meses_mantenimiento: mesesMantenimiento,
        frecuencia_calibracion: freqCalibracion,
        meses_calibracion: mesesCalibracion,
        parametro_medir: parametroMedir,
        estado: String(form.get('estado') ?? '').trim(),
        vida_util: form.get('vida_util') ? Number(form.get('vida_util')) : null,
        fecha_instalacion: String(form.get('fecha_instalacion') ?? '').trim() || null,
        tipo_adquisicion: String(form.get('tipo_adquisicion') ?? '').trim(),
        ultimo_mantenimiento: ultimoMant || null,
        proximo_mantenimiento: proximoMant || null,
        status_inventario: statusInv,
        estado_funcionamiento: String(form.get('estado_funcionamiento') ?? '').trim(),
        imagen_url: imagenUrl || null,
        qr_code: codigoInterno,
        creado_por_correo: user.correo,
      }

      const saved = await saveRecord('inventario', payload, editing ? text(editing, 'id') : undefined)
      const savedId = text(saved, 'id') || (editing ? text(editing, 'id') : '')
      const savedNombre = text(saved, 'nombre') || payload.nombre

      // Eliminar anexos marcados para eliminación durante la edición
      for (const delId of deletedAnexoIds) {
        await deleteRecord('inventarioAnexos', delId)
      }

      // Si el usuario dejó un anexo escrito/seleccionado en los campos sin pulsar "Agregar soporte", lo incluimos automáticamente
      const finalAnexos = [...draftAnexos]
      if (anexoTipoInput.trim() && (anexoFileInput || anexoUrlInput.trim())) {
        if (editingAnexoTempId) {
          const idx = finalAnexos.findIndex(a => a.tempId === editingAnexoTempId)
          if (idx >= 0) {
            finalAnexos[idx] = {
              ...finalAnexos[idx],
              tipo_anexo: anexoTipoInput.trim(),
              file: anexoFileInput ?? finalAnexos[idx].file ?? null,
              soporte_url: anexoUrlInput.trim() || finalAnexos[idx].soporte_url,
            }
          }
        } else {
          finalAnexos.push({
            tempId: `auto-${Date.now()}`,
            tipo_anexo: anexoTipoInput.trim(),
            soporte_url: anexoUrlInput.trim(),
            file: anexoFileInput,
          })
        }
      }

      // Guardar o actualizar anexos del equipo
      for (const anexo of finalAnexos) {
        let finalUrl = anexo.soporte_url
        if (anexo.file) {
          finalUrl = await uploadBiomedicoFile(`anexos/${codigoInterno}`, anexo.file)
        }
        if (!finalUrl) continue

        await saveRecord(
          'inventarioAnexos',
          {
            inventario_id: savedId,
            codigo_interno: codigoInterno,
            equipo_nombre: savedNombre,
            tipo_anexo: anexo.tipo_anexo.trim(),
            soporte_url: finalUrl,
            usuario_correo: user.correo,
          },
          anexo.existingId,
        )
      }

      setModalOpen(false)
      if (detailEquipo && editing && text(detailEquipo, 'id') === text(editing, 'id')) {
        setDetailEquipo(saved)
      }
      onRefresh()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  async function handleDelete(eq: DataRow) {
    if (!window.confirm(`¿Eliminar el equipo ${text(eq, 'nombre')} (${text(eq, 'codigo_inventario')})?`)) return
    try {
      await deleteRecord('inventario', text(eq, 'id'))
      if (detailEquipo && text(detailEquipo, 'id') === text(eq, 'id')) {
        setDetailEquipo(null)
      }
      onRefresh()
    } catch (err) {
      alert(errorMessage(err))
    }
  }

  function exportCsv() {
    const headers = [
      'Codigo_Interno',
      'Inventario',
      'Nombre',
      'Marca',
      'Modelo',
      'Serie',
      'Riesgo',
      'INVIMA',
      'Sede',
      'Servicio',
      'Frecuencia_Mant',
      'Meses_Mant',
      'Frecuencia_Cal',
      'Parametro',
      'Estado',
      'Funcionamiento',
      'Ultimo_Mant',
      'Proximo_Mant',
    ]
    const csvRows = [
      headers.join(','),
      ...filtered.map(r =>
        [
          text(r, 'codigo_interno'),
          text(r, 'codigo_inventario'),
          text(r, 'nombre'),
          text(r, 'marca'),
          text(r, 'modelo'),
          text(r, 'serie'),
          text(r, 'nivel_riesgo'),
          text(r, 'registro_invima'),
          text(r, 'sede'),
          text(r, 'servicio'),
          text(r, 'frecuencia_mantenimiento'),
          text(r, 'meses_mantenimiento'),
          text(r, 'frecuencia_calibracion'),
          text(r, 'parametro_medir'),
          text(r, 'estado'),
          text(r, 'estado_funcionamiento'),
          text(r, 'ultimo_mantenimiento'),
          text(r, 'proximo_mantenimiento'),
        ]
          .map(val => `"${String(val).replaceAll('"', '""')}"`)
          .join(','),
      ),
    ]
    const blob = new Blob(['\uFEFF' + csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `Inventario_Biomedico_${selectedSede}_${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Selector de Sedes estilo AppSheet Tree */}
      <section className="panel" style={{ padding: '16px 20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 17 }}>
              {onlyInactive ? 'Equipos Biomédicos Inactivos / Dados de Baja' : 'Inventario General de Equipos Biomédicos por Sede'}
            </h2>
            <p style={{ margin: '3px 0 0', color: '#64748b', fontSize: 12.5 }}>
              Selecciona una sede para filtrar consultorios y servicios, descargar hojas de vida PDF o consultar códigos QR.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button className="button button-secondary" onClick={exportCsv}>
              <Download size={15} /> Exportar Excel (CSV)
            </button>
            <button className="button button-primary" onClick={openNew}>
              <Plus size={15} /> Registrar Equipo Biomédico
            </button>
          </div>
        </div>

        {/* Filtro interactivo por Sede */}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <span style={{ fontSize: 12, fontWeight: 700, color: '#0A2540', minWidth: 58 }}>
            Sede:
          </span>
          <button
            type="button"
            onClick={() => {
              setSelectedSede('Todas')
              setSelectedServicio('Todos')
            }}
            style={{
              padding: '7px 13px',
              borderRadius: 8,
              border: selectedSede === 'Todas' ? '1px solid #1089FE' : '1px solid #e2e8f0',
              background: selectedSede === 'Todas' ? '#EBFEFF' : '#fff',
              color: selectedSede === 'Todas' ? '#007DFC' : '#334155',
              fontWeight: 600,
              fontSize: 12.5,
              cursor: 'pointer',
            }}
          >
            Todas ({allEquipos.length})
          </button>
          {sedesList.map(sede => (
            <button
              key={sede}
              type="button"
              onClick={() => {
                setSelectedSede(sede)
                setSelectedServicio('Todos')
              }}
              style={{
                padding: '7px 13px',
                borderRadius: 8,
                border: selectedSede === sede ? '1px solid #1089FE' : '1px solid #e2e8f0',
                background: selectedSede === sede ? '#EBFEFF' : '#fff',
                color: selectedSede === sede ? '#007DFC' : '#334155',
                fontWeight: 600,
                fontSize: 12.5,
                cursor: 'pointer',
              }}
            >
              {sede} <span style={{ opacity: 0.7 }}>({sedeCounts[sede] ?? 0})</span>
            </button>
          ))}
        </div>

        {/* Filtro interactivo por Servicio / Área (alimentado dinámicamente por el inventario) */}
        {serviciosInInventario.length > 0 && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginTop: 10 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: '#0A2540', minWidth: 58 }}>
              Servicio:
            </span>
            <button
              type="button"
              onClick={() => setSelectedServicio('Todos')}
              style={{
                padding: '6px 12px',
                borderRadius: 8,
                border: effectiveSelectedServicio === 'Todos' ? '1px solid #1089FE' : '1px solid #e2e8f0',
                background: effectiveSelectedServicio === 'Todos' ? '#EBFEFF' : '#fff',
                color: effectiveSelectedServicio === 'Todos' ? '#007DFC' : '#334155',
                fontWeight: 600,
                fontSize: 12,
                cursor: 'pointer',
              }}
            >
              Todos los servicios ({equiposInSelectedSede.length})
            </button>
            {serviciosInInventario.map(srv => (
              <button
                key={srv}
                type="button"
                onClick={() => setSelectedServicio(srv)}
                style={{
                  padding: '6px 12px',
                  borderRadius: 8,
                  border: effectiveSelectedServicio === srv ? '1px solid #1089FE' : '1px solid #e2e8f0',
                  background: effectiveSelectedServicio === srv ? '#EBFEFF' : '#fff',
                  color: effectiveSelectedServicio === srv ? '#007DFC' : '#334155',
                  fontWeight: 600,
                  fontSize: 12,
                  cursor: 'pointer',
                }}
              >
                {srv} <span style={{ opacity: 0.7 }}>({servicioCounts[srv] ?? 0})</span>
              </button>
            ))}
          </div>
        )}

        <div style={{ display: 'flex', gap: 12, marginTop: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <span style={{ fontSize: 12, color: '#64748b', display: 'flex', alignItems: 'center', gap: 5 }}>
            <Filter size={13} /> Filtros rápidos:
          </span>
          <select
            value={effectiveSelectedServicio}
            onChange={e => setSelectedServicio(e.target.value)}
            style={{ padding: '5px 10px', borderRadius: 6, border: '1px solid #cbd5e1', fontSize: 12.5, background: '#fff' }}
          >
            <option value="Todos">Servicio / Área: Todos ({equiposInSelectedSede.length})</option>
            {serviciosInInventario.map(srv => (
              <option key={srv} value={srv}>
                {srv} ({servicioCounts[srv] ?? 0})
              </option>
            ))}
          </select>
          <select
            value={selectedRiesgo}
            onChange={e => setSelectedRiesgo(e.target.value)}
            style={{ padding: '5px 10px', borderRadius: 6, border: '1px solid #cbd5e1', fontSize: 12.5, background: '#fff' }}
          >
            <option value="Todos">Nivel de riesgo: Todos</option>
            {NIVELES_RIESGO.map(r => (
              <option key={r} value={r}>
                Clase {r}
              </option>
            ))}
          </select>
          <select
            value={selectedStatus}
            onChange={e => setSelectedStatus(e.target.value)}
            style={{ padding: '5px 10px', borderRadius: 6, border: '1px solid #cbd5e1', fontSize: 12.5, background: '#fff' }}
          >
            <option value="Todos">Semáforo: Todos</option>
            <option value="Green">Al día (Verde)</option>
            <option value="Red">Pendiente / Vencido (Rojo)</option>
          </select>
        </div>
      </section>

      {/* Tabla principal de equipos agrupada por Servicio y ordenada por Localización */}
      <section className="panel records-panel">
        <div className="records-toolbar">
          <div>
            <h2>
              Listado de Equipos Agrupado por Servicio ({filtered.length}{' '}
              {filtered.length === 1 ? 'equipo' : 'equipos'} en {groupedByService.length}{' '}
              {groupedByService.length === 1 ? 'servicio' : 'servicios'})
            </h2>
            <p>
              Equipos organizados por Servicio / Área y ordenados por Localización específica. Haz clic en cualquier equipo para abrir su Hoja de Vida completa, Anexos, QR, Reportes y Certificados.
            </p>
          </div>
        </div>

        {groupedByService.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {groupedByService.map(group => (
              <div
                key={group.servicioName}
                style={{
                  border: '1px solid #cbd5e1',
                  borderRadius: 12,
                  overflow: 'hidden',
                  background: '#ffffff',
                }}
              >
                {/* Subtítulo / Encabezado del Servicio con contadores */}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 10,
                    padding: '10px 16px',
                    background: 'linear-gradient(90deg, #EBFEFF 0%, #F8FAFC 100%)',
                    borderBottom: '1px solid #cbd5e1',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span
                      style={{
                        width: 9,
                        height: 9,
                        borderRadius: 99,
                        background: '#1089FE',
                        flexShrink: 0,
                      }}
                    />
                    <strong style={{ fontSize: 13.5, color: '#0A2540', letterSpacing: '0.01em' }}>
                      SERVICIO: {group.servicioName}
                    </strong>
                    {group.sedesDelGrupo && (
                      <span style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>
                        (Sede: {group.sedesDelGrupo})
                      </span>
                    )}
                  </div>

                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 700,
                        padding: '3px 10px',
                        borderRadius: 99,
                        background: '#E0F2FE',
                        border: '1px solid #7DD3FC',
                        color: '#0369A1',
                      }}
                    >
                      Total: {group.totalVisible} {group.totalVisible === 1 ? 'equipo' : 'equipos'}
                    </span>
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 700,
                        padding: '3px 10px',
                        borderRadius: 99,
                        background: '#DCFCE7',
                        border: '1px solid #86EFAC',
                        color: '#15803D',
                      }}
                    >
                      ● {group.activosCount} {group.activosCount === 1 ? 'Activo' : 'Activos'} · {group.funcionalesCount} Funcional{group.funcionalesCount === 1 ? '' : 'es'}
                    </span>
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 700,
                        padding: '3px 10px',
                        borderRadius: 99,
                        background: group.inactivosCount > 0 || group.enRevisionCount > 0 ? '#FEF2F2' : '#FFFFFF',
                        border: group.inactivosCount > 0 || group.enRevisionCount > 0 ? '1px solid #FECACA' : '1px solid #E2E8F0',
                        color: group.inactivosCount > 0 || group.enRevisionCount > 0 ? '#B91C1C' : '#475569',
                      }}
                    >
                      {group.inactivosCount} {group.inactivosCount === 1 ? 'Inactivo' : 'Inactivos'} · {group.enRevisionCount} En revisión / Fuera de servicio
                    </span>
                  </div>
                </div>

                <div className="table-scroll">
                  <table className="records-table" style={{ margin: 0 }}>
                    <thead>
                      <tr>
                        <th>Status</th>
                        <th>Activo / Código</th>
                        <th>Nombre del Equipo</th>
                        <th>Marca / Modelo / Serie</th>
                        <th>Riesgo / INVIMA</th>
                        <th>Localización / Ubicación</th>
                        <th>Próximo Mant.</th>
                        <th>Acciones</th>
                      </tr>
                    </thead>
                    <tbody>
                      {group.rows.map(eq => {
                        const eqId = text(eq, 'id')
                        const eqCode = text(eq, 'codigo_interno')
                        const isRed = text(eq, 'status_inventario') === 'Red'
                        return (
                          <tr key={eqId} style={{ cursor: 'pointer' }} onClick={() => setDetailEquipo(eq)}>
                            <td>
                              <span
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 5,
                                  padding: '3px 9px',
                                  borderRadius: 99,
                                  fontSize: 11.5,
                                  fontWeight: 700,
                                  background: isRed ? '#fee2e2' : '#dcfce7',
                                  color: isRed ? '#b91c1c' : '#15803d',
                                }}
                              >
                                <span
                                  style={{
                                    width: 7,
                                    height: 7,
                                    borderRadius: 99,
                                    background: isRed ? '#ef4444' : '#22c55e',
                                  }}
                                />
                                {text(eq, 'estado_funcionamiento') || 'Activo'}
                              </span>
                            </td>
                            <td>
                              <strong style={{ color: '#007DFC' }}>{eqCode}</strong>
                              <div style={{ fontSize: 11, color: '#64748b' }}>
                                Inv: {text(eq, 'codigo_inventario') || 'No registra'}
                              </div>
                            </td>
                            <td>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                {text(eq, 'imagen_url') && (
                                  <img
                                    src={text(eq, 'imagen_url')}
                                    alt={text(eq, 'nombre')}
                                    title="Haz clic para ver la fotografía completa"
                                    onClick={e => {
                                      e.stopPropagation()
                                      setLightbox({
                                        src: text(eq, 'imagen_url'),
                                        title: `Fotografía del Equipo · ${text(eq, 'nombre')}`,
                                        subtitle: `${eqCode} · ${text(eq, 'sede')} · ${text(eq, 'servicio')}`,
                                      })
                                    }}
                                    style={{
                                      width: 40,
                                      height: 40,
                                      borderRadius: 8,
                                      objectFit: 'cover',
                                      border: '1px solid #cbd5e1',
                                      flexShrink: 0,
                                      cursor: 'zoom-in',
                                    }}
                                  />
                                )}
                                <div>
                                  <strong>{text(eq, 'nombre')}</strong>
                                  <div style={{ fontSize: 11, color: '#64748b' }}>
                                    {text(eq, 'frecuencia_mantenimiento')} · Cal: {text(eq, 'frecuencia_calibracion')}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td>
                              <div>
                                {text(eq, 'marca')} · {text(eq, 'modelo')}
                              </div>
                              <div style={{ fontSize: 11, color: '#64748b' }}>S/N: {text(eq, 'serie')}</div>
                            </td>
                            <td>
                              <span
                                style={{
                                  padding: '2px 7px',
                                  borderRadius: 5,
                                  background: '#f1f5f9',
                                  fontWeight: 700,
                                  fontSize: 11,
                                }}
                              >
                                {text(eq, 'nivel_riesgo')}
                              </span>
                              <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>
                                {text(eq, 'registro_invima')}
                              </div>
                            </td>
                            <td>
                              <strong>{text(eq, 'localizacion') || 'General del servicio'}</strong>
                              <div style={{ fontSize: 11.5, color: '#475569' }}>
                                {text(eq, 'sede')} · {text(eq, 'servicio')}
                              </div>
                            </td>
                            <td>
                              <div>{dateLabel(text(eq, 'proximo_mantenimiento'))}</div>
                              <div style={{ fontSize: 11, color: '#64748b' }}>{text(eq, 'meses_mantenimiento')}</div>
                            </td>
                            <td onClick={e => e.stopPropagation()}>
                              <div style={{ display: 'flex', gap: 6 }}>
                                <button
                                  type="button"
                                  className="button button-secondary"
                                  title="Ver Hoja de Vida y Anexos"
                                  style={{ padding: '5px 8px', minHeight: 30 }}
                                  onClick={() => setDetailEquipo(eq)}
                                >
                                  <Eye size={14} />
                                </button>
                                <button
                                  type="button"
                                  className="button button-secondary"
                                  title="Descargar Hoja de Vida PDF"
                                  style={{ padding: '5px 8px', minHeight: 30 }}
                                  onClick={() => {
                                    const reps = data.reportesMantenimiento.rows.filter(
                                      r => text(r, 'inventario_id') === eqId || text(r, 'codigo_interno') === eqCode,
                                    )
                                    const cals = data.calibraciones.rows.filter(
                                      c => text(c, 'inventario_id') === eqId || text(c, 'codigo_interno') === eqCode,
                                    )
                                    const anx = data.inventarioAnexos.rows.filter(
                                      a => text(a, 'inventario_id') === eqId || text(a, 'codigo_interno') === eqCode,
                                    )
                                    void generarHojaVidaPdf(eq, reps, cals, anx)
                                  }}
                                >
                                  <FileText size={14} />
                                </button>
                                <button
                                  type="button"
                                  className="button button-secondary"
                                  title="Editar equipo"
                                  style={{ padding: '5px 8px', minHeight: 30 }}
                                  onClick={() => openEdit(eq)}
                                >
                                  <Edit3 size={14} />
                                </button>
                                {user.rol === 'ti' && (
                                  <button
                                    type="button"
                                    className="button button-secondary"
                                    title="Eliminar equipo"
                                    style={{ padding: '5px 8px', minHeight: 30, color: '#b91c1c' }}
                                    onClick={() => void handleDelete(eq)}
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        )}
        {!filtered.length && (
          <div className="empty-state">
            <Package size={24} />
            <strong>No hay equipos biomédicos registrados con este filtro</strong>
            <p style={{ margin: '4px 0 12px', fontSize: 12.5, color: '#64748b' }}>
              Haz clic en &ldquo;Registrar Equipo Biomédico&rdquo; para crear el primer activo con su Hoja de Vida y código QR.
            </p>
            <button className="button button-primary" onClick={openNew}>
              <Plus size={15} /> Registrar Equipo Biomédico
            </button>
          </div>
        )}
      </section>

      {/* Modal de Detalle (Inventario_Detail de AppSheet con Anexos, Reportes, Certificados y QR) */}
      {detailEquipo && (
        <EquipmentDetailDrawer
          equipo={
            data.inventario.rows.find(
              r =>
                text(r, 'id') === text(detailEquipo, 'id') ||
                text(r, 'codigo_interno') === text(detailEquipo, 'codigo_interno'),
            ) ?? detailEquipo
          }
          data={data}
          onClose={() => setDetailEquipo(null)}
          onEdit={() => {
            const liveEq =
              data.inventario.rows.find(
                r =>
                  text(r, 'id') === text(detailEquipo, 'id') ||
                  text(r, 'codigo_interno') === text(detailEquipo, 'codigo_interno'),
              ) ?? detailEquipo
            openEdit(liveEq)
          }}
          onQuickMaintenance={() => {
            const eq =
              data.inventario.rows.find(
                r =>
                  text(r, 'id') === text(detailEquipo, 'id') ||
                  text(r, 'codigo_interno') === text(detailEquipo, 'codigo_interno'),
              ) ?? detailEquipo
            setDetailEquipo(null)
            onQuickMaintenance(eq)
          }}
          onQuickCalibration={() => {
            const eq =
              data.inventario.rows.find(
                r =>
                  text(r, 'id') === text(detailEquipo, 'id') ||
                  text(r, 'codigo_interno') === text(detailEquipo, 'codigo_interno'),
              ) ?? detailEquipo
            setDetailEquipo(null)
            onQuickCalibration(eq)
          }}
          onOpenLightbox={img => setLightbox(img)}
        />
      )}

      {/* Modal de Creación / Edición de Equipo con Código Único Automático, QR desde el inicio y Foto del Equipo */}
      {modalOpen && (
        <div className="record-dialog-backdrop" role="dialog" aria-modal="true">
          <div className="record-dialog" style={{ maxWidth: 920, width: '96%' }}>
            <header className="record-dialog-header">
              <div>
                <h2>{editing ? `Editar Equipo · ${text(editing, 'nombre')}` : 'Registrar Nuevo Equipo Biomédico'}</h2>
                <p>
                  El sistema asigna automáticamente el Código Interno Único e Irrepetible y su etiqueta QR oficial.
                </p>
              </div>
              <button type="button" className="icon-button" onClick={() => setModalOpen(false)}>
                <X size={18} />
              </button>
            </header>

            <form
              onSubmit={handleSaveEquipo}
              className="record-dialog-body"
              style={{ maxHeight: '80vh', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 16 }}
            >
              {error && <div className="portal-error">{error}</div>}

              {/* BLOQUE 1: Identificación Automática QR + Foto del Equipo + Nombre, Riesgo e INVIMA */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1.5fr 210px 145px',
                  gap: 14,
                  padding: 16,
                  borderRadius: 14,
                  background: '#F8FAFC',
                  border: '1px solid #E2E8F0',
                  alignItems: 'stretch',
                }}
              >
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, alignItems: 'end' }}>
                  <label className="form-field" style={{ margin: 0 }}>
                    <span>Código Único de Identificación / QR *</span>
                    <input
                      name="codigo_interno"
                      value={generatedCode}
                      readOnly
                      style={{
                        background: '#EBFEFF',
                        color: '#007DFC',
                        fontWeight: 800,
                        borderColor: '#13D3F7',
                        letterSpacing: '0.03em',
                      }}
                    />
                  </label>

                  <label className="form-field" style={{ margin: 0 }}>
                    <span>Nivel de Riesgo INVIMA *</span>
                    <select name="nivel_riesgo" defaultValue={text(editing, 'nivel_riesgo')} required>
                      <option value="">-- Seleccionar --</option>
                      {NIVELES_RIESGO.map(r => (
                        <option key={r} value={r}>
                          Clase {r}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="form-field" style={{ gridColumn: 'span 2', margin: 0 }}>
                    <span>Nombre del Equipo Biomédico *</span>
                    <input
                      name="nombre"
                      list="catalogo-nombres-eq"
                      value={nombreEquipoForm}
                      onChange={e => setNombreEquipoForm(e.target.value)}
                      placeholder="Ej. MONITOR DE SIGNOS VITALES"
                      required
                    />
                    <datalist id="catalogo-nombres-eq">
                      {NOMBRES_EQUIPOS_CATALOGO.map(n => (
                        <option key={n} value={n} />
                      ))}
                    </datalist>
                  </label>

                  <label className="form-field" style={{ gridColumn: 'span 2', margin: 0 }}>
                    <span>Registro Sanitario INVIMA *</span>
                    <input
                      name="registro_invima"
                      defaultValue={text(editing, 'registro_invima')}
                      placeholder="Ej. 2020DM-0022086 o No aplica"
                      required
                    />
                  </label>
                </div>

                {/* Fotografía del Equipo */}
                <div
                  style={{
                    borderRadius: 12,
                    border: '1px dashed #94A3B8',
                    background: '#FFFFFF',
                    padding: 10,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    textAlign: 'center',
                    gap: 6,
                  }}
                >
                  <span style={{ fontSize: 11, fontWeight: 700, color: '#0A2540' }}>
                    Fotografía del Equipo
                  </span>
                  {fotoPreviewUrl ? (
                    <img
                      src={fotoPreviewUrl}
                      alt="Vista previa equipo"
                      title="Haz clic para ver la fotografía completa"
                      onClick={() =>
                        setLightbox({
                          src: fotoPreviewUrl,
                          title: `Fotografía del Equipo · ${nombreEquipoForm || 'Nuevo Equipo Biomédico'}`,
                          subtitle: `Código Único: ${generatedCode}`,
                        })
                      }
                      style={{
                        width: '100%',
                        height: 98,
                        objectFit: 'cover',
                        borderRadius: 8,
                        border: '1px solid #E2E8F0',
                        cursor: 'zoom-in',
                      }}
                    />
                  ) : (
                    <div
                      style={{
                        width: '100%',
                        height: 98,
                        borderRadius: 8,
                        background: '#F1F5F9',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#64748B',
                        fontSize: 11,
                        padding: 8,
                      }}
                    >
                      Sin foto seleccionada
                    </div>
                  )}
                  <label
                    className="button button-secondary"
                    style={{
                      width: '100%',
                      minHeight: 30,
                      padding: '4px 10px',
                      fontSize: 11.5,
                      cursor: 'pointer',
                      margin: 0,
                    }}
                  >
                    <Upload size={13} /> {fotoPreviewUrl ? 'Cambiar foto' : 'Subir foto'}
                    <input
                      type="file"
                      accept="image/*"
                      hidden
                      onChange={e => {
                        const file = e.target.files?.[0] ?? null
                        setFotoEquipoFile(file)
                        if (file) {
                          const reader = new FileReader()
                          reader.onload = () => setFotoPreviewUrl(String(reader.result || ''))
                          reader.readAsDataURL(file)
                        }
                      }}
                    />
                  </label>
                </div>

                {/* Etiqueta QR generada en tiempo real desde el inicio */}
                <div
                  style={{
                    borderRadius: 12,
                    border: '1px solid #13D3F788',
                    background: '#EBFEFF',
                    padding: 10,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    textAlign: 'center',
                    gap: 4,
                  }}
                >
                  <span style={{ fontSize: 10.5, fontWeight: 800, color: '#007DFC' }}>
                    ETIQUETA QR
                  </span>
                  {generatedCode && (
                    <img
                      src={qrImageUrl(generatedCode, 220)}
                      alt="QR Automático"
                      title="Haz clic para ampliar la Etiqueta QR"
                      onClick={() =>
                        setLightbox({
                          src: qrImageUrl(generatedCode, 420),
                          title: `Etiqueta QR Oficial · ${nombreEquipoForm || 'Equipo Biomédico'}`,
                          subtitle: `Código Único: ${generatedCode}`,
                        })
                      }
                      style={{
                        width: 96,
                        height: 96,
                        borderRadius: 8,
                        background: '#FFFFFF',
                        padding: 4,
                        border: '1px solid #CBD5E1',
                        cursor: 'zoom-in',
                      }}
                    />
                  )}
                  <strong style={{ fontSize: 10.5, color: '#0A2540', letterSpacing: '0.02em' }}>
                    {generatedCode}
                  </strong>
                </div>
              </div>

              {/* BLOQUE 2: Datos de Identificación Técnica (Marca, Modelo, Serie e Inventario) */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
                <label className="form-field" style={{ margin: 0 }}>
                  <span>Marca *</span>
                  <input
                    name="marca"
                    value={marcaForm}
                    onChange={e => setMarcaForm(e.target.value)}
                    placeholder="Ej. MINDRAY, WELCH ALLYN..."
                    required
                  />
                </label>
                <label className="form-field" style={{ margin: 0 }}>
                  <span>Modelo *</span>
                  <input
                    name="modelo"
                    value={modeloForm}
                    onChange={e => setModeloForm(e.target.value)}
                    placeholder="Ej. BS-380 o No registra"
                    required
                  />
                </label>
                <label className="form-field" style={{ margin: 0 }}>
                  <span>Número de Serie *</span>
                  <input
                    name="serie"
                    value={serieForm}
                    onChange={e => setSerieForm(e.target.value)}
                    placeholder="Ej. S/N o No registra"
                    required
                  />
                </label>
                <label className="form-field" style={{ margin: 0 }}>
                  <span>N.º de Inventario / Placa *</span>
                  <input
                    name="codigo_inventario"
                    defaultValue={text(editing, 'codigo_inventario')}
                    placeholder="Ej. EB-1 o No registra"
                    required
                  />
                </label>
              </div>

              {/* BLOQUE 3: Ubicación, Frecuencias, Cronograma Inteligente, Estado y Adquisición */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
                <label className="form-field" style={{ margin: 0 }}>
                  <span>Sede *</span>
                  <input
                    name="sede"
                    list="sedes-inventario-list"
                    defaultValue={text(editing, 'sede')}
                    placeholder="Escribe o selecciona la sede..."
                    required
                  />
                  <datalist id="sedes-inventario-list">
                    {sedesList.map(s => (
                      <option key={s} value={s} />
                    ))}
                  </datalist>
                </label>
                <label className="form-field" style={{ margin: 0 }}>
                  <span>Servicio / Área *</span>
                  <input
                    name="servicio"
                    list="servicios-inventario-list"
                    defaultValue={text(editing, 'servicio')}
                    placeholder="Escribe o selecciona el servicio..."
                    required
                  />
                  <datalist id="servicios-inventario-list">
                    {serviciosList.map(srv => (
                      <option key={srv} value={srv} />
                    ))}
                  </datalist>
                </label>
                <label className="form-field" style={{ margin: 0 }}>
                  <span>Localización específica</span>
                  <input
                    name="localizacion"
                    list="localizaciones-inventario-list"
                    defaultValue={text(editing, 'localizacion')}
                    placeholder="Escribe o selecciona piso / cubículo / área..."
                  />
                  <datalist id="localizaciones-inventario-list">
                    {localizacionesList.map(loc => (
                      <option key={loc} value={loc} />
                    ))}
                  </datalist>
                </label>

                {/* Frecuencia de Mantenimiento + Selección de 1.er Mes con Cálculo Automático */}
                <label className="form-field" style={{ margin: 0 }}>
                  <span>Frecuencia Mantenimiento *</span>
                  <select
                    name="frecuencia_mantenimiento"
                    value={frecuenciaMantForm}
                    onChange={e => {
                      setFrecuenciaMantForm(e.target.value)
                      if (e.target.value === 'No aplica') setPrimerMesMantForm('')
                    }}
                    required
                  >
                    <option value="">-- Seleccionar frecuencia --</option>
                    {FRECUENCIAS_MANTENIMIENTO.map(f => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </label>

                {frecuenciaMantForm && frecuenciaMantForm !== 'No aplica' ? (
                  <>
                    <label className="form-field" style={{ margin: 0 }}>
                      <span>Mes de Inicio (Mantenimiento) *</span>
                      <select
                        value={primerMesMantForm}
                        onChange={e => setPrimerMesMantForm(e.target.value)}
                        required
                      >
                        <option value="">-- Seleccionar 1.er mes --</option>
                        {MESES_ANIO.map(m => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="form-field" style={{ margin: 0 }}>
                      <span>Cronograma Anual Asignado</span>
                      <input
                        readOnly
                        value={
                          primerMesMantForm
                            ? calcularMesesCronograma(frecuenciaMantForm, primerMesMantForm)
                            : 'Selecciona el mes de inicio...'
                        }
                        style={{
                          background: '#EBFEFF',
                          color: '#007DFC',
                          fontWeight: 700,
                          borderColor: '#13D3F7',
                        }}
                      />
                    </label>
                  </>
                ) : (
                  <label className="form-field" style={{ gridColumn: 'span 2', margin: 0 }}>
                    <span>Cronograma de Mantenimiento</span>
                    <input
                      readOnly
                      value={
                        frecuenciaMantForm === 'No aplica'
                          ? 'No aplica mantenimiento programado'
                          : 'Selecciona primero la frecuencia de mantenimiento...'
                      }
                      style={{ background: '#F1F5F9', color: '#64748B' }}
                    />
                  </label>
                )}

                {/* Frecuencia de Calibración (Solo Anual o No aplica) + Campos Condicionales */}
                <label className="form-field" style={{ margin: 0 }}>
                  <span>Frecuencia Calibración *</span>
                  <select
                    name="frecuencia_calibracion"
                    value={frecuenciaCalForm}
                    onChange={e => {
                      setFrecuenciaCalForm(e.target.value)
                      if (e.target.value !== 'Anual') {
                        setMesCalibracionForm('')
                        setParametroMedirForm('')
                      }
                    }}
                    required
                  >
                    <option value="">-- Seleccionar --</option>
                    <option value="No aplica">No aplica</option>
                    <option value="Anual">Anual</option>
                  </select>
                </label>

                {frecuenciaCalForm === 'Anual' && (
                  <>
                    <label className="form-field" style={{ margin: 0 }}>
                      <span>Mes de Calibración (Anual) *</span>
                      <select
                        value={mesCalibracionForm}
                        onChange={e => setMesCalibracionForm(e.target.value)}
                        required
                      >
                        <option value="">-- Seleccionar mes --</option>
                        {MESES_ANIO.map(m => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="form-field" style={{ margin: 0 }}>
                      <span>Parámetro Metrológico a Medir *</span>
                      <select
                        value={parametroMedirForm}
                        onChange={e => setParametroMedirForm(e.target.value)}
                        required
                      >
                        <option value="">-- Seleccionar parámetro --</option>
                        {PARAMETROS_MEDICION.map(p => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                    </label>
                  </>
                )}

                <label className="form-field" style={{ margin: 0 }}>
                  <span>Estado del Activo *</span>
                  <select name="estado" defaultValue={text(editing, 'estado')} required>
                    <option value="">-- Seleccionar --</option>
                    {ESTADOS_EQUIPO.map(e => (
                      <option key={e} value={e}>
                        {e}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="form-field" style={{ margin: 0 }}>
                  <span>Estado de Funcionamiento *</span>
                  <select
                    name="estado_funcionamiento"
                    defaultValue={text(editing, 'estado_funcionamiento')}
                    required
                  >
                    <option value="">-- Seleccionar --</option>
                    {ESTADOS_FUNCIONAMIENTO.map(ef => (
                      <option key={ef} value={ef}>
                        {ef}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="form-field" style={{ margin: 0 }}>
                  <span>Tipo de Adquisición *</span>
                  <select name="tipo_adquisicion" defaultValue={text(editing, 'tipo_adquisicion')} required>
                    <option value="">-- Seleccionar --</option>
                    {TIPOS_ADQUISICION.map(ta => (
                      <option key={ta} value={ta}>
                        {ta}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="form-field" style={{ margin: 0 }}>
                  <span>Fecha de Instalación</span>
                  <input type="date" name="fecha_instalacion" defaultValue={text(editing, 'fecha_instalacion')} />
                </label>
                <label className="form-field" style={{ margin: 0 }}>
                  <span>Vida Útil (Años) *</span>
                  <input
                    type="number"
                    name="vida_util"
                    defaultValue={text(editing, 'vida_util')}
                    placeholder="Ej. 5, 10..."
                    min={1}
                    max={30}
                    required
                  />
                </label>
              </div>

              <label className="form-field" style={{ margin: 0 }}>
                <span>Accesorios y Componentes</span>
                <input
                  name="accesorios"
                  value={accesoriosForm}
                  onChange={e => setAccesoriosForm(e.target.value)}
                  placeholder="Ej. Cable de poder, brazalete adulto, sensor SpO2..."
                />
              </label>

              <div className="form-field" style={{ margin: 0 }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 10,
                    marginBottom: 6,
                    flexWrap: 'wrap',
                  }}
                >
                  <span>Generalidades (Función, cuidados, limpieza y rutina preventiva) *</span>
                  <button
                    type="button"
                    className="button button-secondary"
                    disabled={generatingAi}
                    onClick={() => void handleGenerateGeneralidadesAi()}
                    style={{
                      minHeight: 30,
                      padding: '5px 12px',
                      fontSize: 12,
                      fontWeight: 700,
                      background: 'linear-gradient(135deg, #EBFEFF, #E0F2FE)',
                      color: '#007DFC',
                      border: '1px solid #13D3F7',
                      borderRadius: 99,
                    }}
                  >
                    <Sparkles size={14} />{' '}
                    {generatingAi ? 'Redactando con IA (gpt-4.1-mini)…' : 'Generar Generalidades con IA'}
                  </button>
                </div>
                <textarea
                  name="generalidades"
                  rows={8}
                  value={generalidadesForm}
                  onChange={e => setGeneralidadesForm(e.target.value)}
                  placeholder="Haz clic en 'Generar Generalidades con IA' después de llenar Nombre, Marca, Modelo y Frecuencias, o redacta la descripción aquí..."
                  required
                />
              </div>

              {/* BLOQUE 4: Anexos y Soportes Documentales del Equipo (PDF) */}
              <div
                style={{
                  padding: 16,
                  borderRadius: 14,
                  background: '#F8FAFC',
                  border: '1px solid #CBD5E1',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                  <div>
                    <strong style={{ fontSize: 13.5, color: '#0A2540', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <FileText size={16} color="#007DFC" /> Anexos y Soportes Documentales del Equipo (PDF)
                    </strong>
                    <span style={{ fontSize: 12, color: '#64748B' }}>
                      Adjunta Manual de Usuario, Ficha Técnica, Registro Sanitario INVIMA, Factura de Compra u otros soportes en PDF.
                    </span>
                  </div>
                  <span
                    style={{
                      padding: '3px 10px',
                      borderRadius: 99,
                      background: '#EBFEFF',
                      color: '#007DFC',
                      fontWeight: 700,
                      fontSize: 11.5,
                      border: '1px solid #13D3F788',
                    }}
                  >
                    {draftAnexos.length} {draftAnexos.length === 1 ? 'soporte cargado' : 'soportes cargados'}
                  </span>
                </div>

                {anexoInputError && (
                  <div
                    style={{
                      padding: '8px 12px',
                      borderRadius: 8,
                      background: '#FEF2F2',
                      border: '1px solid #FECACA',
                      color: '#B91C1C',
                      fontSize: 12,
                      fontWeight: 600,
                    }}
                  >
                    {anexoInputError}
                  </div>
                )}

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1.2fr 1.2fr auto',
                    gap: 10,
                    alignItems: 'end',
                    background: '#FFFFFF',
                    padding: 12,
                    borderRadius: 10,
                    border: editingAnexoTempId ? '1.5px solid #007DFC' : '1px solid #E2E8F0',
                  }}
                >
                  <label className="form-field" style={{ margin: 0 }}>
                    <span>Tipo / Título del Soporte Documental</span>
                    <input
                      list="tipos-anexo-equipo-list"
                      value={anexoTipoInput}
                      onChange={e => setAnexoTipoInput(e.target.value)}
                      placeholder="Ej. Manual de Usuario, Ficha Técnica, INVIMA, Factura..."
                    />
                    <datalist id="tipos-anexo-equipo-list">
                      {tiposAnexoList.map(t => (
                        <option key={t} value={t} />
                      ))}
                    </datalist>
                  </label>

                  <label className="form-field" style={{ margin: 0 }}>
                    <span>Archivo PDF del Soporte {editingAnexoTempId ? '(Opcional si solo cambias el título)' : ''}</span>
                    <input
                      type="file"
                      accept=".pdf,application/pdf,image/*"
                      onChange={e => setAnexoFileInput(e.target.files?.[0] ?? null)}
                      style={{ padding: '6px 8px', fontSize: 12 }}
                    />
                  </label>

                  <div style={{ display: 'flex', gap: 6 }}>
                    {editingAnexoTempId && (
                      <button
                        type="button"
                        className="button button-secondary"
                        onClick={() => {
                          setEditingAnexoTempId(null)
                          setAnexoTipoInput('')
                          setAnexoFileInput(null)
                          setAnexoUrlInput('')
                          setAnexoInputError('')
                        }}
                      >
                        Cancelar edición
                      </button>
                    )}
                    <button
                      type="button"
                      className="button button-secondary"
                      style={{
                        background: editingAnexoTempId ? '#007DFC' : '#EBFEFF',
                        color: editingAnexoTempId ? '#FFFFFF' : '#007DFC',
                        borderColor: '#007DFC',
                        fontWeight: 700,
                      }}
                      onClick={handleSaveDraftAnexo}
                    >
                      <FilePlus2 size={15} /> {editingAnexoTempId ? 'Actualizar Soporte' : 'Agregar Soporte PDF'}
                    </button>
                  </div>
                </div>

                {/* Listado de anexos agregados / existentes con opción de Editar y Eliminar */}
                {draftAnexos.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {draftAnexos.map(item => (
                      <div
                        key={item.tempId}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          padding: '8px 12px',
                          borderRadius: 8,
                          background: editingAnexoTempId === item.tempId ? '#EBFEFF' : '#FFFFFF',
                          border: editingAnexoTempId === item.tempId ? '1px solid #007DFC' : '1px solid #E2E8F0',
                          gap: 10,
                          flexWrap: 'wrap',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <FileText size={15} color="#007DFC" />
                          <div>
                            <strong style={{ fontSize: 12.5, color: '#0A2540' }}>{item.tipo_anexo}</strong>
                            <div style={{ fontSize: 11, color: '#64748B' }}>
                              {item.fileName
                                ? `Archivo seleccionado: ${item.fileName}`
                                : item.soporte_url
                                  ? 'Soporte PDF almacenado'
                                  : 'Pendiente por subir'}
                            </div>
                          </div>
                        </div>

                        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                          {item.soporte_url && !item.file && (
                            <a
                              href={item.soporte_url}
                              target="_blank"
                              rel="noreferrer"
                              className="button button-secondary"
                              style={{ minHeight: 28, padding: '3px 9px', fontSize: 11.5, textDecoration: 'none' }}
                            >
                              <ExternalLink size={13} /> Ver PDF
                            </a>
                          )}
                          <button
                            type="button"
                            className="button button-secondary"
                            style={{ minHeight: 28, padding: '3px 9px', fontSize: 11.5 }}
                            onClick={() => handleEditDraftAnexo(item)}
                          >
                            <Edit3 size={13} /> Editar
                          </button>
                          <button
                            type="button"
                            className="button button-secondary"
                            style={{ minHeight: 28, padding: '3px 8px', fontSize: 11.5, color: '#B91C1C' }}
                            onClick={() => handleRemoveDraftAnexo(item)}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <footer className="record-dialog-footer" style={{ marginTop: 4 }}>
                <button type="button" className="button button-secondary" onClick={() => setModalOpen(false)}>
                  Cancelar
                </button>
                <button type="submit" className="button button-primary" disabled={busy}>
                  {busy ? 'Guardando…' : editing ? 'Guardar Cambios' : 'Registrar Equipo'}
                </button>
              </footer>
            </form>
          </div>
        </div>
      )}

      <ImageLightboxModal image={lightbox} onClose={() => setLightbox(null)} />
    </div>
  )
}

function EquipmentDetailDrawer({
  equipo,
  data,
  onClose,
  onEdit,
  onQuickMaintenance,
  onQuickCalibration,
  onOpenLightbox,
}: {
  equipo: DataRow
  data: DashboardData
  onClose: () => void
  onEdit: () => void
  onQuickMaintenance: () => void
  onQuickCalibration: () => void
  onOpenLightbox: (img: LightboxImage) => void
}) {
  const eqId = text(equipo, 'id')
  const eqCode = text(equipo, 'codigo_interno')
  const fotoUrl = text(equipo, 'imagen_url')
  const isRed = text(equipo, 'status_inventario') === 'Red'

  const reportes = data.reportesMantenimiento.rows.filter(
    r => text(r, 'inventario_id') === eqId || text(r, 'codigo_interno') === eqCode,
  )
  const calibraciones = data.calibraciones.rows.filter(
    c => text(c, 'inventario_id') === eqId || text(c, 'codigo_interno') === eqCode,
  )
  const anexos = data.inventarioAnexos.rows.filter(
    a => text(a, 'inventario_id') === eqId || text(a, 'codigo_interno') === eqCode,
  )
  const solicitudes = data.solicitudes.rows.filter(
    s => text(s, 'inventario_id') === eqId || text(s, 'codigo_interno') === eqCode,
  )
  const repuestos = data.repuestosCotizar.rows.filter(
    r => text(r, 'inventario_id') === eqId || text(r, 'codigo_interno') === eqCode,
  )

  return (
    <div className="record-dialog-backdrop" role="dialog" aria-modal="true">
      <div className="record-dialog" style={{ maxWidth: 960, width: '96%' }}>
        <header className="record-dialog-header">
          <div>
            <h2>
              {text(equipo, 'nombre')} · <span style={{ color: '#1089FE' }}>{eqCode}</span>
            </h2>
            <p>
              N.º Inventario: <strong>{text(equipo, 'codigo_inventario') || 'No registra'}</strong> · Sede:{' '}
              <strong>{text(equipo, 'sede')}</strong> · Servicio: <strong>{text(equipo, 'servicio')}</strong>
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <button
              type="button"
              className="button button-primary"
              onClick={() => generarHojaVidaPdf(equipo, reportes, calibraciones, anexos)}
            >
              <FileText size={15} /> Hoja de Vida PDF
            </button>
            <button type="button" className="button button-secondary" onClick={onEdit}>
              <Edit3 size={15} /> Editar
            </button>
            <button type="button" className="icon-button" onClick={onClose}>
              <X size={18} />
            </button>
          </div>
        </header>

        <div className="record-dialog-body" style={{ maxHeight: '80vh', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 18 }}>
          {/* BLOQUE SUPERIOR: Datos Técnicos + Fotografía del Equipo + Etiqueta QR */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 170px 150px',
              gap: 14,
              padding: 16,
              background: '#f8fafc',
              borderRadius: 14,
              border: '1px solid #e2e8f0',
              alignItems: 'stretch',
            }}
          >
            {/* Columna Izquierda: 6 tarjetas de especificaciones técnicas */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, alignContent: 'center' }}>
              <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 10, padding: '9px 11px' }}>
                <div style={{ fontSize: 10.5, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginBottom: 3 }}>
                  MARCA / MODELO
                </div>
                <strong style={{ fontSize: 12.5, color: '#0A2540' }}>
                  {text(equipo, 'marca')} · {text(equipo, 'modelo')}
                </strong>
              </div>
              <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 10, padding: '9px 11px' }}>
                <div style={{ fontSize: 10.5, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginBottom: 3 }}>
                  NÚMERO DE SERIE
                </div>
                <strong style={{ fontSize: 12.5, color: '#0A2540' }}>{text(equipo, 'serie')}</strong>
              </div>
              <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 10, padding: '9px 11px' }}>
                <div style={{ fontSize: 10.5, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginBottom: 3 }}>
                  RIESGO / INVIMA
                </div>
                <strong style={{ fontSize: 12.5, color: '#0A2540' }}>
                  Clase {text(equipo, 'nivel_riesgo')} · {text(equipo, 'registro_invima')}
                </strong>
              </div>
              <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 10, padding: '9px 11px' }}>
                <div style={{ fontSize: 10.5, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginBottom: 3 }}>
                  FRECUENCIA MANTENIMIENTO
                </div>
                <strong style={{ fontSize: 12.5, color: '#0A2540' }}>
                  {text(equipo, 'frecuencia_mantenimiento')} ({text(equipo, 'meses_mantenimiento')})
                </strong>
              </div>
              <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 10, padding: '9px 11px' }}>
                <div style={{ fontSize: 10.5, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginBottom: 3 }}>
                  ÚLTIMO / PRÓXIMO MANT.
                </div>
                <strong style={{ fontSize: 12.5, color: '#0A2540' }}>
                  {dateLabel(text(equipo, 'ultimo_mantenimiento'))} → {dateLabel(text(equipo, 'proximo_mantenimiento'))}
                </strong>
              </div>
              <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 10, padding: '9px 11px' }}>
                <div style={{ fontSize: 10.5, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginBottom: 3 }}>
                  CALIBRACIÓN / PARÁMETRO
                </div>
                <strong style={{ fontSize: 12.5, color: '#0A2540' }}>
                  {text(equipo, 'frecuencia_calibracion')} ({text(equipo, 'parametro_medir')})
                </strong>
              </div>
            </div>

            {/* Columna Central: Fotografía del Equipo */}
            <div
              style={{
                background: '#ffffff',
                border: '1px solid #cbd5e1',
                borderRadius: 12,
                padding: 10,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'space-between',
                textAlign: 'center',
                gap: 6,
              }}
            >
              <span style={{ fontSize: 10.5, fontWeight: 800, color: '#0A2540', textTransform: 'uppercase' }}>
                FOTO DEL EQUIPO
              </span>
              {fotoUrl ? (
                <img
                  src={fotoUrl}
                  alt={text(equipo, 'nombre')}
                  title="Haz clic para ver la fotografía completa"
                  onClick={() =>
                    onOpenLightbox({
                      src: fotoUrl,
                      title: `Fotografía del Equipo · ${text(equipo, 'nombre')}`,
                      subtitle: `${eqCode} · Sede: ${text(equipo, 'sede')} · Servicio: ${text(equipo, 'servicio')}`,
                    })
                  }
                  style={{
                    width: '100%',
                    height: 108,
                    objectFit: 'cover',
                    borderRadius: 8,
                    border: '1px solid #cbd5e1',
                    background: '#fff',
                    cursor: 'zoom-in',
                  }}
                />
              ) : (
                <div
                  style={{
                    width: '100%',
                    height: 108,
                    borderRadius: 8,
                    background: 'linear-gradient(145deg, #eff6ff, #e2e8f0)',
                    border: '1px solid #cbd5e1',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#64748b',
                    fontSize: 11,
                    fontWeight: 600,
                    padding: 8,
                  }}
                >
                  Sin fotografía registrada
                </div>
              )}
              <span
                style={{
                  fontSize: 10.5,
                  color: isRed ? '#b91c1c' : '#15803d',
                  fontWeight: 700,
                }}
              >
                ● {text(equipo, 'estado') || 'Activo'} · {text(equipo, 'estado_funcionamiento') || 'Normal'}
              </span>
            </div>

            {/* Columna Derecha: Etiqueta QR Oficial */}
            <div
              style={{
                background: '#EBFEFF',
                border: '1px solid #13D3F7',
                borderRadius: 12,
                padding: 10,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'space-between',
                textAlign: 'center',
                gap: 4,
              }}
            >
              <span style={{ fontSize: 10.5, fontWeight: 800, color: '#007DFC', letterSpacing: '0.04em' }}>
                ETIQUETA QR
              </span>
              <div
                title="Haz clic para ampliar la Etiqueta QR"
                onClick={() =>
                  onOpenLightbox({
                    src: qrImageUrl(eqCode, 420),
                    title: `Etiqueta QR Oficial · ${text(equipo, 'nombre')}`,
                    subtitle: `${eqCode} · Sede: ${text(equipo, 'sede')} · Servicio: ${text(equipo, 'servicio')}`,
                  })
                }
                style={{
                  width: 94,
                  height: 94,
                  background: '#ffffff',
                  border: '1px solid #cbd5e1',
                  borderRadius: 8,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: 4,
                  cursor: 'zoom-in',
                }}
              >
                <img
                  src={qrImageUrl(eqCode, 220)}
                  alt="QR Equipo"
                  style={{ width: 84, height: 84, display: 'block' }}
                />
              </div>
              <strong style={{ fontSize: 10, color: '#0A2540', letterSpacing: '0.02em' }}>{eqCode}</strong>
              <a
                href={`/equipo-qr?codigo=${encodeURIComponent(eqCode)}`}
                target="_blank"
                rel="noreferrer"
                style={{
                  fontSize: 10.5,
                  color: '#007DFC',
                  textDecoration: 'none',
                  fontWeight: 700,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 3,
                }}
              >
                <QrCode size={11} /> Vista QR pública
              </a>
            </div>
          </div>

          {/* Botones de Acción Directa */}
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button type="button" className="button button-primary" onClick={onQuickMaintenance}>
              <Wrench size={15} /> Registrar Mantenimiento a este Equipo
            </button>
            <button type="button" className="button button-secondary" onClick={onQuickCalibration}>
              <ShieldCheck size={15} /> Registrar Certificado de Calibración
            </button>
          </div>

          {/* Generalidades */}
          {text(equipo, 'generalidades') && (
            <div style={{ padding: 14, borderRadius: 10, border: '1px solid #e2e8f0', background: '#fff' }}>
              <strong style={{ fontSize: 11.5, color: '#334155', display: 'block', marginBottom: 6 }}>
                GENERALIDADES Y RUTINA DEL EQUIPO
              </strong>
              <p style={{ margin: 0, fontSize: 12.5, lineHeight: 1.6, whiteSpace: 'pre-line', color: '#475569' }}>
                {text(equipo, 'generalidades')}
              </p>
            </div>
          )}

          {/* Sección 1: Anexos y Soportes Documentales del Equipo (Solo visualización en la ficha; se agregan/editan desde "Editar") */}
          <div style={{ padding: '14px 16px', borderRadius: 10, border: '1px solid #e2e8f0', background: '#fff' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 8,
                marginBottom: 10,
              }}
            >
              <h3 style={{ margin: 0, fontSize: 14, color: '#0A2540' }}>
                Anexos y Soportes Documentales del Equipo ({anexos.length})
              </h3>
              <span style={{ fontSize: 11.5, color: '#64748b' }}>
                Para agregar o editar soportes usa el botón &ldquo;Editar&rdquo; del equipo
              </span>
            </div>
            {anexos.length === 0 ? (
              <p style={{ margin: 0, fontSize: 12.5, color: '#64748b' }}>
                Sin anexos cargados aún. Haz clic en &ldquo;Editar&rdquo; en la parte superior para adjuntar Manuales, Ficha Técnica, INVIMA o Facturas.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {anexos.map(a => (
                  <div
                    key={text(a, 'id')}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '9px 12px',
                      background: '#f8fafc',
                      borderRadius: 8,
                      border: '1px solid #e2e8f0',
                    }}
                  >
                    <div>
                      <strong style={{ fontSize: 12.5, color: '#0A2540' }}>{text(a, 'tipo_anexo')}</strong>
                      <span style={{ fontSize: 11.5, color: '#64748b', marginLeft: 8 }}>
                        ({dateLabel(text(a, 'creado_en').slice(0, 10))})
                      </span>
                    </div>
                    <a
                      href={text(a, 'soporte_url')}
                      target="_blank"
                      rel="noreferrer"
                      className="button button-secondary"
                      style={{ minHeight: 28, padding: '4px 10px', fontSize: 11.5, textDecoration: 'none' }}
                    >
                      <ExternalLink size={13} /> Abrir PDF
                    </a>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Sección 2: Historial de Reportes de Servicio */}
          <div style={{ padding: 14, borderRadius: 8, border: '1px solid #e2e8f0', background: '#fff' }}>
            <h3 style={{ margin: '0 0 10px', fontSize: 14 }}>Reportes de Servicio de Mantenimiento ({reportes.length})</h3>
            {reportes.length === 0 ? (
              <p style={{ margin: 0, fontSize: 12.5, color: '#64748b' }}>Sin reportes de mantenimiento para este equipo.</p>
            ) : (
              <table className="records-table">
                <thead>
                  <tr>
                    <th>N.º Reporte</th>
                    <th>Fecha</th>
                    <th>Tipo</th>
                    <th>Estado Final</th>
                    <th>Próximo Mant.</th>
                    <th>PDF</th>
                  </tr>
                </thead>
                <tbody>
                  {reportes.map(r => (
                    <tr key={text(r, 'id')}>
                      <td><strong>{text(r, 'numero_reporte')}</strong></td>
                      <td>{dateLabel(text(r, 'fecha_ejecucion'))}</td>
                      <td>{text(r, 'tipo_mantenimiento')}</td>
                      <td>{text(r, 'estado_final_equipo')}</td>
                      <td>{dateLabel(text(r, 'proximo_mantenimiento'))}</td>
                      <td>
                        <button
                          type="button"
                          className="button button-secondary"
                          style={{ minHeight: 28, padding: '3px 9px', fontSize: 11.5 }}
                          onClick={() => generarReporteMantenimientoPdf(r)}
                        >
                          <FileText size={13} /> PDF
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Sección 3: Certificados de Calibración */}
          <div style={{ padding: 14, borderRadius: 8, border: '1px solid #e2e8f0', background: '#fff' }}>
            <h3 style={{ margin: '0 0 10px', fontSize: 14 }}>Certificados de Calibración ({calibraciones.length})</h3>
            {calibraciones.length === 0 ? (
              <p style={{ margin: 0, fontSize: 12.5, color: '#64748b' }}>Sin certificados de calibración registrados.</p>
            ) : (
              <table className="records-table">
                <thead>
                  <tr>
                    <th>Certificado</th>
                    <th>Fecha</th>
                    <th>Variable</th>
                    <th>Resultado</th>
                    <th>PDF</th>
                  </tr>
                </thead>
                <tbody>
                  {calibraciones.map(c => (
                    <tr key={text(c, 'id')}>
                      <td><strong>{text(c, 'numero_certificado')}</strong></td>
                      <td>{dateLabel(text(c, 'fecha'))}</td>
                      <td>{text(c, 'variable_metrologica')}</td>
                      <td>{text(c, 'status')}</td>
                      <td>
                        <button
                          type="button"
                          className="button button-secondary"
                          style={{ minHeight: 28, padding: '3px 9px', fontSize: 11.5 }}
                          onClick={() => generarCertificadoCalibracionPdf(c)}
                        >
                          <FileText size={13} /> Certificado PDF
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Sección 4: Solicitudes y Repuestos Asociados */}
          {(solicitudes.length > 0 || repuestos.length > 0) && (
            <div style={{ padding: 14, borderRadius: 8, border: '1px solid #e2e8f0', background: '#fff' }}>
              <h3 style={{ margin: '0 0 8px', fontSize: 14 }}>
                Solicitudes ({solicitudes.length}) y Repuestos Requeridos ({repuestos.length})
              </h3>
              {solicitudes.map(s => (
                <div key={text(s, 'id')} style={{ fontSize: 12.5, marginBottom: 4 }}>
                  • Ticket <strong>{text(s, 'radicado')}</strong> ({text(s, 'estado')}): {text(s, 'descripcion_falla')}
                </div>
              ))}
              {repuestos.map(rp => (
                <div key={text(rp, 'id')} style={{ fontSize: 12.5, marginBottom: 4 }}>
                  • Repuesto: <strong>{text(rp, 'descripcion')}</strong> ({text(rp, 'referencia')}) — Cant: {text(rp, 'cantidad')} [{text(rp, 'estado')}]
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
