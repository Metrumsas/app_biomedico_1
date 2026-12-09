import { useEffect, useState } from 'react'
import {
  CheckCircle2,
  Download,
  Eye,
  FileText,
  Gauge,
  Plus,
  Trash2,
  X,
  XCircle,
} from 'lucide-react'
import {
  dateLabel,
  deleteRecord,
  extractSedesList,
  saveRecord,
  text,
} from './lib/dashboard-data'
import type { DashboardData, DataRow } from './lib/dashboard-data'
import { generarCertificadoCalibracionPdf } from './lib/biomedico-pdf'
import {
  calcularPuntoMetrologico,
  estadoGlobalCalibracion,
} from './lib/metrology-engine'
import type { PuntoCalibracionMedido } from './lib/metrology-engine'
import { errorMessage } from './lib/portal-api'
import type { Profile } from './lib/portal-api'
import SignaturePad from './SignaturePad'

type PuntoInput = {
  nominal: string
  toma1: string
  toma2: string
  toma3: string
}

type VariableMedicionBloque = {
  blockId: string
  variable: string
  unidad: string
  rangoMedicion: string
  rangoCalibracion: string
  mep: number
  divisionEscala: number
  puntosInput: PuntoInput[]
}

function buildVariableBlock(varRow: DataRow): VariableMedicionBloque {
  const pts = Array.isArray(varRow.puntos_calibracion)
    ? (varRow.puntos_calibracion as number[])
    : [60, 100, 150]
  return {
    blockId: `${text(varRow, 'id') || text(varRow, 'variable')}-${Math.random().toString(36).slice(2, 6)}`,
    variable: text(varRow, 'variable'),
    unidad: text(varRow, 'unidad'),
    rangoMedicion: text(varRow, 'rango_medicion'),
    rangoCalibracion: text(varRow, 'rango_calibracion'),
    mep: Number(varRow.mep) || 1.0,
    divisionEscala: Number(varRow.division_escala) || 0.1,
    puntosInput: pts.map(p => ({
      nominal: String(p),
      toma1: '',
      toma2: '',
      toma3: '',
    })),
  }
}

export default function CalibrationModule({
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
  const [selectedStatus, setSelectedStatus] = useState<'Todos' | 'Aprobado' | 'Rechazado'>('Todos')
  const [selectedSede, setSelectedSede] = useState('Todas')
  const [modalOpen, setModalOpen] = useState(false)
  const [detailCert, setDetailCert] = useState<DataRow | null>(null)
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
  const [fecha, setFecha] = useState(() => new Date().toISOString().slice(0, 10))
  const [proximaCalibracion, setProximaCalibracion] = useState(() => {
    const d = new Date()
    d.setUTCFullYear(d.getUTCFullYear() + 1)
    return d.toISOString().slice(0, 10)
  })
  const [temperatura, setTemperatura] = useState('')
  const [humedad, setHumedad] = useState('')
  const [variableToAdd, setVariableToAdd] = useState('')
  const [variableBlocks, setVariableBlocks] = useState<VariableMedicionBloque[]>([])
  const [trazabilidadId, setTrazabilidadId] = useState('')
  const [patronNombre, setPatronNombre] = useState('')
  const [patronMarca, setPatronMarca] = useState('')
  const [patronSerie, setPatronSerie] = useState('')
  const [patronCertificado, setPatronCertificado] = useState('')
  const [patronFechaCal, setPatronFechaCal] = useState('')
  const [firmaEjecuta, setFirmaEjecuta] = useState(user.firma_data_url || '')

  const variables = data.variablesMetrologicas.rows
  const patrones = data.trazabilidades.rows
  const sedesList = extractSedesList(data)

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
    setVariableBlocks([])
  }

  function addVariableByName(varName: string) {
    const clean = varName.trim()
    if (!clean) return
    const found = variables.find(v => text(v, 'variable') === clean)
    if (!found) return
    if (variableBlocks.some(b => b.variable.toLowerCase() === clean.toLowerCase())) {
      return
    }
    setVariableBlocks(prev => [...prev, buildVariableBlock(found)])
    setVariableToAdd('')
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

    // Detectar todas las variables del catálogo que coinciden con la familia del equipo (ej. Oximetro BPM + Oximetro SPO2)
    const firstKeyword = nombreEq.trim().split(/\s+/)[0]?.toLowerCase() || ''
    const matchedVars = firstKeyword.length >= 4
      ? variables.filter(v => text(v, 'variable').toLowerCase().includes(firstKeyword))
      : []

    if (matchedVars.length > 0) {
      setVariableBlocks(matchedVars.map(v => buildVariableBlock(v)))
    } else {
      setVariableBlocks([])
    }
  }

  useEffect(() => {
    if (preselectedEquipo) {
      setError('')
      fillFromEquipo(preselectedEquipo)
      setModalOpen(true)
      onClearPreselected()
    }
  }, [preselectedEquipo])

  const bloquesCalculados = variableBlocks.map(block => {
    const puntosEvaluados = block.puntosInput.map(pt => {
      const isComplete =
        pt.nominal.trim() !== '' &&
        pt.toma1.trim() !== '' &&
        pt.toma2.trim() !== '' &&
        pt.toma3.trim() !== '' &&
        Number.isFinite(Number(pt.nominal)) &&
        Number.isFinite(Number(pt.toma1)) &&
        Number.isFinite(Number(pt.toma2)) &&
        Number.isFinite(Number(pt.toma3))

      const calc: PuntoCalibracionMedido = {
        ...calcularPuntoMetrologico(
          Number(pt.nominal),
          Number(pt.toma1),
          Number(pt.toma2),
          Number(pt.toma3),
          block.mep,
          block.divisionEscala,
        ),
        variable: block.variable,
        unidad: block.unidad,
        rango_medicion: block.rangoMedicion,
        rango_calibracion: block.rangoCalibracion,
        division_escala: block.divisionEscala,
      }

      return {
        isComplete,
        calc,
      }
    })

    const todosCompletos = puntosEvaluados.length > 0 && puntosEvaluados.every(p => p.isComplete)
    const puntosCalc = puntosEvaluados.map(p => p.calc)
    const estadoVariable = todosCompletos ? estadoGlobalCalibracion(puntosCalc) : 'Pendiente'

    return {
      ...block,
      puntosEvaluados,
      puntosCalc,
      todosCompletos,
      estadoVariable,
    }
  })

  const todasLasFilasCompletas =
    bloquesCalculados.length > 0 && bloquesCalculados.every(b => b.todosCompletos)
  const todasLasMediciones: PuntoCalibracionMedido[] = bloquesCalculados.flatMap(b => b.puntosCalc)
  const estadoCalculado = todasLasFilasCompletas ? estadoGlobalCalibracion(todasLasMediciones) : 'Aprobado'
  const estadoGlobalVisual = !todasLasFilasCompletas ? 'PENDIENTE DE LECTURAS' : estadoCalculado.toUpperCase()

  const calibraciones = data.calibraciones.rows
  const normalizedQuery = query.trim().toLowerCase()
  const filtered = calibraciones.filter(c => {
    if (selectedStatus !== 'Todos' && text(c, 'status') !== selectedStatus) return false
    if (selectedSede !== 'Todas' && text(c, 'sede') !== selectedSede) return false
    if (!normalizedQuery) return true
    return [
      text(c, 'numero_certificado'),
      text(c, 'codigo_interno'),
      text(c, 'codigo_inventario'),
      text(c, 'equipo_nombre'),
      text(c, 'marca'),
      text(c, 'modelo'),
      text(c, 'serie'),
      text(c, 'sede'),
      text(c, 'servicio'),
      text(c, 'variable_metrologica'),
    ].some(v => v.toLowerCase().includes(normalizedQuery))
  })

  async function handleSaveCalibracion(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    setBusy(true)
    setError('')
    try {
      if (!equipoId) {
        throw new Error('Selecciona el equipo biomédico desde el listado del Inventario.')
      }
      if (bloquesCalculados.length === 0) {
        throw new Error('Agrega al menos una Variable Metrológica para realizar la medición del equipo.')
      }

      for (const b of bloquesCalculados) {
        for (let i = 0; i < b.puntosInput.length; i++) {
          const pt = b.puntosInput[i]
          const ev = b.puntosEvaluados[i]
          if (!ev?.isComplete) {
            throw new Error(
              `Faltan lecturas en la variable "${b.variable}" (Punto nominal ${pt.nominal || i + 1}). Es obligatorio diligenciar Toma 1, Toma 2 y Toma 3 en cada valor nominal.`,
            )
          }
        }
      }

      const numeroCertificado =
        String(form.get('numero_certificado') ?? '').trim() ||
        Math.random().toString(16).slice(2, 10)

      const variablesResumen = bloquesCalculados.map(b => b.variable).join(' + ')
      const rangoMedResumen = bloquesCalculados
        .map(b => (bloquesCalculados.length > 1 ? `${b.variable}: ${b.rangoMedicion}` : b.rangoMedicion))
        .join(' | ')
      const rangoCalResumen = bloquesCalculados
        .map(b => (bloquesCalculados.length > 1 ? `${b.variable}: ${b.rangoCalibracion}` : b.rangoCalibracion))
        .join(' | ')
      const firstBlock = bloquesCalculados[0]

      const payload: DataRow = {
        numero_certificado: numeroCertificado,
        fecha,
        proxima_calibracion: proximaCalibracion || null,
        inventario_id: equipoId || null,
        codigo_interno: codigoInterno.trim() || 'SIN-COD',
        codigo_inventario: codigoInventario.trim() || 'EB-S/N',
        equipo_nombre: equipoNombre.trim().toUpperCase(),
        marca: marca.trim() || 'No registra',
        modelo: modelo.trim() || 'No registra',
        serie: serie.trim() || 'No registra',
        sede,
        servicio: servicio.trim(),
        lugar_calibracion: String(form.get('lugar_calibracion') ?? 'Instalaciones del cliente').trim(),
        temperatura_c: Number(temperatura) || 22.0,
        humedad_relativa: Number(humedad) || 45.0,
        variable_metrologica: variablesResumen,
        rango_medicion: rangoMedResumen,
        rango_calibracion: rangoCalResumen,
        mep: Number(firstBlock.mep),
        division_escala: Number(firstBlock.divisionEscala),
        trazabilidad_id: trazabilidadId || null,
        patron_nombre: patronNombre.trim(),
        patron_marca: patronMarca.trim(),
        patron_serie: patronSerie.trim(),
        patron_certificado: patronCertificado.trim(),
        patron_fecha_calibracion: patronFechaCal || null,
        mediciones: todasLasMediciones,
        status: estadoCalculado,
        observaciones: String(form.get('observaciones') ?? '').trim(),
        ejecutado_por_nombre: user.nombre_completo || user.correo,
        ejecutado_por_correo: user.correo,
        firma_ejecuta_data_url: firmaEjecuta,
      }

      const saved = await saveRecord('calibraciones', payload)
      setModalOpen(false)
      onRefresh()
      void generarCertificadoCalibracionPdf(saved)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <section className="panel" style={{ padding: '16px 20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 17 }}>Calibración y Verificación Metrológica Punto a Punto</h2>
            <p style={{ margin: '3px 0 0', color: '#64748b', fontSize: 12.5 }}>
              Cálculo automático de Suma, Promedio, Error de indicación, Desviación estándar, comparación contra MEP (±) y Certificado PDF.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              className="button button-primary"
              onClick={() => {
                clearEquipoFields()
                setTemperatura('')
                setHumedad('')
                setTrazabilidadId('')
                setPatronNombre('')
                setPatronMarca('')
                setPatronSerie('')
                setPatronCertificado('')
                setPatronFechaCal('')
                setError('')
                setModalOpen(true)
              }}
            >
              <Plus size={15} /> Nuevo Certificado de Calibración
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          {(['Todos', 'Aprobado', 'Rechazado'] as const).map(st => (
            <button
              key={st}
              type="button"
              onClick={() => setSelectedStatus(st)}
              style={{
                padding: '6px 13px',
                borderRadius: 8,
                border: selectedStatus === st ? '1px solid #1089FE' : '1px solid #e2e8f0',
                background: selectedStatus === st ? '#EBFEFF' : '#fff',
                color: selectedStatus === st ? '#007DFC' : '#334155',
                fontWeight: 600,
                fontSize: 12.5,
                cursor: 'pointer',
              }}
            >
              {st} (
              {st === 'Todos'
                ? calibraciones.length
                : calibraciones.filter(c => text(c, 'status') === st).length}
              )
            </button>
          ))}
          <select
            value={selectedSede}
            onChange={e => setSelectedSede(e.target.value)}
            style={{ padding: '6px 10px', borderRadius: 6, border: '1px solid #cbd5e1', fontSize: 12.5, background: '#fff' }}
          >
            <option value="Todas">Todas las sedes</option>
            {sedesList.map(s => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </section>

      <section className="panel records-panel">
        <div className="records-toolbar">
          <div>
            <h2>Certificados Emitidos ({filtered.length})</h2>
            <p>Haz clic en cualquier certificado para inspeccionar su tabla de mediciones metrológicas, patrón y descargar su PDF.</p>
          </div>
        </div>
        <div className="table-scroll">
          <table className="records-table">
            <thead>
              <tr>
                <th>Certificado</th>
                <th>Fecha</th>
                <th>Equipo / Activo</th>
                <th>Sede / Servicio</th>
                <th>Variable / MEP</th>
                <th>Temp / HR</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(c => {
                const isOk = text(c, 'status') !== 'Rechazado'
                return (
                  <tr key={text(c, 'id')} style={{ cursor: 'pointer' }} onClick={() => setDetailCert(c)}>
                    <td><strong>{text(c, 'numero_certificado')}</strong></td>
                    <td>{dateLabel(text(c, 'fecha'))}</td>
                    <td>
                      <strong>{text(c, 'equipo_nombre')}</strong>
                      <div style={{ fontSize: 11, color: '#64748b' }}>
                        {text(c, 'codigo_inventario')} · S/N: {text(c, 'serie')}
                      </div>
                    </td>
                    <td>
                      <strong>{text(c, 'sede')}</strong>
                      <div style={{ fontSize: 11.5, color: '#475569' }}>{text(c, 'servicio')}</div>
                    </td>
                    <td>
                      <strong>{text(c, 'variable_metrologica')}</strong>
                      <div style={{ fontSize: 11, color: '#64748b' }}>
                        Rango: {text(c, 'rango_calibracion')} · MEP: ±{text(c, 'mep')}
                      </div>
                    </td>
                    <td>
                      {text(c, 'temperatura_c')} °C / {text(c, 'humedad_relativa')}%
                    </td>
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
                          background: isOk ? '#dcfce7' : '#fee2e2',
                          color: isOk ? '#15803d' : '#b91c1c',
                        }}
                      >
                        {isOk ? <CheckCircle2 size={13} /> : <XCircle size={13} />}
                        {text(c, 'status')}
                      </span>
                    </td>
                    <td onClick={e => e.stopPropagation()}>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          type="button"
                          className="button button-secondary"
                          style={{ minHeight: 30, padding: '4px 8px' }}
                          onClick={() => setDetailCert(c)}
                        >
                          <Eye size={14} />
                        </button>
                        <button
                          type="button"
                          className="button button-secondary"
                          style={{ minHeight: 30, padding: '4px 9px', fontSize: 12 }}
                          onClick={() => generarCertificadoCalibracionPdf(c)}
                        >
                          <Download size={14} /> PDF
                        </button>
                        {user.rol === 'ti' && (
                          <button
                            type="button"
                            className="button button-secondary"
                            style={{ minHeight: 30, padding: '4px 8px', color: '#b91c1c' }}
                            onClick={async () => {
                              if (window.confirm(`¿Eliminar certificado ${text(c, 'numero_certificado')}?`)) {
                                await deleteRecord('calibraciones', text(c, 'id'))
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
                )
              })}
            </tbody>
          </table>
        </div>
        {!filtered.length && (
          <div className="empty-state">
            <Gauge size={24} />
            <strong>No hay certificados de calibración registrados</strong>
          </div>
        )}
      </section>

      {/* Modal de Detalle estilo Calibracion_Detail de AppSheet */}
      {detailCert && (
        <div className="record-dialog-backdrop" role="dialog" aria-modal="true">
          <div className="record-dialog" style={{ maxWidth: 920, width: '95%' }}>
            <header className="record-dialog-header">
              <div>
                <h2>
                  Certificado de Calibración · <span style={{ color: '#1089FE' }}>{text(detailCert, 'numero_certificado')}</span>
                </h2>
                <p>
                  {text(detailCert, 'equipo_nombre')} ({text(detailCert, 'codigo_inventario')}) · {text(detailCert, 'sede')} - {text(detailCert, 'servicio')}
                </p>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="button button-primary"
                  onClick={() => generarCertificadoCalibracionPdf(detailCert)}
                >
                  <FileText size={15} /> Descargar Certificado PDF
                </button>
                <button type="button" className="icon-button" onClick={() => setDetailCert(null)}>
                  <X size={18} />
                </button>
              </div>
            </header>
            <div className="record-dialog-body" style={{ maxHeight: '78vh', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10, padding: 14, background: '#f8fafc', borderRadius: 8, border: '1px solid #e2e8f0' }}>
                <div>
                  <div style={{ fontSize: 11, color: '#64748b' }}>FECHA / PRÓXIMA</div>
                  <strong>{dateLabel(text(detailCert, 'fecha'))} → {dateLabel(text(detailCert, 'proxima_calibracion'))}</strong>
                </div>
                <div>
                  <div style={{ fontSize: 11, color: '#64748b' }}>CONDICIONES AMBIENTALES</div>
                  <strong>{text(detailCert, 'temperatura_c')} °C · {text(detailCert, 'humedad_relativa')}% HR</strong>
                </div>
                <div>
                  <div style={{ fontSize: 11, color: '#64748b' }}>VARIABLE / MEP</div>
                  <strong>{text(detailCert, 'variable_metrologica')} (±{text(detailCert, 'mep')})</strong>
                </div>
                <div>
                  <div style={{ fontSize: 11, color: '#64748b' }}>INSTRUMENTO PATRÓN</div>
                  <strong>{text(detailCert, 'patron_nombre')} ({text(detailCert, 'patron_certificado')})</strong>
                </div>
              </div>

              <div>
                <h3 style={{ margin: '0 0 8px', fontSize: 14 }}>Medición Metrológica Punto a Punto</h3>
                <table className="records-table">
                  <thead>
                    <tr>
                      <th>Status</th>
                      <th>Variable</th>
                      <th>Nominal</th>
                      <th>Toma 1</th>
                      <th>Toma 2</th>
                      <th>Toma 3</th>
                      <th>Suma</th>
                      <th>Promedio</th>
                      <th>Error</th>
                      <th>Desviación</th>
                      <th>MEP</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(Array.isArray(detailCert.mediciones) ? (detailCert.mediciones as PuntoCalibracionMedido[]) : []).map((m, idx) => (
                      <tr key={idx}>
                        <td>
                          <span
                            style={{
                              padding: '2px 8px',
                              borderRadius: 99,
                              fontSize: 11,
                              fontWeight: 700,
                              background: m.aprobado ? '#dcfce7' : '#fee2e2',
                              color: m.aprobado ? '#15803d' : '#b91c1c',
                            }}
                          >
                            {m.aprobado ? 'Green' : 'Red'}
                          </span>
                        </td>
                        <td>{m.variable || text(detailCert, 'variable_metrologica')}</td>
                        <td><strong>{Number(m.nominal).toFixed(2)}</strong></td>
                        <td>{Number(m.toma1).toFixed(2)}</td>
                        <td>{Number(m.toma2).toFixed(2)}</td>
                        <td>{Number(m.toma3).toFixed(2)}</td>
                        <td>{Number(m.suma).toFixed(2)}</td>
                        <td><strong>{Number(m.promedio).toFixed(2)}</strong></td>
                        <td style={{ color: m.aprobado ? '#15803d' : '#b91c1c', fontWeight: 700 }}>
                          {Number(m.error).toFixed(2)}
                        </td>
                        <td>{Number(m.desviacion).toFixed(2)}</td>
                        <td>±{Number(m.mep).toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Creación de Certificado con Calculadora Metrológica en Vivo */}
      {modalOpen && (
        <div className="record-dialog-backdrop" role="dialog" aria-modal="true">
          <div className="record-dialog" style={{ maxWidth: 960, width: '96%' }}>
            <header className="record-dialog-header">
              <div>
                <h2>Nuevo Certificado de Calibración y Medición Metrológica</h2>
                <p>Selecciona el equipo, la variable metrológica y el instrumento patrón; ingresa las 3 tomas por punto nominal.</p>
              </div>
              <button type="button" className="icon-button" onClick={() => setModalOpen(false)}>
                <X size={18} />
              </button>
            </header>

            <form onSubmit={handleSaveCalibracion} className="record-dialog-body" style={{ maxHeight: '80vh', overflowY: 'auto' }}>
              {error && <div className="portal-error">{error}</div>}

              {/* Selector del Equipo desde Inventario */}
              <div style={{ padding: 12, background: '#f8fafc', borderRadius: 8, border: '1px solid #e2e8f0', marginBottom: 14 }}>
                <label className="form-field" style={{ margin: 0 }}>
                  <span>1. Seleccionar Equipo del Inventario Biomédico * (Autocompleta datos en solo lectura y sugiere sus variables)</span>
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

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10 }}>
                <label className="form-field">
                  <span>Certificado N.º *</span>
                  <input name="numero_certificado" defaultValue={Math.random().toString(16).slice(2, 10)} required />
                </label>
                <label className="form-field">
                  <span>Fecha Calibración *</span>
                  <input
                    type="date"
                    value={fecha}
                    onChange={e => {
                      const f = e.target.value
                      setFecha(f)
                      if (f) {
                        const d = new Date(`${f}T12:00:00Z`)
                        if (!Number.isNaN(d.getTime())) {
                          d.setUTCFullYear(d.getUTCFullYear() + 1)
                          setProximaCalibracion(d.toISOString().slice(0, 10))
                        }
                      }
                    }}
                    required
                  />
                </label>
                <label className="form-field">
                  <span>Próxima Calibración (1 año)</span>
                  <input type="date" value={proximaCalibracion} onChange={e => setProximaCalibracion(e.target.value)} />
                </label>
                <label className="form-field">
                  <span>Lugar de Calibración</span>
                  <input name="lugar_calibracion" defaultValue="Instalaciones del cliente" />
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
                  <span>Inventario (EB-#)</span>
                  <input
                    value={codigoInventario}
                    readOnly
                    placeholder="Se carga del inventario"
                    style={{ background: '#F1F5F9', color: '#475569', cursor: 'not-allowed' }}
                  />
                </label>
                <label className="form-field" style={{ gridColumn: 'span 2' }}>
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
                  <span>Sede / Servicio</span>
                  <input
                    value={[sede, servicio].filter(Boolean).join(' · ')}
                    readOnly
                    placeholder="Se carga del inventario"
                    style={{ background: '#F1F5F9', color: '#475569', cursor: 'not-allowed' }}
                  />
                </label>
                <label className="form-field">
                  <span>Temperatura Ambiental (°C) *</span>
                  <input
                    type="number"
                    step="0.1"
                    value={temperatura}
                    onChange={e => setTemperatura(e.target.value)}
                    placeholder="Ej. 22.4"
                    required
                  />
                </label>
                <label className="form-field">
                  <span>Humedad Relativa (%) *</span>
                  <input
                    type="number"
                    step="0.1"
                    value={humedad}
                    onChange={e => setHumedad(e.target.value)}
                    placeholder="Ej. 45"
                    required
                  />
                </label>
              </div>

              {/* Instrumento de Medición / Patrón */}
              <div style={{ marginTop: 12, padding: 12, background: '#f8fafc', borderRadius: 8, border: '1px solid #e2e8f0' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, flexWrap: 'wrap', gap: 8 }}>
                  <strong style={{ fontSize: 13 }}>Instrumento de Medición (Patrón de Trazabilidad)</strong>
                  {patrones.length > 0 && (
                    <select
                      value={trazabilidadId}
                      onChange={e => {
                        const selectedId = e.target.value
                        setTrazabilidadId(selectedId)
                        const p = patrones.find(x => text(x, 'id') === selectedId)
                        if (p) {
                          const pName = text(p, 'patron').trim().toUpperCase()
                          const certs = data.trazabilidadesCertificados.rows
                            .filter(
                              c =>
                                text(c, 'trazabilidad_id') === selectedId ||
                                (pName && text(c, 'patron').trim().toUpperCase() === pName),
                            )
                            .sort((a, b) =>
                              (text(b, 'fecha_calibracion') || text(b, 'creado_en')).localeCompare(
                                text(a, 'fecha_calibracion') || text(a, 'creado_en'),
                              ),
                            )
                          const latestCert = certs[0]
                          setPatronNombre(text(p, 'patron'))
                          setPatronMarca(text(p, 'marca'))
                          setPatronSerie(text(p, 'serie'))
                          setPatronCertificado(
                            latestCert ? text(latestCert, 'numero_certificado') : text(p, 'numero_certificado'),
                          )
                          setPatronFechaCal(
                            latestCert ? text(latestCert, 'fecha_calibracion') : text(p, 'fecha_calibracion'),
                          )
                        }
                      }}
                      style={{ padding: '5px 10px', borderRadius: 6, border: '1px solid #cbd5e1', fontSize: 12.5, background: '#fff' }}
                    >
                      <option value="">-- Seleccionar instrumento patrón de Trazabilidades --</option>
                      {patrones.map(p => (
                        <option key={text(p, 'id')} value={text(p, 'id')}>
                          {text(p, 'patron')} ({text(p, 'variable')}) — Cert. Vigente: {text(p, 'numero_certificado') || 'S/N'}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10 }}>
                  <label className="form-field" style={{ margin: 0 }}>
                    <span>Patrón</span>
                    <input value={patronNombre} onChange={e => setPatronNombre(e.target.value)} placeholder="Nombre del patrón" />
                  </label>
                  <label className="form-field" style={{ margin: 0 }}>
                    <span>Marca Patrón</span>
                    <input value={patronMarca} onChange={e => setPatronMarca(e.target.value)} placeholder="Marca" />
                  </label>
                  <label className="form-field" style={{ margin: 0 }}>
                    <span>N.º Certificado Trazabilidad</span>
                    <input value={patronCertificado} onChange={e => setPatronCertificado(e.target.value)} placeholder="N.º certificado" />
                  </label>
                  <label className="form-field" style={{ margin: 0 }}>
                    <span>Fecha Calibración Patrón</span>
                    <input type="date" value={patronFechaCal} onChange={e => setPatronFechaCal(e.target.value)} />
                  </label>
                </div>
              </div>

              {/* SECCIÓN MULTI-VARIABLE: Selector para agregar variables y una tabla de medición por cada variable */}
              <div
                style={{
                  marginTop: 14,
                  padding: 16,
                  borderRadius: 14,
                  background: '#F8FAFC',
                  border: '1px solid #CBD5E1',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 14,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                  <div>
                    <h3 style={{ margin: 0, fontSize: 14.5, color: '#0A2540' }}>
                      2. Variables Metrológicas a Medir ({bloquesCalculados.length}) — Resultado Global:{' '}
                      <span
                        style={{
                          color: !todasLasFilasCompletas
                            ? '#64748B'
                            : estadoCalculado === 'Aprobado'
                              ? '#15803d'
                              : '#b91c1c',
                        }}
                      >
                        {estadoGlobalVisual}
                      </span>
                    </h3>
                    <span style={{ fontSize: 12, color: '#64748B' }}>
                      Los valores nominales vienen por defecto según la variable, y las 3 tomas (Toma 1, Toma 2 y Toma 3) inician vacías y son obligatorias en cada punto.
                    </span>
                  </div>

                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                    <select
                      value={variableToAdd}
                      onChange={e => {
                        const val = e.target.value
                        setVariableToAdd(val)
                        if (val) addVariableByName(val)
                      }}
                      style={{
                        padding: '6px 10px',
                        borderRadius: 8,
                        border: '1px solid #007DFC',
                        fontSize: 12.5,
                        background: '#FFFFFF',
                        minWidth: 280,
                      }}
                    >
                      <option value="">+ Seleccionar y agregar variable metrológica...</option>
                      {variables.map(v => (
                        <option key={text(v, 'id')} value={text(v, 'variable')}>
                          {text(v, 'variable')} (Rango: {text(v, 'rango_calibracion')} | MEP: ±{text(v, 'mep')} | Div: {text(v, 'division_escala')})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {bloquesCalculados.length === 0 ? (
                  <div
                    style={{
                      padding: '18px 14px',
                      borderRadius: 10,
                      background: '#FFFFFF',
                      border: '1px dashed #94A3B8',
                      textAlign: 'center',
                      color: '#64748B',
                      fontSize: 12.5,
                    }}
                  >
                    No has seleccionado variables aún. Elige una o varias variables en el selector superior para desplegar sus tablas de medición.
                  </div>
                ) : (
                  bloquesCalculados.map((block, bIdx) => (
                    <div
                      key={block.blockId}
                      style={{
                        background: '#FFFFFF',
                        border: '1px solid #CBD5E1',
                        borderRadius: 12,
                        padding: 14,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 10,
                      }}
                    >
                      {/* Cabecera de la Variable con su Rango, MEP y División de Escala propios */}
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: 10,
                          paddingBottom: 10,
                          borderBottom: '1px solid #E2E8F0',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                          <span
                            style={{
                              padding: '3px 9px',
                              borderRadius: 99,
                              background: '#EBFEFF',
                              color: '#007DFC',
                              fontWeight: 800,
                              fontSize: 11.5,
                              border: '1px solid #13D3F7',
                            }}
                          >
                            Variable {bIdx + 1}
                          </span>
                          <strong style={{ fontSize: 14, color: '#0A2540' }}>
                            {block.variable} {block.unidad ? `(${block.unidad})` : ''}
                          </strong>
                          <span style={{ fontSize: 12, color: '#64748B' }}>
                            Rango Medición: <strong>{block.rangoMedicion}</strong> · Rango Calibración:{' '}
                            <strong>{block.rangoCalibracion}</strong>
                          </span>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                          <label style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, fontWeight: 700, color: '#0A2540' }}>
                            MEP (±):
                            <input
                              type="number"
                              step="0.01"
                              value={block.mep}
                              onChange={e => {
                                const val = Number(e.target.value)
                                setVariableBlocks(prev =>
                                  prev.map((item, i) => (i === bIdx ? { ...item, mep: val } : item)),
                                )
                              }}
                              style={{ width: 68, padding: '3px 6px', borderRadius: 6, border: '1px solid #CBD5E1', fontSize: 12 }}
                            />
                          </label>

                          <label style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, fontWeight: 700, color: '#0A2540' }}>
                            Div. Escala:
                            <input
                              type="number"
                              step="0.001"
                              value={block.divisionEscala}
                              onChange={e => {
                                const val = Number(e.target.value)
                                setVariableBlocks(prev =>
                                  prev.map((item, i) => (i === bIdx ? { ...item, divisionEscala: val } : item)),
                                )
                              }}
                              style={{ width: 68, padding: '3px 6px', borderRadius: 6, border: '1px solid #CBD5E1', fontSize: 12 }}
                            />
                          </label>

                          <button
                            type="button"
                            className="button button-secondary"
                            style={{ minHeight: 28, padding: '3px 9px', fontSize: 11.5 }}
                            onClick={() =>
                              setVariableBlocks(prev =>
                                prev.map((item, i) =>
                                  i === bIdx
                                    ? {
                                        ...item,
                                        puntosInput: [
                                          ...item.puntosInput,
                                          { nominal: '', toma1: '', toma2: '', toma3: '' },
                                        ],
                                      }
                                    : item,
                                ),
                              )
                            }
                          >
                            <Plus size={13} /> Punto nominal
                          </button>

                          <button
                            type="button"
                            className="button button-secondary"
                            title="Quitar esta variable de la medición"
                            style={{ minHeight: 28, padding: '3px 8px', fontSize: 11.5, color: '#B91C1C' }}
                            onClick={() =>
                              setVariableBlocks(prev => prev.filter((_, i) => i !== bIdx))
                            }
                          >
                            <Trash2 size={13} /> Quitar variable
                          </button>
                        </div>
                      </div>

                      {/* Tabla de Medición de esta Variable */}
                      <div className="table-scroll">
                        <table className="records-table" style={{ margin: 0 }}>
                          <thead>
                            <tr>
                              <th>Status</th>
                              <th>Nominal *</th>
                              <th>Toma 1 *</th>
                              <th>Toma 2 *</th>
                              <th>Toma 3 *</th>
                              <th>Suma</th>
                              <th>Promedio</th>
                              <th>Error (vs MEP ±{block.mep})</th>
                              <th>Desviación</th>
                              <th>Quitar</th>
                            </tr>
                          </thead>
                          <tbody>
                            {block.puntosInput.map((pt, pIdx) => {
                              const ev = block.puntosEvaluados[pIdx]
                              const calc = ev.calc
                              const complete = ev.isComplete
                              return (
                                <tr key={pIdx}>
                                  <td>
                                    <span
                                      style={{
                                        padding: '2px 8px',
                                        borderRadius: 99,
                                        fontSize: 11,
                                        fontWeight: 700,
                                        background: !complete
                                          ? '#F1F5F9'
                                          : calc.aprobado
                                            ? '#dcfce7'
                                            : '#fee2e2',
                                        color: !complete
                                          ? '#64748B'
                                          : calc.aprobado
                                            ? '#15803d'
                                            : '#b91c1c',
                                      }}
                                    >
                                      {!complete ? 'Pendiente' : calc.aprobado ? 'Aprobado' : 'No cumple'}
                                    </span>
                                  </td>
                                  <td>
                                    <input
                                      type="number"
                                      step="any"
                                      value={pt.nominal}
                                      required
                                      placeholder="Nominal"
                                      onChange={e => {
                                        const val = e.target.value
                                        setVariableBlocks(prev =>
                                          prev.map((item, i) =>
                                            i === bIdx
                                              ? {
                                                  ...item,
                                                  puntosInput: item.puntosInput.map((p, j) =>
                                                    j === pIdx ? { ...p, nominal: val } : p,
                                                  ),
                                                }
                                              : item,
                                          ),
                                        )
                                      }}
                                      style={{ width: 78, padding: '4px 6px', border: '1px solid #cbd5e1', borderRadius: 5, fontWeight: 700 }}
                                    />
                                  </td>
                                  {(['toma1', 'toma2', 'toma3'] as const).map((field, tIdx) => (
                                    <td key={field}>
                                      <input
                                        type="number"
                                        step="any"
                                        value={pt[field]}
                                        required
                                        placeholder={`Toma ${tIdx + 1}`}
                                        onChange={e => {
                                          const val = e.target.value
                                          setVariableBlocks(prev =>
                                            prev.map((item, i) =>
                                              i === bIdx
                                                ? {
                                                    ...item,
                                                    puntosInput: item.puntosInput.map((p, j) =>
                                                      j === pIdx ? { ...p, [field]: val } : p,
                                                    ),
                                                  }
                                                : item,
                                            ),
                                          )
                                        }}
                                        style={{
                                          width: 82,
                                          padding: '4px 6px',
                                          border: pt[field].trim() === '' ? '1px solid #94A3B8' : '1px solid #007DFC',
                                          borderRadius: 5,
                                          background: '#FFFFFF',
                                        }}
                                      />
                                    </td>
                                  ))}
                                  <td>{complete ? calc.suma.toFixed(2) : '-'}</td>
                                  <td>
                                    <strong>{complete ? calc.promedio.toFixed(2) : '-'}</strong>
                                  </td>
                                  <td
                                    style={{
                                      fontWeight: 700,
                                      color: !complete ? '#64748B' : calc.aprobado ? '#15803d' : '#b91c1c',
                                    }}
                                  >
                                    {complete ? `${calc.error.toFixed(2)} (MEP ±${block.mep})` : `Pendiente (MEP ±${block.mep})`}
                                  </td>
                                  <td>{complete ? calc.desviacion.toFixed(2) : '-'}</td>
                                  <td>
                                    {block.puntosInput.length > 1 && (
                                      <button
                                        type="button"
                                        className="button button-secondary"
                                        style={{ minHeight: 26, padding: '2px 6px', color: '#b91c1c' }}
                                        onClick={() =>
                                          setVariableBlocks(prev =>
                                            prev.map((item, i) =>
                                              i === bIdx
                                                ? {
                                                    ...item,
                                                    puntosInput: item.puntosInput.filter((_, j) => j !== pIdx),
                                                  }
                                                : item,
                                            ),
                                          )
                                        }
                                      >
                                        <Trash2 size={13} />
                                      </button>
                                    )}
                                  </td>
                                </tr>
                              )
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginTop: 12 }}>
                <label className="form-field">
                  <span>Observaciones Metrológicas</span>
                  <textarea
                    name="observaciones"
                    rows={4}
                    placeholder="El equipo cumple con las tolerancias metrológicas definidas para su uso clínico..."
                  />
                </label>
                <SignaturePad
                  label="Firma del Ingeniero / Metrólogo"
                  value={firmaEjecuta}
                  onChange={setFirmaEjecuta}
                />
              </div>

              <footer className="record-dialog-footer" style={{ marginTop: 16 }}>
                <button type="button" className="button button-secondary" onClick={() => setModalOpen(false)}>
                  Cancelar
                </button>
                <button type="submit" className="button button-primary" disabled={busy}>
                  {busy ? 'Emitiendo…' : 'Emitir Certificado y Descargar PDF'}
                </button>
              </footer>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
