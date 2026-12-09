import { useEffect, useState } from 'react'
import {
  AlertTriangle,
  Camera,
  Download,
  FileText,
  Plus,
  Trash2,
  Upload,
  Wrench,
  X,
} from 'lucide-react'
import {
  ESTADOS_FUNCIONAMIENTO,
  TIPOS_MANTENIMIENTO,
} from './lib/catalogs'
import {
  dateLabel,
  deleteRecord,
  extractSedesList,
  saveRecord,
  text,
  uploadBiomedicoFile,
} from './lib/dashboard-data'
import type { DashboardData, DataRow } from './lib/dashboard-data'
import { generarReporteMantenimientoPdf } from './lib/biomedico-pdf'
import { calcularProximoMantenimiento } from './lib/metrology-engine'
import { errorMessage } from './lib/portal-api'
import type { Profile } from './lib/portal-api'
import { ImageLightboxModal } from './lib/ImageLightbox'
import type { LightboxImage } from './lib/ImageLightbox'
import SignaturePad from './SignaturePad'

type ReportPhotoSlot = {
  file: File | null
  previewUrl: string
}

const EMPTY_PHOTO_SLOTS = (): ReportPhotoSlot[] => [
  { file: null, previewUrl: '' },
  { file: null, previewUrl: '' },
  { file: null, previewUrl: '' },
  { file: null, previewUrl: '' },
]

export default function MaintenanceModule({
  data,
  user,
  query,
  preselectedEquipo,
  onClearPreselected,
  onRefresh,
}: {
  data: DashboardData
  user: Profile
  query: string
  preselectedEquipo: DataRow | null
  onClearPreselected: () => void
  onRefresh: () => void
}) {
  const [selectedSede, setSelectedSede] = useState('Todas')
  const [selectedTipo, setSelectedTipo] = useState('Todos')
  const [modalOpen, setModalOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  // Form states
  const [equipoId, setEquipoId] = useState('')
  const [codigoInterno, setCodigoInterno] = useState('')
  const [codigoInventario, setCodigoInventario] = useState('')
  const [equipoNombre, setEquipoNombre] = useState('')
  const [marca, setMarca] = useState('')
  const [modelo, setModelo] = useState('')
  const [serie, setSerie] = useState('')
  const [sede, setSede] = useState('')
  const [servicio, setServicio] = useState('')
  const [localizacion, setLocalizacion] = useState('')
  const [frecuencia, setFrecuencia] = useState('')
  const [cronogramaMeses, setCronogramaMeses] = useState('')
  const [proximoActualInventario, setProximoActualInventario] = useState('')
  const [tipoMantenimientoForm, setTipoMantenimientoForm] = useState('')
  const [estadoFinalForm, setEstadoFinalForm] = useState('')
  const [instalacionRepuestosForm, setInstalacionRepuestosForm] = useState('No')
  const [repuestosSuministradosForm, setRepuestosSuministradosForm] = useState('')
  const [observacionesForm, setObservacionesForm] = useState('')
  const [fechaEjecucion, setFechaEjecucion] = useState('')
  const [proximoMantenimiento, setProximoMantenimiento] = useState('')
  const [rutina, setRutina] = useState('')
  const [firmaEjecuta, setFirmaEjecuta] = useState(user.firma_data_url || '')
  const [firmaRecibe, setFirmaRecibe] = useState('')
  const [photoSlots, setPhotoSlots] = useState<ReportPhotoSlot[]>(EMPTY_PHOTO_SLOTS)
  const [lightbox, setLightbox] = useState<LightboxImage | null>(null)

  const sedesList = extractSedesList(data)

  const protocolos = data.protocolosPreventivos.rows

  function resolverProximoMantenimiento(
    tipoMant: string,
    fechaEj: string,
    freq: string,
    proximoPrevio: string,
  ): string {
    if (!tipoMant) return proximoPrevio || ''
    if (tipoMant === 'Preventivo') {
      if (!fechaEj || !freq || freq === 'No aplica') return ''
      return calcularProximoMantenimiento(fechaEj, freq)
    }
    // Si es Correctivo, Diagnóstico o Instalación, conserva el próximo mantenimiento actual del equipo
    return proximoPrevio || ''
  }

  function clearEquipoFields() {
    setEquipoId('')
    setCodigoInterno('')
    setCodigoInventario('')
    setEquipoNombre('')
    setMarca('')
    setModelo('')
    setSerie('')
    setSede('')
    setServicio('')
    setLocalizacion('')
    setFrecuencia('')
    setCronogramaMeses('')
    setProximoActualInventario('')
    setProximoMantenimiento('')
  }

  function fillFromEquipo(eq: DataRow) {
    setEquipoId(text(eq, 'id'))
    setCodigoInterno(text(eq, 'codigo_interno'))
    setCodigoInventario(text(eq, 'codigo_inventario'))
    const nombreEq = text(eq, 'nombre')
    setEquipoNombre(nombreEq)
    setMarca(text(eq, 'marca'))
    setModelo(text(eq, 'modelo'))
    setSerie(text(eq, 'serie'))
    setSede(text(eq, 'sede'))
    setServicio(text(eq, 'servicio'))
    setLocalizacion(text(eq, 'localizacion'))
    const freq = text(eq, 'frecuencia_mantenimiento')
    const proxPrevio = text(eq, 'proximo_mantenimiento')
    setFrecuencia(freq)
    setCronogramaMeses(text(eq, 'meses_mantenimiento'))
    setProximoActualInventario(proxPrevio)
    setProximoMantenimiento(
      resolverProximoMantenimiento(tipoMantenimientoForm, fechaEjecucion, freq, proxPrevio),
    )

    // Buscar protocolo coincidente por nombre de equipo
    const matchProt = protocolos.find(
      p =>
        nombreEq.toUpperCase().includes(text(p, 'equipo_tipo').toUpperCase()) ||
        text(p, 'equipo_tipo').toUpperCase().includes(nombreEq.toUpperCase()),
    )
    if (matchProt) {
      setRutina(text(matchProt, 'texto_completo'))
    } else if (protocolos.length) {
      setRutina(text(protocolos[0], 'texto_completo'))
    }
  }

  function handlePhotoSlotChange(index: number, file: File | null) {
    if (!file) {
      setPhotoSlots(prev =>
        prev.map((slot, i) => (i === index ? { file: null, previewUrl: '' } : slot)),
      )
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      const dataUrl = String(reader.result || '')
      setPhotoSlots(prev =>
        prev.map((slot, i) => (i === index ? { file, previewUrl: dataUrl } : slot)),
      )
    }
    reader.readAsDataURL(file)
  }

  useEffect(() => {
    if (preselectedEquipo) {
      setTipoMantenimientoForm('')
      setEstadoFinalForm('')
      setInstalacionRepuestosForm('No')
      setRepuestosSuministradosForm('')
      setObservacionesForm('')
      setPhotoSlots(EMPTY_PHOTO_SLOTS())
      setError('')
      fillFromEquipo(preselectedEquipo)
      setModalOpen(true)
      onClearPreselected()
    }
  }, [preselectedEquipo])

  const reportes = data.reportesMantenimiento.rows
  const sedeCounts = sedesList.reduce<Record<string, number>>((acc, s) => {
    acc[s] = reportes.filter(r => text(r, 'sede') === s).length
    return acc
  }, {})

  const normalizedQuery = query.trim().toLowerCase()
  const filtered = reportes.filter(r => {
    if (selectedSede !== 'Todas' && text(r, 'sede') !== selectedSede) return false
    if (selectedTipo !== 'Todos' && text(r, 'tipo_mantenimiento') !== selectedTipo) return false
    if (!normalizedQuery) return true
    return [
      text(r, 'numero_reporte'),
      text(r, 'codigo_interno'),
      text(r, 'codigo_inventario'),
      text(r, 'equipo_nombre'),
      text(r, 'marca'),
      text(r, 'modelo'),
      text(r, 'serie'),
      text(r, 'sede'),
      text(r, 'servicio'),
      text(r, 'ejecutado_por_nombre'),
    ].some(v => v.toLowerCase().includes(normalizedQuery))
  })

  async function handleSaveReporte(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    setBusy(true)
    setError('')
    try {
      if (!equipoId) {
        throw new Error('Selecciona el equipo biomédico desde el listado del Inventario.')
      }
      const numeroReporte =
        String(form.get('numero_reporte') ?? '').trim() ||
        Math.random().toString(16).slice(2, 10)
      const tipoMant = (tipoMantenimientoForm || String(form.get('tipo_mantenimiento') ?? '')).trim()
      if (!tipoMant) {
        throw new Error('Selecciona el Tipo de Mantenimiento.')
      }
      const estadoFinal = (estadoFinalForm || String(form.get('estado_final_equipo') ?? '')).trim()
      if (!estadoFinal) {
        throw new Error('Selecciona el Estado Final del Equipo.')
      }

      const requiereJustificacionEstado = estadoFinal !== 'Normal funcionamiento'
      const observacionesClean = (observacionesForm || String(form.get('observaciones') ?? '')).trim()
      if (requiereJustificacionEstado && observacionesClean.length < 5) {
        throw new Error(
          `El estado seleccionado es "${estadoFinal}". Es obligatorio justificar este estado en el campo de Observaciones y Recomendaciones.`,
        )
      }

      const instalaRep = (instalacionRepuestosForm || String(form.get('instalacion_repuestos') ?? 'No')).trim()
      const repuestosClean =
        instalaRep === 'Si'
          ? (repuestosSuministradosForm || String(form.get('repuestos_suministrados') ?? '')).trim()
          : ''

      if (instalaRep === 'Si' && !repuestosClean) {
        throw new Error('Indicaste que Sí hubo Instalación de Repuestos. Es obligatorio describir los Repuestos Suministrados.')
      }

      const activePhotos = photoSlots.filter(s => Boolean(s.previewUrl || s.file))
      if (activePhotos.length === 0) {
        throw new Error('Debes adjuntar mínimo 1 fotografía de referencia en la sección de Registro Fotográfico.')
      }

      const uploadedPhotoUrls: string[] = []
      for (let i = 0; i < photoSlots.length; i++) {
        const slot = photoSlots[i]
        if (!slot.previewUrl && !slot.file) continue
        if (slot.file) {
          try {
            const url = await uploadBiomedicoFile(
              `reportes_fotos/${codigoInterno || numeroReporte}`,
              slot.file,
            )
            uploadedPhotoUrls.push(url)
          } catch {
            if (slot.previewUrl) uploadedPhotoUrls.push(slot.previewUrl)
          }
        } else if (slot.previewUrl) {
          uploadedPhotoUrls.push(slot.previewUrl)
        }
      }

      const proximoFinal = resolverProximoMantenimiento(
        tipoMant,
        fechaEjecucion,
        frecuencia,
        proximoActualInventario,
      )

      const payload: DataRow = {
        numero_reporte: numeroReporte,
        fecha_ejecucion: fechaEjecucion,
        tipo_mantenimiento: tipoMant,
        inventario_id: equipoId || null,
        codigo_interno: codigoInterno.trim() || 'SIN-COD',
        codigo_inventario: codigoInventario.trim() || 'EB-S/N',
        equipo_nombre: equipoNombre.trim().toUpperCase(),
        marca: marca.trim() || 'No registra',
        modelo: modelo.trim() || 'No registra',
        serie: serie.trim() || 'No registra',
        sede,
        servicio: servicio.trim(),
        localizacion: localizacion.trim(),
        diagnostico_fallas: String(form.get('diagnostico_fallas') ?? 'No registra').trim(),
        rutina_mantenimiento: rutina.trim(),
        otras_actividades: String(form.get('otras_actividades') ?? '').trim(),
        instalacion_repuestos: instalaRep,
        repuestos_suministrados: repuestosClean,
        observaciones: observacionesClean,
        estado_final_equipo: estadoFinal,
        proximo_mantenimiento: proximoFinal || null,
        frecuencia,
        cronograma_mantenimiento: cronogramaMeses,
        capacitacion_usuario: String(form.get('capacitacion_usuario') ?? 'No').trim(),
        recibe_conforme_nombre: String(form.get('recibe_conforme_nombre') ?? '').trim(),
        recibe_conforme_cargo: String(form.get('recibe_conforme_cargo') ?? '').trim(),
        firma_recibe_data_url: firmaRecibe,
        ejecutado_por_nombre: user.nombre_completo || user.correo,
        ejecutado_por_correo: user.correo,
        firma_ejecuta_data_url: firmaEjecuta,
        registro_fotografico_urls: uploadedPhotoUrls,
      }

      const saved = await saveRecord('reportesMantenimiento', payload)

      // Actualizar automáticamente en Inventario: ultimo_mantenimiento, proximo_mantenimiento (solo cambia si es Preventivo) y estado_funcionamiento
      if (equipoId) {
        const eqOriginal = data.inventario.rows.find(x => text(x, 'id') === equipoId)
        if (eqOriginal) {
          const proximoInventarioActualizado =
            tipoMant === 'Preventivo'
              ? proximoFinal || text(eqOriginal, 'proximo_mantenimiento') || null
              : text(eqOriginal, 'proximo_mantenimiento') || null

          const today = new Date().toISOString().slice(0, 10)
          const isOverdue = Boolean(proximoInventarioActualizado && proximoInventarioActualizado < today)

          await saveRecord(
            'inventario',
            {
              ultimo_mantenimiento: fechaEjecucion,
              proximo_mantenimiento: proximoInventarioActualizado,
              estado_funcionamiento: estadoFinal,
              status_inventario:
                estadoFinal === 'Normal funcionamiento' && !isOverdue ? 'Green' : 'Red',
            },
            equipoId,
          )
        }
      }

      setModalOpen(false)
      onRefresh()
      void generarReporteMantenimientoPdf(saved)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  function exportReportesCsv() {
    const headers = [
      'N_Reporte',
      'Fecha_Ejecucion',
      'Tipo_Mantenimiento',
      'Codigo_Interno',
      'Inventario',
      'Equipo',
      'Marca',
      'Modelo',
      'Serie',
      'Sede',
      'Servicio',
      'Diagnostico',
      'Rutina',
      'Estado_Final',
      'Proximo_Mantenimiento',
      'Ejecutado_Por',
    ]
    const csvRows = [
      headers.join(','),
      ...filtered.map(r =>
        [
          text(r, 'numero_reporte'),
          text(r, 'fecha_ejecucion'),
          text(r, 'tipo_mantenimiento'),
          text(r, 'codigo_interno'),
          text(r, 'codigo_inventario'),
          text(r, 'equipo_nombre'),
          text(r, 'marca'),
          text(r, 'modelo'),
          text(r, 'serie'),
          text(r, 'sede'),
          text(r, 'servicio'),
          text(r, 'diagnostico_fallas'),
          text(r, 'rutina_mantenimiento'),
          text(r, 'estado_final_equipo'),
          text(r, 'proximo_mantenimiento'),
          text(r, 'ejecutado_por_nombre'),
        ]
          .map(v => `"${String(v).replaceAll('"', '""')}"`)
          .join(','),
      ),
    ]
    const blob = new Blob(['\uFEFF' + csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `Reportes_Mantenimiento_${selectedSede}_${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <section className="panel" style={{ padding: '16px 20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 17 }}>Mantenimiento Preventivo, Correctivo e Instalaciones</h2>
            <p style={{ margin: '3px 0 0', color: '#64748b', fontSize: 12.5 }}>
              Registra órdenes de servicio con protocolos estandarizados, firma digital de quien ejecuta y recibe, y genera el PDF oficial.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="button button-secondary" onClick={exportReportesCsv}>
              <Download size={15} /> Exportar Reportes
            </button>
            <button
              className="button button-primary"
              onClick={() => {
                clearEquipoFields()
                setTipoMantenimientoForm('')
                setEstadoFinalForm('')
                setInstalacionRepuestosForm('No')
                setRepuestosSuministradosForm('')
                setObservacionesForm('')
                setFechaEjecucion('')
                setRutina('')
                setPhotoSlots(EMPTY_PHOTO_SLOTS())
                setError('')
                setModalOpen(true)
              }}
            >
              <Plus size={15} /> Nuevo Reporte de Mantenimiento
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => setSelectedSede('Todas')}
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
            Todas ({reportes.length})
          </button>
          {sedesList.map(s => (
            <button
              key={s}
              type="button"
              onClick={() => setSelectedSede(s)}
              style={{
                padding: '7px 13px',
                borderRadius: 8,
                border: selectedSede === s ? '1px solid #1089FE' : '1px solid #e2e8f0',
                background: selectedSede === s ? '#EBFEFF' : '#fff',
                color: selectedSede === s ? '#007DFC' : '#334155',
                fontWeight: 600,
                fontSize: 12.5,
                cursor: 'pointer',
              }}
            >
              {s} <span style={{ opacity: 0.7 }}>({sedeCounts[s] ?? 0})</span>
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', gap: 10, marginTop: 12, alignItems: 'center' }}>
          <span style={{ fontSize: 12, color: '#64748b' }}>Tipo de mantenimiento:</span>
          <select
            value={selectedTipo}
            onChange={e => setSelectedTipo(e.target.value)}
            style={{ padding: '5px 10px', borderRadius: 6, border: '1px solid #cbd5e1', fontSize: 12.5, background: '#fff' }}
          >
            <option value="Todos">Todos</option>
            {TIPOS_MANTENIMIENTO.map(t => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
      </section>

      <section className="panel records-panel">
        <div className="records-toolbar">
          <div>
            <h2>Historial de Reportes de Servicio ({filtered.length})</h2>
            <p>Al crear un reporte se actualiza automáticamente la fecha de último y próximo mantenimiento del equipo.</p>
          </div>
        </div>
        <div className="table-scroll">
          <table className="records-table">
            <thead>
              <tr>
                <th>N.º Reporte</th>
                <th>Fecha Ejecución</th>
                <th>Tipo</th>
                <th>Equipo / Activo</th>
                <th>Sede / Servicio</th>
                <th>Estado Final</th>
                <th>Próximo Mant.</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(rep => (
                <tr key={text(rep, 'id')}>
                  <td>
                    <strong>{text(rep, 'numero_reporte')}</strong>
                  </td>
                  <td>{dateLabel(text(rep, 'fecha_ejecucion'))}</td>
                  <td>
                    <span
                      style={{
                        padding: '3px 8px',
                        borderRadius: 99,
                        fontSize: 11,
                        fontWeight: 700,
                        background: text(rep, 'tipo_mantenimiento') === 'Correctivo' ? '#fef3c7' : '#e0f2fe',
                        color: text(rep, 'tipo_mantenimiento') === 'Correctivo' ? '#b45309' : '#0369a1',
                      }}
                    >
                      {text(rep, 'tipo_mantenimiento')}
                    </span>
                  </td>
                  <td>
                    <strong>{text(rep, 'equipo_nombre')}</strong>
                    <div style={{ fontSize: 11, color: '#64748b' }}>
                      {text(rep, 'codigo_inventario')} · {text(rep, 'marca')} {text(rep, 'modelo')}
                    </div>
                  </td>
                  <td>
                    <strong>{text(rep, 'sede')}</strong>
                    <div style={{ fontSize: 11.5, color: '#475569' }}>{text(rep, 'servicio')}</div>
                  </td>
                  <td>{text(rep, 'estado_final_equipo')}</td>
                  <td>{dateLabel(text(rep, 'proximo_mantenimiento'))}</td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        className="button button-secondary"
                        style={{ minHeight: 30, padding: '4px 10px', fontSize: 12 }}
                        onClick={() => generarReporteMantenimientoPdf(rep)}
                      >
                        <FileText size={14} /> PDF
                      </button>
                      {user.rol === 'ti' && (
                        <button
                          type="button"
                          className="button button-secondary"
                          style={{ minHeight: 30, padding: '4px 8px', color: '#b91c1c' }}
                          onClick={async () => {
                            if (window.confirm(`¿Eliminar el reporte ${text(rep, 'numero_reporte')}?`)) {
                              await deleteRecord('reportesMantenimiento', text(rep, 'id'))
                              onRefresh()
                            }
                          }}
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!filtered.length && (
          <div className="empty-state">
            <Wrench size={24} />
            <strong>No hay reportes de mantenimiento registrados</strong>
            <p style={{ margin: '4px 0 12px', fontSize: 12.5, color: '#64748b' }}>
              Crea el primer reporte seleccionando un equipo del inventario y aplicando uno de los 149 protocolos preventivos.
            </p>
          </div>
        )}
      </section>

      {modalOpen && (
        <div className="record-dialog-backdrop" role="dialog" aria-modal="true">
          <div className="record-dialog" style={{ maxWidth: 880, width: '95%' }}>
            <header className="record-dialog-header">
              <div>
                <h2>Registrar Reporte de Servicio de Mantenimiento</h2>
                <p>Selecciona un equipo del inventario o ingresa sus datos, elige la rutina y recolecta las firmas.</p>
              </div>
              <button type="button" className="icon-button" onClick={() => setModalOpen(false)}>
                <X size={18} />
              </button>
            </header>

            <form onSubmit={handleSaveReporte} className="record-dialog-body" style={{ maxHeight: '80vh', overflowY: 'auto' }}>
              {error && <div className="portal-error">{error}</div>}

              {/* Selector de equipo desde Inventario */}
              <div style={{ padding: 12, background: '#f8fafc', borderRadius: 8, border: '1px solid #e2e8f0', marginBottom: 14 }}>
                <label className="form-field" style={{ margin: 0 }}>
                  <span>Seleccionar Equipo del Inventario Biomédico * (Los datos del equipo se cargan en modo solo lectura)</span>
                  <select
                    value={equipoId}
                    onChange={e => {
                      const found = data.inventario.rows.find(x => text(x, 'id') === e.target.value)
                      if (found) fillFromEquipo(found)
                      else clearEquipoFields()
                    }}
                    required
                  >
                    <option value="">-- Seleccionar equipo registrado ({data.inventario.rows.length} disponibles) --</option>
                    {data.inventario.rows.map(eq => (
                      <option key={text(eq, 'id')} value={text(eq, 'id')}>
                        [{text(eq, 'sede')} · {text(eq, 'codigo_inventario')}] {text(eq, 'nombre')} — S/N: {text(eq, 'serie')}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
                <label className="form-field">
                  <span>N.º de Reporte *</span>
                  <input
                    name="numero_reporte"
                    defaultValue={Math.random().toString(16).slice(2, 10)}
                    required
                  />
                </label>
                <label className="form-field">
                  <span>Fecha de Ejecución *</span>
                  <input
                    type="date"
                    value={fechaEjecucion}
                    onChange={e => {
                      const newFecha = e.target.value
                      setFechaEjecucion(newFecha)
                      setProximoMantenimiento(
                        resolverProximoMantenimiento(
                          tipoMantenimientoForm,
                          newFecha,
                          frecuencia,
                          proximoActualInventario,
                        ),
                      )
                    }}
                    required
                  />
                </label>
                <label className="form-field">
                  <span>Tipo de Mantenimiento *</span>
                  <select
                    name="tipo_mantenimiento"
                    value={tipoMantenimientoForm}
                    onChange={e => {
                      const newTipo = e.target.value
                      setTipoMantenimientoForm(newTipo)
                      setProximoMantenimiento(
                        resolverProximoMantenimiento(
                          newTipo,
                          fechaEjecucion,
                          frecuencia,
                          proximoActualInventario,
                        ),
                      )
                    }}
                    required
                  >
                    <option value="">-- Seleccionar --</option>
                    {TIPOS_MANTENIMIENTO.map(t => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="form-field">
                  <span>Código Interno (Inventario)</span>
                  <input
                    value={codigoInterno}
                    readOnly
                    placeholder="Se carga del inventario"
                    style={{ background: '#F1F5F9', color: '#475569', fontWeight: 700, cursor: 'not-allowed' }}
                  />
                </label>
                <label className="form-field">
                  <span>Código Inventario (EB-#)</span>
                  <input
                    value={codigoInventario}
                    readOnly
                    placeholder="Se carga del inventario"
                    style={{ background: '#F1F5F9', color: '#475569', cursor: 'not-allowed' }}
                  />
                </label>
                <label className="form-field">
                  <span>Nombre del Equipo</span>
                  <input
                    value={equipoNombre}
                    readOnly
                    placeholder="Se carga del inventario"
                    style={{ background: '#F1F5F9', color: '#0A2540', fontWeight: 700, cursor: 'not-allowed' }}
                  />
                </label>
                <label className="form-field">
                  <span>Marca</span>
                  <input
                    value={marca}
                    readOnly
                    placeholder="Se carga del inventario"
                    style={{ background: '#F1F5F9', color: '#475569', cursor: 'not-allowed' }}
                  />
                </label>
                <label className="form-field">
                  <span>Modelo</span>
                  <input
                    value={modelo}
                    readOnly
                    placeholder="Se carga del inventario"
                    style={{ background: '#F1F5F9', color: '#475569', cursor: 'not-allowed' }}
                  />
                </label>
                <label className="form-field">
                  <span>Serie</span>
                  <input
                    value={serie}
                    readOnly
                    placeholder="Se carga del inventario"
                    style={{ background: '#F1F5F9', color: '#475569', cursor: 'not-allowed' }}
                  />
                </label>
                <label className="form-field">
                  <span>Sede</span>
                  <input
                    value={sede}
                    readOnly
                    placeholder="Se carga del inventario"
                    style={{ background: '#F1F5F9', color: '#475569', cursor: 'not-allowed' }}
                  />
                </label>
                <label className="form-field">
                  <span>Servicio</span>
                  <input
                    value={servicio}
                    readOnly
                    placeholder="Se carga del inventario"
                    style={{ background: '#F1F5F9', color: '#475569', cursor: 'not-allowed' }}
                  />
                </label>
                <label className="form-field">
                  <span>Localización</span>
                  <input
                    value={localizacion}
                    readOnly
                    placeholder="Se carga del inventario"
                    style={{ background: '#F1F5F9', color: '#475569', cursor: 'not-allowed' }}
                  />
                </label>
              </div>

              <label className="form-field" style={{ marginTop: 10 }}>
                <span>Diagnóstico de Fallas o Causas que la Originan *</span>
                <input
                  name="diagnostico_fallas"
                  placeholder="Describe el diagnóstico o escribe No Registra"
                  required
                />
              </label>

              <div style={{ marginTop: 10 }}>
                <label className="form-field">
                  <span>Cargar Protocolo / Rutina Estandarizada ({protocolos.length} protocolos en catálogo)</span>
                  <select
                    onChange={e => {
                      if (e.target.value) setRutina(e.target.value)
                    }}
                    defaultValue=""
                  >
                    <option value="">-- Seleccionar protocolo del catálogo --</option>
                    {protocolos.map(p => (
                      <option key={text(p, 'id')} value={text(p, 'texto_completo')}>
                        {text(p, 'equipo_tipo')}: {text(p, 'rutina').slice(0, 85)}...
                      </option>
                    ))}
                  </select>
                </label>
                <label className="form-field" style={{ marginTop: 8 }}>
                  <span>Rutina de Mantenimiento Ejecutada *</span>
                  <textarea
                    rows={3}
                    value={rutina}
                    onChange={e => setRutina(e.target.value)}
                    placeholder="Detalle de la rutina preventiva o actividades correctivas realizadas..."
                    required
                  />
                </label>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginTop: 10 }}>
                <label className="form-field">
                  <span>Estado Final del Equipo *</span>
                  <select
                    name="estado_final_equipo"
                    value={estadoFinalForm}
                    onChange={e => setEstadoFinalForm(e.target.value)}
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
                <label className="form-field">
                  <span>Frecuencia Mantenimiento (Inventario)</span>
                  <input
                    value={frecuencia ? `${frecuencia}${cronogramaMeses ? ` (${cronogramaMeses})` : ''}` : ''}
                    readOnly
                    placeholder="Se carga del inventario"
                    style={{ background: '#F1F5F9', color: '#0A2540', fontWeight: 700, cursor: 'not-allowed' }}
                  />
                </label>
                <label className="form-field">
                  <span>Próximo Mantenimiento (Automático)</span>
                  <input
                    value={
                      proximoMantenimiento
                        ? dateLabel(proximoMantenimiento)
                        : tipoMantenimientoForm && tipoMantenimientoForm !== 'Preventivo'
                          ? 'Se conserva programación actual'
                          : 'Se calcula al elegir Fecha y Preventivo'
                    }
                    readOnly
                    style={{
                      background: tipoMantenimientoForm === 'Preventivo' && proximoMantenimiento ? '#EBFEFF' : '#F1F5F9',
                      color: tipoMantenimientoForm === 'Preventivo' && proximoMantenimiento ? '#007DFC' : '#475569',
                      fontWeight: 700,
                      cursor: 'not-allowed',
                    }}
                  />
                </label>
                <label className="form-field">
                  <span>Instalación de Repuestos *</span>
                  <select
                    name="instalacion_repuestos"
                    value={instalacionRepuestosForm}
                    onChange={e => {
                      setInstalacionRepuestosForm(e.target.value)
                      if (e.target.value !== 'Si') {
                        setRepuestosSuministradosForm('')
                      }
                    }}
                  >
                    <option value="No">No</option>
                    <option value="Si">Sí</option>
                  </select>
                </label>
                <label className="form-field">
                  <span>
                    Repuestos Suministrados {instalacionRepuestosForm === 'Si' ? '(Descripción obligatoria) *' : ''}
                  </span>
                  <input
                    name="repuestos_suministrados"
                    value={repuestosSuministradosForm}
                    onChange={e => setRepuestosSuministradosForm(e.target.value)}
                    readOnly={instalacionRepuestosForm !== 'Si'}
                    required={instalacionRepuestosForm === 'Si'}
                    placeholder={
                      instalacionRepuestosForm === 'Si'
                        ? 'Describe los repuestos instalados (Ej. Baterías AA, Fusible, Brazalete...)'
                        : 'No aplica (sin instalación de repuestos)'
                    }
                    style={
                      instalacionRepuestosForm === 'Si'
                        ? { borderColor: '#007DFC', background: '#FFFFFF' }
                        : { background: '#F1F5F9', color: '#64748B', cursor: 'not-allowed' }
                    }
                  />
                </label>
                <label className="form-field">
                  <span>Capacitación al Usuario Final</span>
                  <select name="capacitacion_usuario" defaultValue="No">
                    <option value="No">No</option>
                    <option value="Si">Sí</option>
                  </select>
                </label>
              </div>

              {/* Nota orientativa automática cuando el Estado Final es diferente a "Normal funcionamiento" */}
              {estadoFinalForm && estadoFinalForm !== 'Normal funcionamiento' && (
                <div
                  style={{
                    marginTop: 12,
                    padding: '10px 14px',
                    borderRadius: 10,
                    background: '#FFFBEB',
                    border: '1px solid #F59E0B',
                    color: '#92400E',
                    fontSize: 12.5,
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 10,
                    lineHeight: 1.45,
                  }}
                >
                  <AlertTriangle size={18} color="#D97706" style={{ flexShrink: 0, marginTop: 1 }} />
                  <div>
                    <strong>Justificación técnica obligatoria por estado «{estadoFinalForm}»:</strong>
                    <div style={{ marginTop: 2 }}>
                      Has seleccionado un estado diferente a <strong>Normal funcionamiento</strong>. Debes justificar detalladamente en el campo de <strong>Observaciones y Recomendaciones</strong> el motivo de este estado, el diagnóstico pendiente, repuestos requeridos o la restricción de uso para el servicio clínico.
                    </div>
                  </div>
                </div>
              )}

              <label className="form-field" style={{ marginTop: 10 }}>
                <span>
                  Observaciones y Recomendaciones{' '}
                  {estadoFinalForm && estadoFinalForm !== 'Normal funcionamiento'
                    ? `(Justificación obligatoria por estado: ${estadoFinalForm}) *`
                    : ''}
                </span>
                <textarea
                  name="observaciones"
                  rows={3}
                  value={observacionesForm}
                  onChange={e => setObservacionesForm(e.target.value)}
                  required={Boolean(estadoFinalForm && estadoFinalForm !== 'Normal funcionamiento')}
                  placeholder={
                    estadoFinalForm && estadoFinalForm !== 'Normal funcionamiento'
                      ? `Justifica técnicamente por qué el equipo queda en estado "${estadoFinalForm}"...`
                      : 'Equipo queda operativo en condiciones normales...'
                  }
                  style={
                    estadoFinalForm && estadoFinalForm !== 'Normal funcionamiento'
                      ? { borderColor: '#F59E0B', background: '#FFFDF5' }
                      : undefined
                  }
                />
              </label>

              {/* SECCIÓN DE REGISTRO FOTOGRÁFICO DE LA INTERVENCIÓN (4 ESPACIOS, MÍNIMO 1 FOTO OBLIGATORIA) */}
              <div
                style={{
                  marginTop: 14,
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
                      <Camera size={16} color="#007DFC" /> Registro Fotográfico de la Intervención (Mínimo 1 foto obligatoria *)
                    </strong>
                    <span style={{ fontSize: 12, color: '#64748B' }}>
                      Adjunta hasta 4 fotografías de referencia del mantenimiento ejecutado. Aparecerán ordenadas con el mismo tamaño y marco en la Sección 05 del PDF.
                    </span>
                  </div>
                  <span
                    style={{
                      padding: '3px 10px',
                      borderRadius: 99,
                      background: photoSlots.some(s => Boolean(s.previewUrl)) ? '#DCFCE7' : '#FEF2F2',
                      color: photoSlots.some(s => Boolean(s.previewUrl)) ? '#15803D' : '#B91C1C',
                      border: photoSlots.some(s => Boolean(s.previewUrl)) ? '1px solid #86EFAC' : '1px solid #FECACA',
                      fontWeight: 700,
                      fontSize: 11.5,
                    }}
                  >
                    {photoSlots.filter(s => Boolean(s.previewUrl)).length} / 4 fotografías cargadas
                  </span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
                  {photoSlots.map((slot, idx) => (
                    <div
                      key={idx}
                      style={{
                        borderRadius: 12,
                        border: slot.previewUrl ? '1.5px solid #007DFC' : '1px dashed #94A3B8',
                        background: '#FFFFFF',
                        padding: 10,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        textAlign: 'center',
                        gap: 8,
                      }}
                    >
                      <span style={{ fontSize: 11, fontWeight: 800, color: '#0A2540' }}>
                        Fotografía {idx + 1} {idx === 0 ? '*' : '(Opcional)'}
                      </span>

                      {slot.previewUrl ? (
                        <img
                          src={slot.previewUrl}
                          alt={`Evidencia ${idx + 1}`}
                          title="Haz clic para ver la fotografía completa"
                          onClick={() =>
                            setLightbox({
                              src: slot.previewUrl,
                              title: `Evidencia Fotográfica ${idx + 1} · ${equipoNombre || 'Mantenimiento'}`,
                              subtitle: `${codigoInterno || ''} · ${sede} · ${servicio}`,
                            })
                          }
                          style={{
                            width: '100%',
                            height: 115,
                            objectFit: 'cover',
                            borderRadius: 8,
                            border: '1px solid #CBD5E1',
                            cursor: 'zoom-in',
                            background: '#F8FAFC',
                          }}
                        />
                      ) : (
                        <div
                          style={{
                            width: '100%',
                            height: 115,
                            borderRadius: 8,
                            background: '#F1F5F9',
                            border: '1px solid #E2E8F0',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: '#64748B',
                            fontSize: 11,
                            padding: 8,
                            gap: 4,
                          }}
                        >
                          <Camera size={18} color="#94A3B8" />
                          <span>{idx === 0 ? 'Obligatoria *' : 'Disponible'}</span>
                        </div>
                      )}

                      <div style={{ display: 'flex', gap: 6, width: '100%' }}>
                        <label
                          className="button button-secondary"
                          style={{
                            flex: 1,
                            minHeight: 30,
                            padding: '4px 8px',
                            fontSize: 11.5,
                            cursor: 'pointer',
                            margin: 0,
                          }}
                        >
                          <Upload size={13} /> {slot.previewUrl ? 'Cambiar' : 'Subir foto'}
                          <input
                            type="file"
                            accept="image/*"
                            hidden
                            onChange={e => handlePhotoSlotChange(idx, e.target.files?.[0] ?? null)}
                          />
                        </label>
                        {slot.previewUrl && (
                          <button
                            type="button"
                            className="button button-secondary"
                            title="Quitar fotografía"
                            style={{ minHeight: 30, padding: '4px 8px', color: '#B91C1C' }}
                            onClick={() => handlePhotoSlotChange(idx, null)}
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginTop: 12 }}>
                <div>
                  <label className="form-field">
                    <span>Recibe Conforme (Nombre del Profesional del Servicio)</span>
                    <input name="recibe_conforme_nombre" placeholder="Nombre de quien recibe el equipo" />
                  </label>
                  <SignaturePad
                    label="Firma de Quien Recibe el Equipo"
                    value={firmaRecibe}
                    onChange={setFirmaRecibe}
                  />
                </div>
                <div>
                  <label className="form-field">
                    <span>Ejecutado por (Ingeniería Biomédica)</span>
                    <input value={`${user.nombre_completo || user.correo} (${user.registro_invima || 'INVIMA'})`} readOnly />
                  </label>
                  <SignaturePad
                    label="Firma del Ingeniero / Técnico Biomédico"
                    value={firmaEjecuta}
                    onChange={setFirmaEjecuta}
                  />
                </div>
              </div>

              <footer className="record-dialog-footer" style={{ marginTop: 16 }}>
                <button type="button" className="button button-secondary" onClick={() => setModalOpen(false)}>
                  Cancelar
                </button>
                <button type="submit" className="button button-primary" disabled={busy}>
                  {busy ? 'Guardando…' : 'Guardar Reporte y Descargar PDF'}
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
