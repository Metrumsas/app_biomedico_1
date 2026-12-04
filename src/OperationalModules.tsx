import { useState } from 'react'
import {
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  FileText,
  Package,
  Plus,
  ShieldCheck,
  Trash2,
  Upload,
  Wrench,
  X,
} from 'lucide-react'
import {
  dateLabel,
  deleteRecord,
  extractSedesList,
  saveRecord,
  text,
  uploadBiomedicoFile,
} from './lib/dashboard-data'
import type { DashboardData, DataRow } from './lib/dashboard-data'
import { errorMessage, portalRequest } from './lib/portal-api'
import type { Profile } from './lib/portal-api'
import { supabase } from './lib/supabase'

// 1. Solicitudes / Tickets de Mantenimiento
export function RequestsModule({
  data,
  user,
  query,
  onRefresh,
  onAttendWithReport,
}: {
  data: DashboardData
  user: Profile
  query: string
  onRefresh: () => void
  onAttendWithReport: (equipo: DataRow) => void
}) {
  const [estadoFiltro, setEstadoFiltro] = useState('Todos')
  const [modalOpen, setModalOpen] = useState(false)
  const [busy, setBusy] = useState(false)

  const sedesList = extractSedesList(data)

  const rows = data.solicitudes.rows.filter(s => {
    if (estadoFiltro !== 'Todos' && text(s, 'estado') !== estadoFiltro) return false
    if (!query.trim()) return true
    const q = query.trim().toLowerCase()
    return [
      text(s, 'radicado'),
      text(s, 'equipo_nombre'),
      text(s, 'sede'),
      text(s, 'servicio'),
      text(s, 'solicitante_nombre'),
      text(s, 'descripcion_falla'),
    ].some(v => v.toLowerCase().includes(q))
  })

  async function cambiarEstado(sol: DataRow, nuevoEstado: string) {
    await saveRecord(
      'solicitudes',
      {
        estado: nuevoEstado,
        atendido_por: user.nombre_completo || user.correo,
        cerrado_en: nuevoEstado === 'Completa' ? new Date().toISOString() : null,
      },
      text(sol, 'id'),
    )
    onRefresh()
  }

  async function handleCreateInternal(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    setBusy(true)
    try {
      const rad = `SOL-${new Date().toISOString().slice(0, 10).replaceAll('-', '')}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`
      await saveRecord('solicitudes', {
        radicado: rad,
        fecha: new Date().toISOString().slice(0, 10),
        institucion: 'Metrum SAS',
        sede: String(form.get('sede') ?? 'Principal'),
        servicio: String(form.get('servicio') ?? ''),
        solicitante_nombre: String(form.get('solicitante_nombre') ?? user.nombre_completo ?? ''),
        solicitante_correo: String(form.get('solicitante_correo') ?? user.correo),
        solicitante_telefono: String(form.get('solicitante_telefono') ?? ''),
        tipo_solicitud: String(form.get('tipo_solicitud') ?? 'Correctivo'),
        prioridad: String(form.get('prioridad') ?? 'Media'),
        codigo_interno: String(form.get('codigo_interno') ?? ''),
        equipo_nombre: String(form.get('equipo_nombre') ?? ''),
        descripcion_falla: String(form.get('descripcion_falla') ?? ''),
        estado: 'Pendiente',
      })
      setModalOpen(false)
      onRefresh()
    } catch (err) {
      alert(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <section className="panel" style={{ padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 17 }}>Bandeja de Solicitudes y Tickets de Mantenimiento</h2>
          <p style={{ margin: '3px 0 0', color: '#64748b', fontSize: 12.5 }}>
            Gestiona solicitudes radicadas desde el portal público, escaneo QR o internamente por los servicios clínicos.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {(['Todos', 'Pendiente', 'En proceso', 'Completa'] as const).map(st => (
            <button
              key={st}
              type="button"
              onClick={() => setEstadoFiltro(st)}
              style={{
                padding: '6px 12px',
                borderRadius: 8,
                border: estadoFiltro === st ? '1px solid #1089FE' : '1px solid #e2e8f0',
                background: estadoFiltro === st ? '#EBFEFF' : '#fff',
                color: estadoFiltro === st ? '#007DFC' : '#334155',
                fontWeight: 600,
                fontSize: 12.5,
                cursor: 'pointer',
              }}
            >
              {st}
            </button>
          ))}
          <button className="button button-primary" onClick={() => setModalOpen(true)}>
            <Plus size={15} /> Radicar Solicitud
          </button>
        </div>
      </section>

      <section className="panel records-panel">
        <div className="table-scroll">
          <table className="records-table">
            <thead>
              <tr>
                <th>Radicado / Fecha</th>
                <th>Sede / Servicio</th>
                <th>Equipo / Código</th>
                <th>Descripción de la Falla</th>
                <th>Solicitante</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(sol => (
                <tr key={text(sol, 'id')}>
                  <td>
                    <strong>{text(sol, 'radicado')}</strong>
                    <div style={{ fontSize: 11, color: '#64748b' }}>{dateLabel(text(sol, 'fecha'))}</div>
                  </td>
                  <td>
                    <strong>{text(sol, 'sede')}</strong>
                    <div style={{ fontSize: 11.5, color: '#475569' }}>{text(sol, 'servicio')}</div>
                  </td>
                  <td>
                    <strong>{text(sol, 'equipo_nombre')}</strong>
                    <div style={{ fontSize: 11, color: '#64748b' }}>
                      {text(sol, 'tipo_solicitud')} · Prioridad {text(sol, 'prioridad') || 'Media'}
                    </div>
                  </td>
                  <td style={{ maxWidth: 320 }}>{text(sol, 'descripcion_falla')}</td>
                  <td>
                    <div>{text(sol, 'solicitante_nombre')}</div>
                    <div style={{ fontSize: 11, color: '#64748b' }}>{text(sol, 'solicitante_correo')}</div>
                  </td>
                  <td>
                    <select
                      value={text(sol, 'estado') || 'Pendiente'}
                      onChange={e => void cambiarEstado(sol, e.target.value)}
                      style={{
                        padding: '4px 8px',
                        borderRadius: 6,
                        border: '1px solid #cbd5e1',
                        fontWeight: 700,
                        fontSize: 12,
                        background:
                          text(sol, 'estado') === 'Completa'
                            ? '#dcfce7'
                            : text(sol, 'estado') === 'En proceso'
                              ? '#fef3c7'
                              : '#fee2e2',
                      }}
                    >
                      <option value="Pendiente">Pendiente</option>
                      <option value="En proceso">En proceso</option>
                      <option value="Completa">Completa</option>
                    </select>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="button button-secondary"
                      style={{ minHeight: 28, padding: '3px 9px', fontSize: 11.5 }}
                      onClick={() =>
                        onAttendWithReport({
                          id: text(sol, 'inventario_id'),
                          codigo_interno: text(sol, 'codigo_interno') || 'S/N',
                          codigo_inventario: text(sol, 'codigo_inventario') || 'EB-S/N',
                          nombre: text(sol, 'equipo_nombre'),
                          marca: text(sol, 'marca'),
                          modelo: text(sol, 'modelo'),
                          serie: text(sol, 'serie'),
                          sede: text(sol, 'sede'),
                          servicio: text(sol, 'servicio'),
                        })
                      }
                    >
                      <Wrench size={13} /> Generar Reporte
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!rows.length && (
          <div className="empty-state">
            <CheckCircle2 size={24} />
            <strong>No hay solicitudes en este estado</strong>
          </div>
        )}
      </section>

      {modalOpen && (
        <div className="record-dialog-backdrop" role="dialog" aria-modal="true">
          <div className="record-dialog" style={{ maxWidth: 640, width: '95%' }}>
            <header className="record-dialog-header">
              <h2>Radicar Solicitud Interna de Mantenimiento</h2>
              <button type="button" className="icon-button" onClick={() => setModalOpen(false)}>
                <X size={18} />
              </button>
            </header>
            <form onSubmit={handleCreateInternal} className="record-dialog-body">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <label className="form-field">
                  <span>Sede *</span>
                  <input
                    name="sede"
                    list="sedes-req-list"
                    placeholder="Sede o área clínica"
                    required
                  />
                  <datalist id="sedes-req-list">
                    {sedesList.map(s => (
                      <option key={s} value={s} />
                    ))}
                  </datalist>
                </label>
                <label className="form-field">
                  <span>Servicio / Consultorio *</span>
                  <input name="servicio" required placeholder="Ej. Cirugía, Consultorio 2..." />
                </label>
                <label className="form-field">
                  <span>Equipo Biomédico *</span>
                  <input name="equipo_nombre" required placeholder="Nombre del equipo" />
                </label>
                <label className="form-field">
                  <span>Código Interno (Opcional)</span>
                  <input name="codigo_interno" placeholder="Ej. EB-10" />
                </label>
                <label className="form-field">
                  <span>Tipo de Solicitud</span>
                  <select name="tipo_solicitud" defaultValue="Correctivo">
                    <option value="Correctivo">Correctivo</option>
                    <option value="Diagnostico">Diagnóstico</option>
                    <option value="Preventivo">Preventivo</option>
                  </select>
                </label>
                <label className="form-field">
                  <span>Prioridad</span>
                  <select name="prioridad" defaultValue="Media">
                    <option value="Baja">Baja</option>
                    <option value="Media">Media</option>
                    <option value="Alta">Alta</option>
                    <option value="Crítica">Crítica</option>
                  </select>
                </label>
                <label className="form-field">
                  <span>Solicitante *</span>
                  <input name="solicitante_nombre" defaultValue={user.nombre_completo || ''} required />
                </label>
                <label className="form-field">
                  <span>Correo *</span>
                  <input name="solicitante_correo" defaultValue={user.correo} required />
                </label>
              </div>
              <label className="form-field" style={{ marginTop: 10 }}>
                <span>Descripción de la falla *</span>
                <textarea name="descripcion_falla" rows={3} required />
              </label>
              <footer className="record-dialog-footer" style={{ marginTop: 14 }}>
                <button type="button" className="button button-secondary" onClick={() => setModalOpen(false)}>
                  Cancelar
                </button>
                <button type="submit" className="button button-primary" disabled={busy}>
                  Guardar Solicitud
                </button>
              </footer>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

// 2. Repuestos por Cotizar / Suministrados
export function SparePartsModule({
  data,
  user,
  query,
  onRefresh,
}: {
  data: DashboardData
  user: Profile
  query: string
  onRefresh: () => void
}) {
  const [modalOpen, setModalOpen] = useState(false)
  const sedesList = extractSedesList(data)

  const rows = data.repuestosCotizar.rows.filter(r => {
    if (!query.trim()) return true
    const q = query.trim().toLowerCase()
    return [text(r, 'equipo_nombre'), text(r, 'descripcion'), text(r, 'referencia'), text(r, 'sede')].some(v =>
      v.toLowerCase().includes(q),
    )
  })

  async function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    await saveRecord('repuestosCotizar', {
      fecha_solicitud: String(form.get('fecha_solicitud') ?? new Date().toISOString().slice(0, 10)),
      codigo_interno: String(form.get('codigo_interno') ?? ''),
      codigo_inventario: String(form.get('codigo_inventario') ?? ''),
      equipo_nombre: String(form.get('equipo_nombre') ?? ''),
      marca: String(form.get('marca') ?? ''),
      modelo: String(form.get('modelo') ?? ''),
      serie: String(form.get('serie') ?? ''),
      sede: String(form.get('sede') ?? 'Principal'),
      servicio: String(form.get('servicio') ?? ''),
      descripcion: String(form.get('descripcion') ?? ''),
      referencia: String(form.get('referencia') ?? ''),
      cantidad: Number(form.get('cantidad') ?? 1),
      estado: String(form.get('estado') ?? 'Pendiente'),
      solicitado_por: user.correo,
    })
    setModalOpen(false)
    onRefresh()
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <section className="panel" style={{ padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 17 }}>Control de Repuestos Requeridos y Cotizaciones</h2>
          <p style={{ margin: '3px 0 0', color: '#64748b', fontSize: 12.5 }}>
            Seguimiento de repuestos pendientes por cotizar, aprobados o entregados por equipo y sede.
          </p>
        </div>
        <button className="button button-primary" onClick={() => setModalOpen(true)}>
          <Plus size={15} /> Registrar Repuesto Requerido
        </button>
      </section>

      <section className="panel records-panel">
        <div className="table-scroll">
          <table className="records-table">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Equipo / Activo</th>
                <th>Sede / Servicio</th>
                <th>Descripción del Repuesto</th>
                <th>Referencia</th>
                <th>Cant.</th>
                <th>Estado</th>
                <th>Solicitado Por</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(r => (
                <tr key={text(r, 'id')}>
                  <td>{dateLabel(text(r, 'fecha_solicitud'))}</td>
                  <td>
                    <strong>{text(r, 'equipo_nombre')}</strong>
                    <div style={{ fontSize: 11, color: '#64748b' }}>{text(r, 'codigo_inventario')} · {text(r, 'marca')}</div>
                  </td>
                  <td>{text(r, 'sede')} · {text(r, 'servicio')}</td>
                  <td><strong>{text(r, 'descripcion')}</strong></td>
                  <td>{text(r, 'referencia')}</td>
                  <td><strong>{text(r, 'cantidad')}</strong></td>
                  <td>
                    <select
                      value={text(r, 'estado') || 'Pendiente'}
                      onChange={async e => {
                        await saveRecord('repuestosCotizar', { estado: e.target.value }, text(r, 'id'))
                        onRefresh()
                      }}
                      style={{ padding: '4px 8px', borderRadius: 6, border: '1px solid #cbd5e1', fontSize: 12, fontWeight: 700 }}
                    >
                      <option value="Pendiente">Pendiente</option>
                      <option value="Cotizado">Cotizado</option>
                      <option value="Aprobado">Aprobado</option>
                      <option value="Entregado">Entregado</option>
                    </select>
                  </td>
                  <td>{text(r, 'solicitado_por')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!rows.length && (
          <div className="empty-state">
            <Package size={24} />
            <strong>Sin solicitudes de repuestos registradas</strong>
          </div>
        )}
      </section>

      {modalOpen && (
        <div className="record-dialog-backdrop" role="dialog" aria-modal="true">
          <div className="record-dialog" style={{ maxWidth: 640, width: '95%' }}>
            <header className="record-dialog-header">
              <h2>Registrar Repuesto Requerido / Por Cotizar</h2>
              <button type="button" className="icon-button" onClick={() => setModalOpen(false)}>
                <X size={18} />
              </button>
            </header>
            <form onSubmit={handleSave} className="record-dialog-body">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <label className="form-field">
                  <span>Fecha *</span>
                  <input type="date" name="fecha_solicitud" defaultValue={new Date().toISOString().slice(0, 10)} required />
                </label>
                <label className="form-field">
                  <span>Código Inventario (EB-#)</span>
                  <input name="codigo_inventario" placeholder="Ej. EB-64" />
                </label>
                <label className="form-field">
                  <span>Equipo Biomédico *</span>
                  <input name="equipo_nombre" required placeholder="Ej. TENSIOMETRO MANUAL" />
                </label>
                <label className="form-field">
                  <span>Marca / Modelo</span>
                  <input name="marca" placeholder="Ej. GMD" />
                </label>
                <label className="form-field">
                  <span>Sede *</span>
                  <input
                    name="sede"
                    list="sedes-rep-list"
                    placeholder="Sede del equipo"
                    required
                  />
                  <datalist id="sedes-rep-list">
                    {sedesList.map(s => (
                      <option key={s} value={s} />
                    ))}
                  </datalist>
                </label>
                <label className="form-field">
                  <span>Servicio *</span>
                  <input name="servicio" required placeholder="Ej. CONSULTORIO 1" />
                </label>
                <label className="form-field">
                  <span>Descripción del Repuesto *</span>
                  <input name="descripcion" required placeholder="Ej. Brazalete y pera por desgaste" />
                </label>
                <label className="form-field">
                  <span>Referencia Técnica *</span>
                  <input name="referencia" required placeholder="Ej. Adulto 1 vía con válvula" />
                </label>
                <label className="form-field">
                  <span>Cantidad *</span>
                  <input type="number" name="cantidad" defaultValue={1} min={1} required />
                </label>
                <label className="form-field">
                  <span>Estado</span>
                  <select name="estado" defaultValue="Pendiente">
                    <option value="Pendiente">Pendiente</option>
                    <option value="Cotizado">Cotizado</option>
                    <option value="Entregado">Entregado</option>
                  </select>
                </label>
              </div>
              <footer className="record-dialog-footer" style={{ marginTop: 14 }}>
                <button type="button" className="button button-secondary" onClick={() => setModalOpen(false)}>
                  Cancelar
                </button>
                <button type="submit" className="button button-primary">
                  Guardar Repuesto
                </button>
              </footer>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

// 3. Trazabilidades (Equipos Patrón y Certificados)
export function TraceabilityModule({
  data,
  query,
  onRefresh,
}: {
  data: DashboardData
  query: string
  onRefresh: () => void
}) {
  const [modalOpen, setModalOpen] = useState(false)
  const rows = data.trazabilidades.rows.filter(t => {
    if (!query.trim()) return true
    const q = query.trim().toLowerCase()
    return [text(t, 'patron'), text(t, 'variable'), text(t, 'marca'), text(t, 'numero_certificado')].some(v =>
      v.toLowerCase().includes(q),
    )
  })

  async function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const prox = String(form.get('proxima_calibracion') ?? '')
    const today = new Date().toISOString().slice(0, 10)
    await saveRecord('trazabilidades', {
      patron: String(form.get('patron') ?? '').toUpperCase(),
      variable: String(form.get('variable') ?? ''),
      marca: String(form.get('marca') ?? ''),
      modelo: String(form.get('modelo') ?? ''),
      serie: String(form.get('serie') ?? ''),
      inventario: String(form.get('inventario') ?? 'No registra'),
      fecha_calibracion: String(form.get('fecha_calibracion') ?? '') || null,
      proxima_calibracion: prox || null,
      numero_certificado: String(form.get('numero_certificado') ?? ''),
      certificado_url: String(form.get('certificado_url') ?? ''),
      status: prox && prox < today ? 'Red' : 'Green',
    })
    setModalOpen(false)
    onRefresh()
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <section className="panel" style={{ padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 17 }}>Trazabilidades e Instrumentos Patrón de Medición</h2>
          <p style={{ margin: '3px 0 0', color: '#64748b', fontSize: 12.5 }}>
            Control de vigencia de calibración de simuladores NIBP, analizadores multiparámetro, masas patrón y termohigrómetros.
          </p>
        </div>
        <button className="button button-primary" onClick={() => setModalOpen(true)}>
          <Plus size={15} /> Registrar Equipo Patrón
        </button>
      </section>

      <section className="panel records-panel">
        <div className="table-scroll">
          <table className="records-table">
            <thead>
              <tr>
                <th>Status</th>
                <th>Patrón / Instrumento</th>
                <th>Variable Medida</th>
                <th>Marca / Modelo / Serie</th>
                <th>N.º Certificado</th>
                <th>Calibración / Próxima</th>
                <th>Soporte</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(t => {
                const isOk = text(t, 'status') !== 'Red'
                return (
                  <tr key={text(t, 'id')}>
                    <td>
                      <span
                        style={{
                          padding: '2px 8px',
                          borderRadius: 99,
                          fontSize: 11,
                          fontWeight: 700,
                          background: isOk ? '#dcfce7' : '#fee2e2',
                          color: isOk ? '#15803d' : '#b91c1c',
                        }}
                      >
                        {isOk ? 'Vigente' : 'Vencido'}
                      </span>
                    </td>
                    <td><strong>{text(t, 'patron')}</strong></td>
                    <td>{text(t, 'variable')}</td>
                    <td>
                      {text(t, 'marca')} · {text(t, 'modelo')} (S/N: {text(t, 'serie')})
                    </td>
                    <td><strong>{text(t, 'numero_certificado')}</strong></td>
                    <td>
                      {dateLabel(text(t, 'fecha_calibracion'))} → {dateLabel(text(t, 'proxima_calibracion'))}
                    </td>
                    <td>
                      {text(t, 'certificado_url') ? (
                        <a href={text(t, 'certificado_url')} target="_blank" rel="noreferrer" className="portal-link">
                          <ExternalLink size={13} /> Certificado
                        </a>
                      ) : (
                        'Sin adjunto'
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        {!rows.length && (
          <div className="empty-state">
            <ShieldCheck size={24} />
            <strong>No hay patrones registrados aún</strong>
          </div>
        )}
      </section>

      {modalOpen && (
        <div className="record-dialog-backdrop" role="dialog" aria-modal="true">
          <div className="record-dialog" style={{ maxWidth: 640, width: '95%' }}>
            <header className="record-dialog-header">
              <h2>Registrar Instrumento Patrón de Trazabilidad</h2>
              <button type="button" className="icon-button" onClick={() => setModalOpen(false)}>
                <X size={18} />
              </button>
            </header>
            <form onSubmit={handleSave} className="record-dialog-body">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <label className="form-field">
                  <span>Nombre del Patrón *</span>
                  <input name="patron" required placeholder="Ej. SIMULADOR NIBP, MASAS 5 KG..." />
                </label>
                <label className="form-field">
                  <span>Variable *</span>
                  <input name="variable" required placeholder="Ej. mmHg, Kg, BPM, Hz..." />
                </label>
                <label className="form-field">
                  <span>Marca *</span>
                  <input name="marca" required placeholder="Ej. CONTEC, FLUKE..." />
                </label>
                <label className="form-field">
                  <span>Modelo *</span>
                  <input name="modelo" required placeholder="Ej. MS200" />
                </label>
                <label className="form-field">
                  <span>Serie *</span>
                  <input name="serie" required />
                </label>
                <label className="form-field">
                  <span>N.º de Certificado ONAC / Laboratorio *</span>
                  <input name="numero_certificado" required placeholder="Ej. CMK-PRES-26242L" />
                </label>
                <label className="form-field">
                  <span>Fecha Calibración *</span>
                  <input type="date" name="fecha_calibracion" required />
                </label>
                <label className="form-field">
                  <span>Próxima Calibración *</span>
                  <input type="date" name="proxima_calibracion" required />
                </label>
              </div>
              <label className="form-field" style={{ marginTop: 10 }}>
                <span>URL del Certificado PDF (Opcional)</span>
                <input name="certificado_url" placeholder="https://..." />
              </label>
              <footer className="record-dialog-footer" style={{ marginTop: 14 }}>
                <button type="button" className="button button-secondary" onClick={() => setModalOpen(false)}>
                  Cancelar
                </button>
                <button type="submit" className="button button-primary">
                  Guardar Patrón
                </button>
              </footer>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

// 4. Catálogo de Variables Metrológicas y Protocolos Preventivos
export function CatalogsModule({
  data,
  mode,
  query,
  onRefresh,
}: {
  data: DashboardData
  mode: 'variables' | 'rutinas'
  query: string
  onRefresh: () => void
}) {
  const [modalOpen, setModalOpen] = useState(false)
  const q = query.trim().toLowerCase()

  if (mode === 'variables') {
    const rows = data.variablesMetrologicas.rows.filter(
      v => !q || text(v, 'variable').toLowerCase().includes(q) || text(v, 'rango_calibracion').toLowerCase().includes(q),
    )

    async function handleAddVar(e: React.FormEvent<HTMLFormElement>) {
      e.preventDefault()
      const form = new FormData(e.currentTarget)
      const ptsRaw = String(form.get('puntos_calibracion') ?? '60, 100, 150')
      const pts = ptsRaw
        .split(/[,-\s]+/)
        .map(x => Number(x.trim()))
        .filter(x => Number.isFinite(x))
      await saveRecord('variablesMetrologicas', {
        variable: String(form.get('variable') ?? ''),
        unidad: String(form.get('unidad') ?? ''),
        rango_medicion: String(form.get('rango_medicion') ?? ''),
        rango_calibracion: String(form.get('rango_calibracion') ?? ''),
        mep: Number(form.get('mep') ?? 1.0),
        division_escala: Number(form.get('division_escala') ?? 0.1),
        puntos_calibracion: pts,
      })
      setModalOpen(false)
      onRefresh()
    }

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <section className="panel" style={{ padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 17 }}>Variables Metrológicas ({rows.length})</h2>
            <p style={{ margin: '3px 0 0', color: '#64748b', fontSize: 12.5 }}>
              Catálogo estandarizado de rangos de medición, rangos de calibración, Error Máximo Permitido (MEP), división de escala y puntos nominales.
            </p>
          </div>
          <button className="button button-primary" onClick={() => setModalOpen(true)}>
            <Plus size={15} /> Nueva Variable Metrológica
          </button>
        </section>

        <section className="panel records-panel">
          <div className="table-scroll">
            <table className="records-table">
              <thead>
                <tr>
                  <th>Variable</th>
                  <th>Rango de Medición</th>
                  <th>Rango de Calibración</th>
                  <th>MEP (±)</th>
                  <th>División de Escala</th>
                  <th>Puntos de Calibración</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(v => {
                  const pts = Array.isArray(v.puntos_calibracion) ? v.puntos_calibracion.join(' - ') : ''
                  return (
                    <tr key={text(v, 'id')}>
                      <td><strong>{text(v, 'variable')}</strong></td>
                      <td>{text(v, 'rango_medicion')}</td>
                      <td>{text(v, 'rango_calibracion')}</td>
                      <td><strong>{Number(v.mep).toFixed(2)}</strong></td>
                      <td>{Number(v.division_escala).toFixed(2)}</td>
                      <td>{pts}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </section>

        {modalOpen && (
          <div className="record-dialog-backdrop" role="dialog" aria-modal="true">
            <div className="record-dialog" style={{ maxWidth: 580, width: '95%' }}>
              <header className="record-dialog-header">
                <h2>Agregar Variable Metrológica</h2>
                <button type="button" className="icon-button" onClick={() => setModalOpen(false)}>
                  <X size={18} />
                </button>
              </header>
              <form onSubmit={handleAddVar} className="record-dialog-body">
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <label className="form-field">
                    <span>Variable (Equipo y Unidad) *</span>
                    <input name="variable" required placeholder="Ej. Bascula digital Kg" />
                  </label>
                  <label className="form-field">
                    <span>Unidad</span>
                    <input name="unidad" placeholder="Ej. Kg, mmHg, BPM..." />
                  </label>
                  <label className="form-field">
                    <span>Rango de Medición *</span>
                    <input name="rango_medicion" required placeholder="Ej. 0 a 180" />
                  </label>
                  <label className="form-field">
                    <span>Rango de Calibración *</span>
                    <input name="rango_calibracion" required placeholder="Ej. 20 a 150" />
                  </label>
                  <label className="form-field">
                    <span>MEP (Error Máximo Permitido) *</span>
                    <input type="number" step="0.01" name="mep" defaultValue={2.0} required />
                  </label>
                  <label className="form-field">
                    <span>División de Escala *</span>
                    <input type="number" step="0.01" name="division_escala" defaultValue={0.1} required />
                  </label>
                </div>
                <label className="form-field" style={{ marginTop: 10 }}>
                  <span>Puntos Nominales de Calibración (Separados por coma) *</span>
                  <input name="puntos_calibracion" defaultValue="60, 100, 150" required />
                </label>
                <footer className="record-dialog-footer" style={{ marginTop: 14 }}>
                  <button type="button" className="button button-secondary" onClick={() => setModalOpen(false)}>
                    Cancelar
                  </button>
                  <button type="submit" className="button button-primary">
                    Guardar Variable
                  </button>
                </footer>
              </form>
            </div>
          </div>
        )}
      </div>
    )
  }

  // Modo 'rutinas' (149 Protocolos Preventivos)
  const protRows = data.protocolosPreventivos.rows.filter(
    p => !q || text(p, 'texto_completo').toLowerCase().includes(q),
  )

  async function handleAddRutina(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const eq = String(form.get('equipo_tipo') ?? '').trim().toUpperCase()
    const rut = String(form.get('rutina') ?? '').trim()
    await saveRecord('protocolosPreventivos', {
      equipo_tipo: eq,
      rutina: rut,
      texto_completo: `${eq}: ${rut}`,
    })
    setModalOpen(false)
    onRefresh()
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <section className="panel" style={{ padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 17 }}>Rutinas y Protocolos de Mantenimiento Preventivo ({protRows.length})</h2>
          <p style={{ margin: '3px 0 0', color: '#64748b', fontSize: 12.5 }}>
            Protocolos técnicos estandarizados por familia de equipo biomédico utilizados al generar reportes de mantenimiento.
          </p>
        </div>
        <button className="button button-primary" onClick={() => setModalOpen(true)}>
          <Plus size={15} /> Nuevo Protocolo Preventivo
        </button>
      </section>

      <section className="panel records-panel">
        <div className="table-scroll">
          <table className="records-table">
            <thead>
              <tr>
                <th style={{ width: 240 }}>Familia / Tipo de Equipo</th>
                <th>Actividades de la Rutina Preventiva</th>
              </tr>
            </thead>
            <tbody>
              {protRows.map(p => (
                <tr key={text(p, 'id')}>
                  <td><strong>{text(p, 'equipo_tipo')}</strong></td>
                  <td style={{ whiteSpace: 'normal', lineHeight: 1.55 }}>{text(p, 'rutina')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {modalOpen && (
        <div className="record-dialog-backdrop" role="dialog" aria-modal="true">
          <div className="record-dialog" style={{ maxWidth: 600, width: '95%' }}>
            <header className="record-dialog-header">
              <h2>Agregar Protocolo de Mantenimiento Preventivo</h2>
              <button type="button" className="icon-button" onClick={() => setModalOpen(false)}>
                <X size={18} />
              </button>
            </header>
            <form onSubmit={handleAddRutina} className="record-dialog-body">
              <label className="form-field">
                <span>Nombre del Equipo / Familia *</span>
                <input name="equipo_tipo" required placeholder="Ej. DESFIBRILADOR" />
              </label>
              <label className="form-field" style={{ marginTop: 10 }}>
                <span>Actividades del Protocolo Preventivo *</span>
                <textarea
                  name="rutina"
                  rows={4}
                  required
                  placeholder="Prueba funcionamiento inicial, limpieza integral externa e interna, verificación de descarga..."
                />
              </label>
              <footer className="record-dialog-footer" style={{ marginTop: 14 }}>
                <button type="button" className="button button-secondary" onClick={() => setModalOpen(false)}>
                  Cancelar
                </button>
                <button type="submit" className="button button-primary">
                  Guardar Protocolo
                </button>
              </footer>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

// 5. Información Documentada y Plan de Actividades
export function DocumentsAndActivitiesModule({
  data,
  onRefresh,
}: {
  data: DashboardData
  onRefresh: () => void
}) {
  const [docModal, setDocModal] = useState(false)
  const [actModal, setActModal] = useState(false)
  const sedesList = extractSedesList(data)

  async function handleSaveDoc(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    await saveRecord('documentosBiomedicos', {
      tipo_documento: String(form.get('tipo_documento') ?? 'Política'),
      codigo: String(form.get('codigo') ?? ''),
      titulo: String(form.get('titulo') ?? ''),
      version: String(form.get('version') ?? '1.0'),
      fecha_aprobacion: String(form.get('fecha_aprobacion') ?? new Date().toISOString().slice(0, 10)),
      url_recuperacion: String(form.get('url_recuperacion') ?? ''),
    })
    setDocModal(false)
    onRefresh()
  }

  async function handleSaveAct(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    await saveRecord('planActividades', {
      sede: String(form.get('sede') ?? 'Principal'),
      vigencia: Number(form.get('vigencia') ?? 2026),
      programa: String(form.get('programa') ?? 'Tecnovigilancia y Mantenimiento'),
      actividad: String(form.get('actividad') ?? ''),
      objetivo: String(form.get('objetivo') ?? ''),
      responsable: String(form.get('responsable') ?? ''),
      recursos: String(form.get('recursos') ?? ''),
      fecha_programada: String(form.get('fecha_programada') ?? new Date().toISOString().slice(0, 10)),
      estado: String(form.get('estado') ?? 'Programada'),
    })
    setActModal(false)
    onRefresh()
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <section className="panel records-panel">
        <div className="records-toolbar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h2>Información Documentada · Políticas, Manuales y Anexos ({data.documentosBiomedicos.rows.length})</h2>
            <p>Control documental del proceso de Ingeniería Biomédica y Tecnovigilancia.</p>
          </div>
          <button className="button button-primary" onClick={() => setDocModal(true)}>
            <Plus size={15} /> Nuevo Documento
          </button>
        </div>
        <div className="table-scroll">
          <table className="records-table">
            <thead>
              <tr>
                <th>Código</th>
                <th>Tipo</th>
                <th>Título del Documento</th>
                <th>Versión</th>
                <th>Fecha Aprobación</th>
                <th>Recuperación</th>
              </tr>
            </thead>
            <tbody>
              {data.documentosBiomedicos.rows.map(d => (
                <tr key={text(d, 'id')}>
                  <td><strong>{text(d, 'codigo')}</strong></td>
                  <td>{text(d, 'tipo_documento')}</td>
                  <td><strong>{text(d, 'titulo')}</strong></td>
                  <td>v{text(d, 'version')}</td>
                  <td>{dateLabel(text(d, 'fecha_aprobacion'))}</td>
                  <td>
                    <a href={text(d, 'url_recuperacion')} target="_blank" rel="noreferrer" className="portal-link">
                      <ExternalLink size={13} /> Abrir Documento
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel records-panel">
        <div className="records-toolbar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h2>Plan de Actividades y Seguimiento Biomédico ({data.planActividades.rows.length})</h2>
            <p>Programación de capacitaciones, rondas de tecnovigilancia y auditorías internas por sede.</p>
          </div>
          <button className="button button-secondary" onClick={() => setActModal(true)}>
            <Plus size={15} /> Programar Actividad
          </button>
        </div>
        <div className="table-scroll">
          <table className="records-table">
            <thead>
              <tr>
                <th>Vigencia / Sede</th>
                <th>Programa</th>
                <th>Actividad</th>
                <th>Objetivo</th>
                <th>Responsable</th>
                <th>Fecha Programada</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {data.planActividades.rows.map(a => (
                <tr key={text(a, 'id')}>
                  <td>{text(a, 'vigencia')} · <strong>{text(a, 'sede')}</strong></td>
                  <td>{text(a, 'programa')}</td>
                  <td><strong>{text(a, 'actividad')}</strong></td>
                  <td>{text(a, 'objetivo')}</td>
                  <td>{text(a, 'responsable')}</td>
                  <td>{dateLabel(text(a, 'fecha_programada'))}</td>
                  <td>{text(a, 'estado')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!data.planActividades.rows.length && (
          <div className="empty-state">
            <ClipboardList size={24} />
            <strong>Sin actividades registradas en el plan anual</strong>
          </div>
        )}
      </section>

      {docModal && (
        <div className="record-dialog-backdrop" role="dialog" aria-modal="true">
          <div className="record-dialog" style={{ maxWidth: 560, width: '95%' }}>
            <header className="record-dialog-header">
              <h2>Registrar Documento Controlado</h2>
              <button type="button" className="icon-button" onClick={() => setDocModal(false)}>
                <X size={18} />
              </button>
            </header>
            <form onSubmit={handleSaveDoc} className="record-dialog-body">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <label className="form-field">
                  <span>Tipo de Documento *</span>
                  <select name="tipo_documento" defaultValue="Política">
                    <option value="Política">Política</option>
                    <option value="Manual">Manual</option>
                    <option value="Procedimiento">Procedimiento</option>
                    <option value="Formato">Formato</option>
                    <option value="Anexo">Anexo</option>
                  </select>
                </label>
                <label className="form-field">
                  <span>Código *</span>
                  <input name="codigo" required placeholder="Ej. IBM-A-03" />
                </label>
                <label className="form-field" style={{ gridColumn: 'span 2' }}>
                  <span>Título *</span>
                  <input name="titulo" required />
                </label>
                <label className="form-field">
                  <span>Versión *</span>
                  <input name="version" defaultValue="1.0" required />
                </label>
                <label className="form-field">
                  <span>Fecha de Aprobación *</span>
                  <input type="date" name="fecha_aprobacion" defaultValue={new Date().toISOString().slice(0, 10)} required />
                </label>
              </div>
              <label className="form-field" style={{ marginTop: 10 }}>
                <span>URL de Recuperación *</span>
                <input name="url_recuperacion" required placeholder="https://..." />
              </label>
              <footer className="record-dialog-footer" style={{ marginTop: 14 }}>
                <button type="button" className="button button-secondary" onClick={() => setDocModal(false)}>
                  Cancelar
                </button>
                <button type="submit" className="button button-primary">
                  Guardar Documento
                </button>
              </footer>
            </form>
          </div>
        </div>
      )}

      {actModal && (
        <div className="record-dialog-backdrop" role="dialog" aria-modal="true">
          <div className="record-dialog" style={{ maxWidth: 600, width: '95%' }}>
            <header className="record-dialog-header">
              <h2>Programar Actividad Biomédica</h2>
              <button type="button" className="icon-button" onClick={() => setActModal(false)}>
                <X size={18} />
              </button>
            </header>
            <form onSubmit={handleSaveAct} className="record-dialog-body">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <label className="form-field">
                  <span>Sede *</span>
                  <input
                    name="sede"
                    list="sedes-act-list"
                    placeholder="Sede"
                    required
                  />
                  <datalist id="sedes-act-list">
                    {sedesList.map(s => (
                      <option key={s} value={s} />
                    ))}
                  </datalist>
                </label>
                <label className="form-field">
                  <span>Programa *</span>
                  <input name="programa" defaultValue="Tecnovigilancia y Mantenimiento" required />
                </label>
                <label className="form-field" style={{ gridColumn: 'span 2' }}>
                  <span>Actividad *</span>
                  <input name="actividad" required placeholder="Ej. Capacitación manejo seguro de desfibriladores" />
                </label>
                <label className="form-field">
                  <span>Responsable *</span>
                  <input name="responsable" required placeholder="Ingeniería Biomédica" />
                </label>
                <label className="form-field">
                  <span>Fecha Programada *</span>
                  <input type="date" name="fecha_programada" defaultValue={new Date().toISOString().slice(0, 10)} required />
                </label>
              </div>
              <label className="form-field" style={{ marginTop: 10 }}>
                <span>Objetivo</span>
                <textarea name="objetivo" rows={2} />
              </label>
              <footer className="record-dialog-footer" style={{ marginTop: 14 }}>
                <button type="button" className="button button-secondary" onClick={() => setActModal(false)}>
                  Cancelar
                </button>
                <button type="submit" className="button button-primary">
                  Guardar Actividad
                </button>
              </footer>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

// 6. Personal Biomédico (Dividido en Área Operativa con Ficha Técnica y Soportes, y Otros Roles)
const BASE_TITULOS_SOPORTE_PERSONAL = [
  'Hoja de Vida',
  'Contrato',
  'Registro INVIMA',
  'Diploma / Acta de Grado',
  'Tarjeta Profesional',
  'Certificado ISO 17025 Metrología',
  'Certificado Resolución 3100',
  'Capacitación Biomédica',
] as const

export function StaffUsersModule({
  data,
  user,
  query = '',
  onRefresh,
  onNavigateToRoles,
}: {
  data: DashboardData
  user: Profile
  query?: string
  onRefresh?: () => void
  onNavigateToRoles?: () => void
}) {
  const [selectedOperativo, setSelectedOperativo] = useState<DataRow | null>(null)
  const [uploadModalOpen, setUploadModalOpen] = useState(false)
  const [modoTitulo, setModoTitulo] = useState<'lista' | 'nuevo'>('lista')
  const [tituloSeleccionado, setTituloSeleccionado] = useState<string>('Hoja de Vida')
  const [nuevoTitulo, setNuevoTitulo] = useState('')
  const [fechaEmision, setFechaEmision] = useState(() => new Date().toISOString().slice(0, 10))
  const [fechaVencimiento, setFechaVencimiento] = useState('')
  const [archivoPdf, setArchivoPdf] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState('')
  const [uploadMsg, setUploadMsg] = useState('')

  const canManageRoles =
    String(user.correo || '').trim().toLowerCase() === 'jonathan@metrumsas.com' && user.rol === 'ti'

  const q = query.trim().toLowerCase()
  const allPerfiles = data.perfiles.rows.filter(p => {
    if (!q) return true
    return [
      text(p, 'identificacion'),
      text(p, 'nombre_completo'),
      text(p, 'correo'),
      text(p, 'registro_invima'),
      text(p, 'cargo'),
    ].some(v => v.toLowerCase().includes(q))
  })

  // Separación en 2 secciones: 1) Área Operativa Biomédica y 2) Otros Roles (TI / Dirección)
  const personalOperativo = allPerfiles.filter(p => text(p, 'rol') === 'operativa')
  const otrosRoles = allPerfiles.filter(p => text(p, 'rol') !== 'operativa')

  // Lista desplegable de títulos alimentada con las opciones base + todos los títulos que los usuarios hayan agregado en otros registros
  const titulosDinamicos = Array.from(
    new Set([
      ...BASE_TITULOS_SOPORTE_PERSONAL,
      ...data.perfilesAnexos.rows.map(a => text(a, 'titulo').trim()).filter(Boolean),
    ]),
  )

  const soportesDelSeleccionado = selectedOperativo
    ? data.perfilesAnexos.rows.filter(
        a =>
          text(a, 'perfil_id') === text(selectedOperativo, 'id') ||
          (text(selectedOperativo, 'identificacion') &&
            text(a, 'identificacion') === text(selectedOperativo, 'identificacion')),
      )
    : []

  async function handleSubirSoporte(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!selectedOperativo) return
    setUploadError('')
    setUploadMsg('')

    const tituloFinal =
      modoTitulo === 'nuevo' ? nuevoTitulo.trim() : tituloSeleccionado.trim()
    if (!tituloFinal) {
      setUploadError('Selecciona o escribe el título del soporte documental.')
      return
    }
    if (!archivoPdf) {
      setUploadError('Selecciona el archivo en formato PDF para cargar el soporte.')
      return
    }
    if (!fechaEmision) {
      setUploadError('Ingresa la fecha de emisión del soporte.')
      return
    }

    setUploading(true)
    try {
      const profId = text(selectedOperativo, 'id')
      const publicUrl = await uploadBiomedicoFile(`personal_soportes/${profId}`, archivoPdf)
      await saveRecord('perfilesAnexos', {
        perfil_id: profId,
        identificacion: text(selectedOperativo, 'identificacion') || 'Pendiente',
        nombre_profesional: text(selectedOperativo, 'nombre_completo') || text(selectedOperativo, 'correo'),
        titulo: tituloFinal,
        soporte_url: publicUrl,
        fecha_emision: fechaEmision,
        fecha_vencimiento: fechaVencimiento || null,
      })
      setArchivoPdf(null)
      setNuevoTitulo('')
      setModoTitulo('lista')
      setTituloSeleccionado(tituloFinal)
      setFechaVencimiento('')
      setUploadModalOpen(false)
      setUploadMsg(`Soporte "${tituloFinal}" cargado correctamente en la Ficha Técnica.`)
      onRefresh?.()
    } catch (err) {
      setUploadError(errorMessage(err))
    } finally {
      setUploading(false)
    }
  }

  async function handleEliminarSoporte(anexo: DataRow) {
    if (!window.confirm(`¿Eliminar el soporte "${text(anexo, 'titulo')}"?`)) return
    try {
      await deleteRecord('perfilesAnexos', text(anexo, 'id'))
      onRefresh?.()
    } catch (err) {
      alert(errorMessage(err))
    }
  }

  const today = new Date().toISOString().slice(0, 10)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <section
        className="panel"
        style={{
          padding: '18px 22px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <div>
          <h2 style={{ margin: 0, fontSize: 17, color: '#007DFC', fontWeight: 800 }}>
            Directorio de Personal Biomédico y Tecnológico
          </h2>
          <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: 12.5 }}>
            Administración de Ficha Técnica y soportes documentales exclusivos del área operativa biomédica, y directorio de demás roles.
          </p>
        </div>
        {canManageRoles && onNavigateToRoles && (
          <button className="button button-primary" onClick={onNavigateToRoles}>
            <ShieldCheck size={15} /> Administrar Usuarios y Roles
          </button>
        )}
      </section>

      {/* SECCIÓN 1: ÁREA OPERATIVA · PERSONAL BIOMÉDICO (CON FICHA TÉCNICA Y SOPORTES DOCUMENTALES) */}
      <section className="panel records-panel">
        <div
          className="records-toolbar"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderBottom: '1px solid #e2e8f0',
            padding: '16px 20px',
          }}
        >
          <div>
            <span
              style={{
                fontSize: 10.5,
                fontWeight: 800,
                color: '#1089FE',
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
              }}
            >
              SECCIÓN 1 · EXCLUSIVO INGENIERÍA BIOMÉDICA
            </span>
            <h2 style={{ margin: '2px 0 0', fontSize: 16, color: '#0A2540', fontWeight: 800 }}>
              Área Operativa · Personal Biomédico ({personalOperativo.length})
            </h2>
            <p style={{ margin: '2px 0 0', fontSize: 12, color: '#64748b' }}>
              Haz clic en el botón <strong>Ficha Técnica</strong> de cada profesional para consultar sus datos y administrar sus soportes documentales en PDF.
            </p>
          </div>
        </div>

        <div className="table-scroll">
          <table className="records-table">
            <thead>
              <tr>
                <th>Identificación</th>
                <th>Nombre Completo</th>
                <th>Registro INVIMA</th>
                <th>Correo Institucional</th>
                <th>Teléfono</th>
                <th>Cargo</th>
                <th>Soportes</th>
                <th>Estado Registro</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {personalOperativo.map(p => {
                const profId = text(p, 'id')
                const completo = Boolean(p.perfil_completo) || Boolean(text(p, 'identificacion'))
                const countSoportes = data.perfilesAnexos.rows.filter(
                  a =>
                    text(a, 'perfil_id') === profId ||
                    (text(p, 'identificacion') && text(a, 'identificacion') === text(p, 'identificacion')),
                ).length

                return (
                  <tr
                    key={profId}
                    style={{ cursor: 'pointer' }}
                    onClick={() => {
                      setUploadError('')
                      setUploadMsg('')
                      setSelectedOperativo(p)
                    }}
                  >
                    <td>
                      <strong>{text(p, 'identificacion') || 'Pendiente'}</strong>
                    </td>
                    <td>
                      <strong>{text(p, 'nombre_completo')}</strong>
                    </td>
                    <td>
                      <span
                        style={{
                          padding: '3px 9px',
                          borderRadius: 6,
                          background: '#EBFEFF',
                          color: '#007DFC',
                          fontWeight: 700,
                          fontSize: 11.5,
                        }}
                      >
                        {text(p, 'registro_invima') || 'Pendiente'}
                      </span>
                    </td>
                    <td>{text(p, 'correo')}</td>
                    <td>{text(p, 'telefono') || 'Sin registrar'}</td>
                    <td>{text(p, 'cargo') || 'Ingeniería Biomédica'}</td>
                    <td>
                      <span
                        style={{
                          padding: '3px 9px',
                          borderRadius: 99,
                          fontSize: 11,
                          fontWeight: 700,
                          background: countSoportes > 0 ? '#EBFEFF' : '#F1F5F9',
                          color: countSoportes > 0 ? '#007DFC' : '#64748B',
                        }}
                      >
                        {countSoportes} {countSoportes === 1 ? 'soporte' : 'soportes'}
                      </span>
                    </td>
                    <td>
                      <span
                        style={{
                          padding: '3px 9px',
                          borderRadius: 99,
                          fontSize: 11,
                          fontWeight: 700,
                          background: completo ? '#DCFCE7' : '#FEF3C7',
                          color: completo ? '#15803D' : '#B45309',
                        }}
                      >
                        {completo ? 'Datos Completos' : 'Invitación Enviada'}
                      </span>
                    </td>
                    <td onClick={e => e.stopPropagation()}>
                      <button
                        type="button"
                        className="button button-primary"
                        style={{ minHeight: 32, padding: '4px 14px', fontSize: 12 }}
                        onClick={() => {
                          setUploadError('')
                          setUploadMsg('')
                          setSelectedOperativo(p)
                        }}
                      >
                        <FileText size={14} /> Ficha Técnica
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        {!personalOperativo.length && (
          <div className="empty-state" style={{ minHeight: 140 }}>
            <strong>No hay personal registrado en el Área Operativa Biomédica</strong>
          </div>
        )}
      </section>

      {/* SECCIÓN 2: DEMÁS ROLES · DIRECCIÓN, ADMINISTRACIÓN Y TI */}
      <section className="panel records-panel">
        <div
          className="records-toolbar"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderBottom: '1px solid #e2e8f0',
            padding: '16px 20px',
          }}
        >
          <div>
            <span
              style={{
                fontSize: 10.5,
                fontWeight: 800,
                color: '#5651A3',
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
              }}
            >
              SECCIÓN 2 · DIRECCIÓN, CALIDAD Y TI
            </span>
            <h2 style={{ margin: '2px 0 0', fontSize: 16, color: '#0A2540', fontWeight: 800 }}>
              Otros Roles · Personal Administrativo y TI ({otrosRoles.length})
            </h2>
            <p style={{ margin: '2px 0 0', fontSize: 12, color: '#64748b' }}>
              Personal con rol administrativo o de gestión tecnológica en la institución.
            </p>
          </div>
        </div>

        <div className="table-scroll">
          <table className="records-table">
            <thead>
              <tr>
                <th>Identificación</th>
                <th>Nombre Completo</th>
                <th>Correo Institucional</th>
                <th>Teléfono</th>
                <th>Cargo</th>
                <th>Rol Asignado</th>
                <th>Estado Registro</th>
              </tr>
            </thead>
            <tbody>
              {otrosRoles.map(p => {
                const completo = Boolean(p.perfil_completo) || Boolean(text(p, 'identificacion'))
                return (
                  <tr key={text(p, 'id')}>
                    <td>
                      <strong>{text(p, 'identificacion') || 'Pendiente'}</strong>
                    </td>
                    <td>
                      <strong>{text(p, 'nombre_completo')}</strong>
                    </td>
                    <td>{text(p, 'correo')}</td>
                    <td>{text(p, 'telefono') || 'Sin registrar'}</td>
                    <td>{text(p, 'cargo') || 'TI / Administración'}</td>
                    <td>
                      <span
                        style={{
                          padding: '3px 9px',
                          borderRadius: 99,
                          fontSize: 11,
                          fontWeight: 700,
                          background: '#EDE9FE',
                          color: '#6D28D9',
                        }}
                      >
                        TI (Administrador)
                      </span>
                    </td>
                    <td>
                      <span
                        style={{
                          padding: '3px 9px',
                          borderRadius: 99,
                          fontSize: 11,
                          fontWeight: 700,
                          background: completo ? '#DCFCE7' : '#FEF3C7',
                          color: completo ? '#15803D' : '#B45309',
                        }}
                      >
                        {completo ? 'Datos Completos' : 'Invitación Enviada'}
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        {!otrosRoles.length && (
          <div className="empty-state" style={{ minHeight: 130 }}>
            <strong>No hay personal registrado en otros roles</strong>
          </div>
        )}
      </section>

      {/* MODAL DE FICHA TÉCNICA DEL PERSONAL OPERATIVO BIOMÉDICO Y CARGA DE SOPORTES DOCUMENTALES */}
      {selectedOperativo && (
        <div className="record-dialog-backdrop" role="dialog" aria-modal="true">
          <div className="record-dialog" style={{ maxWidth: 920, width: '96%' }}>
            <header className="record-dialog-header">
              <div>
                <span
                  style={{
                    fontSize: 10.5,
                    fontWeight: 800,
                    color: '#007DFC',
                    letterSpacing: '0.08em',
                    textTransform: 'uppercase',
                  }}
                >
                  FICHA TÉCNICA DE PERSONAL BIOMÉDICO · ÁREA OPERATIVA
                </span>
                <h2 style={{ marginTop: 2 }}>
                  {text(selectedOperativo, 'nombre_completo')} ·{' '}
                  <span style={{ color: '#1089FE' }}>
                    {text(selectedOperativo, 'registro_invima') || 'INVIMA Pendiente'}
                  </span>
                </h2>
                <p>
                  Identificación: <strong>{text(selectedOperativo, 'identificacion') || 'Pendiente'}</strong> · Cargo:{' '}
                  <strong>{text(selectedOperativo, 'cargo') || 'Ingeniería Biomédica'}</strong>
                </p>
              </div>
              <button
                type="button"
                className="icon-button"
                onClick={() => setSelectedOperativo(null)}
              >
                <X size={18} />
              </button>
            </header>

            <div
              className="record-dialog-body"
              style={{
                maxHeight: '80vh',
                overflowY: 'auto',
                display: 'flex',
                flexDirection: 'column',
                gap: 18,
              }}
            >
              {/* Resumen de Datos del Profesional Biomédico + Firma */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: text(selectedOperativo, 'firma_data_url') ? '1fr 220px' : '1fr',
                  gap: 16,
                  padding: 16,
                  borderRadius: 12,
                  background: '#F8FAFC',
                  border: '1px solid #E2E8F0',
                  alignItems: 'center',
                }}
              >
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
                  <div>
                    <div style={{ fontSize: 11, color: '#64748B', fontWeight: 600 }}>NOMBRE COMPLETO</div>
                    <strong style={{ fontSize: 13.5, color: '#0A2540' }}>
                      {text(selectedOperativo, 'nombre_completo')}
                    </strong>
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: '#64748B', fontWeight: 600 }}>N.º IDENTIFICACIÓN</div>
                    <strong style={{ fontSize: 13.5, color: '#0A2540' }}>
                      {text(selectedOperativo, 'identificacion') || 'Pendiente de registro'}
                    </strong>
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: '#64748B', fontWeight: 600 }}>REGISTRO INVIMA (RH)</div>
                    <strong style={{ fontSize: 13.5, color: '#007DFC' }}>
                      {text(selectedOperativo, 'registro_invima') || 'Pendiente'}
                    </strong>
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: '#64748B', fontWeight: 600 }}>CORREO INSTITUCIONAL</div>
                    <strong style={{ fontSize: 13, color: '#1E293B' }}>
                      {text(selectedOperativo, 'correo')}
                    </strong>
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: '#64748B', fontWeight: 600 }}>TELÉFONO CELULAR</div>
                    <strong style={{ fontSize: 13, color: '#1E293B' }}>
                      {text(selectedOperativo, 'telefono') || 'Sin registrar'}
                    </strong>
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: '#64748B', fontWeight: 600 }}>CARGO / ÁREA</div>
                    <strong style={{ fontSize: 13, color: '#1E293B' }}>
                      {text(selectedOperativo, 'cargo') || 'Ingeniería Biomédica'} · Operativa
                    </strong>
                  </div>
                </div>

                {text(selectedOperativo, 'firma_data_url') && (
                  <div
                    style={{
                      padding: 10,
                      borderRadius: 10,
                      background: '#FFFFFF',
                      border: '1px solid #CBD5E1',
                      textAlign: 'center',
                    }}
                  >
                    <div style={{ fontSize: 10.5, fontWeight: 700, color: '#64748B', marginBottom: 4 }}>
                      FIRMA DIGITAL REGISTRADA
                    </div>
                    <img
                      src={text(selectedOperativo, 'firma_data_url')}
                      alt="Firma profesional"
                      style={{ maxHeight: 64, maxWidth: '100%', objectFit: 'contain', margin: '0 auto' }}
                    />
                  </div>
                )}
              </div>

              {uploadMsg && <div className="portal-success">{uploadMsg}</div>}

              {/* Listado de Soportes Documentales del Profesional (Directamente debajo de la sección 1 de datos) */}
              <div
                style={{
                  padding: 16,
                  borderRadius: 12,
                  background: '#FFFFFF',
                  border: '1px solid #E2E8F0',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 10,
                    marginBottom: 12,
                  }}
                >
                  <h3 style={{ margin: 0, fontSize: 14.5, color: '#0A2540', fontWeight: 800 }}>
                    Soportes Documentales Registrados ({soportesDelSeleccionado.length})
                  </h3>
                  <button
                    type="button"
                    className="button button-primary"
                    style={{ minHeight: 34, padding: '4px 16px', fontSize: 12 }}
                    onClick={() => {
                      setUploadError('')
                      setUploadModalOpen(true)
                    }}
                  >
                    <Upload size={14} /> Cargar Nuevo Soporte Documental (PDF)
                  </button>
                </div>

                {soportesDelSeleccionado.length === 0 ? (
                  <p style={{ margin: 0, fontSize: 12.5, color: '#64748B' }}>
                    Este profesional aún no tiene soportes documentales cargados en su Ficha Técnica.
                  </p>
                ) : (
                  <div className="table-scroll">
                    <table className="records-table">
                      <thead>
                        <tr>
                          <th>Título del Soporte</th>
                          <th>Fecha de Emisión</th>
                          <th>Fecha de Vencimiento</th>
                          <th>Vigencia</th>
                          <th>Archivo PDF</th>
                        </tr>
                      </thead>
                      <tbody>
                        {soportesDelSeleccionado.map(anx => {
                          const venc = text(anx, 'fecha_vencimiento')
                          const isExpired = Boolean(venc && venc < today)
                          return (
                            <tr key={text(anx, 'id')}>
                              <td>
                                <strong>{text(anx, 'titulo')}</strong>
                              </td>
                              <td>{dateLabel(text(anx, 'fecha_emision') || text(anx, 'creado_en').slice(0, 10))}</td>
                              <td>{venc ? dateLabel(venc) : 'No aplica / Permanente'}</td>
                              <td>
                                <span
                                  style={{
                                    padding: '3px 9px',
                                    borderRadius: 99,
                                    fontSize: 11,
                                    fontWeight: 700,
                                    background: !venc
                                      ? '#EBFEFF'
                                      : isExpired
                                        ? '#FEE2E2'
                                        : '#DCFCE7',
                                    color: !venc
                                      ? '#007DFC'
                                      : isExpired
                                        ? '#B91C1C'
                                        : '#15803D',
                                  }}
                                >
                                  {!venc ? 'Permanente' : isExpired ? 'Vencido' : 'Vigente'}
                                </span>
                              </td>
                              <td>
                                <div style={{ display: 'flex', gap: 6 }}>
                                  <a
                                    href={text(anx, 'soporte_url')}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="button button-secondary"
                                    style={{
                                      minHeight: 28,
                                      padding: '3px 10px',
                                      fontSize: 11.5,
                                      textDecoration: 'none',
                                    }}
                                  >
                                    <ExternalLink size={13} /> Ver PDF
                                  </a>
                                  <button
                                    type="button"
                                    className="button button-secondary"
                                    style={{ minHeight: 28, padding: '3px 8px', color: '#B91C1C' }}
                                    onClick={() => void handleEliminarSoporte(anx)}
                                  >
                                    <Trash2 size={13} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VENTANA EMERGENTE DE CARGUE DE SOPORTE DOCUMENTAL (CON EL MISMO DISEÑO Y CAMPOS) */}
      {selectedOperativo && uploadModalOpen && (
        <div className="record-dialog-backdrop" role="dialog" aria-modal="true" style={{ zIndex: 70 }}>
          <div className="record-dialog" style={{ maxWidth: 820, width: '95%' }}>
            <header className="record-dialog-header">
              <div>
                <h2>Cargar Nuevo Soporte Documental (PDF)</h2>
                <p>
                  Profesional: <strong>{text(selectedOperativo, 'nombre_completo')}</strong> · Contrato, Hoja de Vida,
                  Registro INVIMA, Certificados Metrológicos, Capacitaciones o Diplomas.
                </p>
              </div>
              <button
                type="button"
                className="icon-button"
                onClick={() => setUploadModalOpen(false)}
              >
                <X size={18} />
              </button>
            </header>

            <div className="record-dialog-body">
              <form
                onSubmit={handleSubirSoporte}
                style={{
                  padding: 18,
                  borderRadius: 14,
                  background: '#EBFEFF',
                  border: '1px solid #13D3F788',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
                  <div>
                    <h3 style={{ margin: 0, fontSize: 14.5, color: '#0A2540', fontWeight: 800 }}>
                      Cargar Nuevo Soporte Documental (PDF)
                    </h3>
                    <p style={{ margin: '2px 0 0', fontSize: 12, color: '#003333' }}>
                      Contrato, Hoja de Vida, Registro INVIMA, Certificados Metrológicos, Capacitaciones o Diplomas.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="button button-secondary"
                    style={{ minHeight: 30, padding: '3px 12px', fontSize: 11.5 }}
                    onClick={() =>
                      setModoTitulo(m => (m === 'lista' ? 'nuevo' : 'lista'))
                    }
                  >
                    <Plus size={13} />{' '}
                    {modoTitulo === 'lista'
                      ? 'Agregar nuevo título a la lista'
                      : 'Seleccionar de la lista existente'}
                  </button>
                </div>

                {uploadError && <div className="portal-error">{uploadError}</div>}

                <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 1fr 1fr 1.2fr', gap: 12, alignItems: 'end' }}>
                  {modoTitulo === 'lista' ? (
                    <label className="form-field" style={{ margin: 0 }}>
                      <span>Título del Soporte *</span>
                      <select
                        value={tituloSeleccionado}
                        onChange={e => {
                          if (e.target.value === '__NUEVO__') {
                            setModoTitulo('nuevo')
                          } else {
                            setTituloSeleccionado(e.target.value)
                          }
                        }}
                      >
                        {titulosDinamicos.map(t => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                        <option value="__NUEVO__">+ Escribir un nuevo título...</option>
                      </select>
                    </label>
                  ) : (
                    <label className="form-field" style={{ margin: 0 }}>
                      <span>Nuevo Título (Se guardará en la lista) *</span>
                      <input
                        value={nuevoTitulo}
                        onChange={e => setNuevoTitulo(e.target.value)}
                        placeholder="Ej. Curso Protección Radiológica..."
                        required
                      />
                    </label>
                  )}

                  <label className="form-field" style={{ margin: 0 }}>
                    <span>Fecha de Emisión *</span>
                    <input
                      type="date"
                      value={fechaEmision}
                      onChange={e => setFechaEmision(e.target.value)}
                      required
                    />
                  </label>

                  <label className="form-field" style={{ margin: 0 }}>
                    <span>Fecha Vencimiento (Opcional)</span>
                    <input
                      type="date"
                      value={fechaVencimiento}
                      onChange={e => setFechaVencimiento(e.target.value)}
                    />
                  </label>

                  <label className="form-field" style={{ margin: 0 }}>
                    <span>Soporte en PDF *</span>
                    <input
                      type="file"
                      accept=".pdf,application/pdf"
                      onChange={e => setArchivoPdf(e.target.files?.[0] ?? null)}
                      style={{ padding: '6px 8px', background: '#FFFFFF' }}
                      required
                    />
                  </label>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 14 }}>
                  <button
                    type="button"
                    className="button button-secondary"
                    onClick={() => setUploadModalOpen(false)}
                  >
                    Cancelar
                  </button>
                  <button type="submit" className="button button-primary" disabled={uploading}>
                    <Upload size={14} />{' '}
                    {uploading ? 'Cargando soporte PDF…' : 'Guardar Soporte en Ficha Técnica'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// 7. Gestión Exclusiva de Usuarios y Roles (SOLO VISIBLE Y ACCESIBLE PARA jonathan@metrumsas.com)
export function ExclusiveUserRolesModule({
  data,
  user,
  onRefresh,
}: {
  data: DashboardData
  user: Profile
  onRefresh: () => void
}) {
  const [modalOpen, setModalOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')

  const isAuthorizedSuperAdmin =
    String(user.correo || '').trim().toLowerCase() === 'jonathan@metrumsas.com' && user.rol === 'ti'

  if (!isAuthorizedSuperAdmin) {
    return (
      <section className="panel" style={{ padding: 28, textAlign: 'center' }}>
        <ShieldCheck size={34} color="#EF4444" style={{ margin: '0 auto 10px' }} />
        <h2 style={{ margin: 0, fontSize: 18 }}>Acceso Exclusivo Restringido</h2>
        <p style={{ color: '#64748b', marginTop: 6 }}>
          Únicamente el administrador principal (<strong>jonathan@metrumsas.com</strong>) tiene autorización para
          visualizar y gestionar la creación de usuarios y asignación de roles.
        </p>
      </section>
    )
  }

  async function handleInviteUser(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    setBusy(true)
    setMsg('')
    setErr('')
    try {
      const nombre = String(form.get('nombre_completo') ?? '').trim()
      const correo = String(form.get('correo') ?? '').trim().toLowerCase()
      const rol = String(form.get('rol') ?? 'operativa') === 'ti' ? 'ti' : 'operativa'

      if (supabase) {
        await portalRequest({
          action: 'invite-user',
          nombre_completo: nombre,
          correo,
          rol,
        })
      } else {
        await saveRecord('perfiles', {
          nombre_completo: nombre,
          correo,
          rol,
          cargo: rol === 'ti' ? 'TI' : 'Ingeniería Biomédica',
          registro_invima: 'Pendiente de registro',
          perfil_completo: false,
          bloqueado: false,
          intentos_fallidos: 0,
        })
      }

      setMsg(
        `Solicitud de creación enviada a ${correo}. El usuario recibirá un correo corporativo para completar sus datos profesionales (Identificación, Teléfono, INVIMA, Firma) y asignar su contraseña.`,
      )
      setModalOpen(false)
      onRefresh()
    } catch (error) {
      setErr(errorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  async function handleRoleChange(target: DataRow, nuevoRol: 'ti' | 'operativa') {
    const correo = text(target, 'correo').toLowerCase()
    if (correo === 'jonathan@metrumsas.com') return
    setBusy(true)
    setMsg('')
    setErr('')
    try {
      if (supabase) {
        await portalRequest({ action: 'change-role', userId: text(target, 'id'), rol: nuevoRol })
      } else {
        await saveRecord('perfiles', { rol: nuevoRol }, text(target, 'id'))
      }
      setMsg(`Rol actualizado para ${correo}.`)
      onRefresh()
    } catch (error) {
      setErr(errorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  async function handleToggleBlock(target: DataRow) {
    const correo = text(target, 'correo').toLowerCase()
    if (correo === 'jonathan@metrumsas.com') return
    const currentlyBlocked = Boolean(target.bloqueado)
    setBusy(true)
    setMsg('')
    setErr('')
    try {
      if (supabase) {
        await portalRequest({
          action: 'set-access',
          userId: text(target, 'id'),
          blocked: !currentlyBlocked,
        })
      } else {
        await saveRecord(
          'perfiles',
          {
            bloqueado: !currentlyBlocked,
            motivo_bloqueo: !currentlyBlocked ? 'administrador' : null,
            intentos_fallidos: !currentlyBlocked ? 3 : 0,
          },
          text(target, 'id'),
        )
      }
      setMsg(
        !currentlyBlocked
          ? `Acceso suspendido para ${correo}.`
          : `Cuenta desbloqueada y habilitada para ${correo}.`,
      )
      onRefresh()
    } catch (error) {
      setErr(errorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  async function handleResendInvite(target: DataRow) {
    const correo = text(target, 'correo')
    setBusy(true)
    setMsg('')
    setErr('')
    try {
      if (supabase) {
        await portalRequest({ action: 'resend-invite', userId: text(target, 'id') })
      }
      setMsg(`Correo de invitación y registro reenviado a ${correo}.`)
    } catch (error) {
      setErr(errorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <section
        className="panel"
        style={{
          padding: '20px 24px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
          borderLeft: '4px solid #1089FE',
        }}
      >
        <div>
          <span
            style={{
              fontSize: 10.5,
              fontWeight: 800,
              color: '#007DFC',
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
            }}
          >
            ADMINISTRACIÓN EXCLUSIVA · JONATHAN@METRUMSAS.COM
          </span>
          <h2 style={{ margin: '4px 0 0', fontSize: 18, color: '#0A2540', fontWeight: 900 }}>
            Creación de Usuarios, Invitaciones por Correo y Asignación de Roles
          </h2>
          <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: 12.5 }}>
            Crea solicitudes mediante nombre, correo y rol. El usuario recibirá un correo corporativo donde deberá completar sus datos y asignar su contraseña; esos datos alimentarán automáticamente el módulo de Personal.
          </p>
        </div>
        <button className="button button-primary" onClick={() => setModalOpen(true)}>
          <Plus size={15} /> Nueva Solicitud de Usuario
        </button>
      </section>

      {msg && <div className="portal-success">{msg}</div>}
      {err && <div className="portal-error">{err}</div>}

      <section className="panel records-panel">
        <div className="table-scroll">
          <table className="records-table">
            <thead>
              <tr>
                <th>Nombre / Correo</th>
                <th>Rol Asignado</th>
                <th>Estado de Cuenta</th>
                <th>Intentos Fallidos</th>
                <th>Acciones de Seguridad</th>
              </tr>
            </thead>
            <tbody>
              {data.perfiles.rows.map(p => {
                const correo = text(p, 'correo').toLowerCase()
                const isRoot = correo === 'jonathan@metrumsas.com'
                const blocked = Boolean(p.bloqueado)
                const attempts = Number(p.intentos_fallidos ?? 0)
                const completo = Boolean(p.perfil_completo) || isRoot

                return (
                  <tr key={text(p, 'id')}>
                    <td>
                      <strong>{text(p, 'nombre_completo') || 'Sin nombre'}</strong>
                      <div style={{ fontSize: 11.5, color: '#64748b' }}>{text(p, 'correo')}</div>
                    </td>
                    <td>
                      {isRoot ? (
                        <span
                          style={{
                            padding: '4px 10px',
                            borderRadius: 99,
                            fontSize: 11.5,
                            fontWeight: 800,
                            background: '#EBFEFF',
                            color: '#007DFC',
                            border: '1px solid #13D3F7',
                          }}
                        >
                          Superadministrador (TI)
                        </span>
                      ) : (
                        <select
                          value={text(p, 'rol') || 'operativa'}
                          disabled={busy}
                          onChange={e =>
                            void handleRoleChange(p, e.target.value === 'ti' ? 'ti' : 'operativa')
                          }
                          style={{
                            padding: '5px 10px',
                            borderRadius: 8,
                            border: '1px solid #cbd5e1',
                            fontWeight: 700,
                            fontSize: 12,
                          }}
                        >
                          <option value="operativa">Operativa (Ingeniería Biomédica)</option>
                          <option value="ti">TI (Administrador)</option>
                        </select>
                      )}
                    </td>
                    <td>
                      <span
                        style={{
                          padding: '3px 10px',
                          borderRadius: 99,
                          fontSize: 11,
                          fontWeight: 700,
                          background: blocked
                            ? '#FEE2E2'
                            : completo
                              ? '#DCFCE7'
                              : '#FEF3C7',
                          color: blocked
                            ? '#B91C1C'
                            : completo
                              ? '#15803D'
                              : '#B45309',
                        }}
                      >
                        {blocked
                          ? text(p, 'motivo_bloqueo') === 'intentos_fallidos'
                            ? 'Bloqueado (3 intentos fallidos)'
                            : 'Suspendido'
                          : completo
                            ? 'Activo'
                            : 'Pendiente completar correo'}
                      </span>
                    </td>
                    <td>
                      <strong style={{ color: attempts >= 3 ? '#B91C1C' : '#334155' }}>
                        {attempts} / 3
                      </strong>
                    </td>
                    <td>
                      {isRoot ? (
                        <span style={{ fontSize: 11.5, color: '#64748b', fontWeight: 600 }}>
                          Cuenta principal protegida
                        </span>
                      ) : (
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          {!completo && (
                            <button
                              type="button"
                              className="button button-secondary"
                              style={{ minHeight: 28, padding: '3px 10px', fontSize: 11.5 }}
                              disabled={busy}
                              onClick={() => void handleResendInvite(p)}
                            >
                              Reenviar correo
                            </button>
                          )}
                          <button
                            type="button"
                            className="button button-secondary"
                            style={{
                              minHeight: 28,
                              padding: '3px 10px',
                              fontSize: 11.5,
                              color: blocked ? '#15803D' : '#B91C1C',
                            }}
                            disabled={busy}
                            onClick={() => void handleToggleBlock(p)}
                          >
                            {blocked ? 'Desbloquear / Habilitar' : 'Suspender acceso'}
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>

      {modalOpen && (
        <div className="record-dialog-backdrop" role="dialog" aria-modal="true">
          <div className="record-dialog" style={{ maxWidth: 540, width: '95%' }}>
            <header className="record-dialog-header">
              <div>
                <h2>Crear Solicitud de Usuario e Invitación por Correo</h2>
                <p>
                  El usuario recibirá un correo corporativo para completar sus datos profesionales y crear su contraseña.
                </p>
              </div>
              <button type="button" className="icon-button" onClick={() => setModalOpen(false)}>
                <X size={18} />
              </button>
            </header>
            <form onSubmit={handleInviteUser} className="record-dialog-body">
              <label className="form-field">
                <span>Nombre y Apellidos *</span>
                <input
                  name="nombre_completo"
                  required
                  minLength={3}
                  placeholder="Ej. Luisa Fernanda Tarazona"
                />
              </label>
              <label className="form-field">
                <span>Correo Electrónico Institucional *</span>
                <input
                  type="email"
                  name="correo"
                  required
                  placeholder="usuario@metrumsas.com"
                />
              </label>
              <label className="form-field">
                <span>Rol a Asignar *</span>
                <select name="rol" defaultValue="operativa">
                  <option value="operativa">Operativa (Ingeniería Biomédica)</option>
                  <option value="ti">TI (Administrador)</option>
                </select>
              </label>
              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: 10,
                  background: '#EBFEFF',
                  border: '1px solid #13D3F766',
                  fontSize: 12,
                  color: '#003333',
                  lineHeight: 1.55,
                }}
              >
                Al enviar esta solicitud, el sistema enviará un correo con la imagen corporativa de{' '}
                <strong>González Flórez · Radiología Especializada</strong> al usuario para que proporcione su Cédula,
                Teléfono, Cargo, Registro INVIMA, Firma Digital y Contraseña.
              </div>
              <footer className="record-dialog-footer" style={{ marginTop: 16 }}>
                <button type="button" className="button button-secondary" onClick={() => setModalOpen(false)}>
                  Cancelar
                </button>
                <button type="submit" className="button button-primary" disabled={busy}>
                  {busy ? 'Enviando solicitud…' : 'Enviar Invitación por Correo'}
                </button>
              </footer>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
