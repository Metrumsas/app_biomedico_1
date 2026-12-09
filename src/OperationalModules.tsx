import { useState } from 'react'
import {
  CheckCircle2,
  ExternalLink,
  Eye,
  FilePlus2,
  FileText,
  History,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
  Wrench,
  X,
} from 'lucide-react'
import { NOMBRES_EQUIPOS_CATALOGO } from './lib/catalogs'
import {
  dateLabel,
  deleteRecord,
  extractSedesList,
  extractServiciosList,
  normalizeGroupText,
  saveRecord,
  text,
  uploadBiomedicoFile,
} from './lib/dashboard-data'
import type { DashboardData, DataRow } from './lib/dashboard-data'
import {
  documentAcceptAttribute,
  documentMaxBytes,
  documentTypes,
  documentValidity,
  typeLabel,
} from './lib/document-validity'
import type { ValidityTone } from './lib/document-validity'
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
  const [formError, setFormError] = useState('')
  const [codigoBusqueda, setCodigoBusqueda] = useState('')
  const [equipoNombre, setEquipoNombre] = useState('')
  const [sede, setSede] = useState('')
  const [servicio, setServicio] = useState('')
  const [marca, setMarca] = useState('')
  const [modelo, setModelo] = useState('')
  const [serie, setSerie] = useState('')

  const sedesList = extractSedesList(data)
  const serviciosList = extractServiciosList(data, sede)

  function openNewModal() {
    setFormError('')
    setCodigoBusqueda('')
    setEquipoNombre('')
    setSede('')
    setServicio('')
    setMarca('')
    setModelo('')
    setSerie('')
    setModalOpen(true)
  }

  function autocompletarPorCodigoInterno() {
    const code = codigoBusqueda.trim()
    if (!code) return
    setFormError('')
    const found = data.inventario.rows.find(
      r =>
        text(r, 'codigo_interno').toLowerCase() === code.toLowerCase() ||
        text(r, 'codigo_inventario').toLowerCase() === code.toLowerCase(),
    )
    if (found) {
      setEquipoNombre(text(found, 'nombre'))
      setSede(text(found, 'sede'))
      setServicio(text(found, 'servicio'))
      setMarca(text(found, 'marca'))
      setModelo(text(found, 'modelo'))
      setSerie(text(found, 'serie'))
    } else {
      setFormError('No se encontró un equipo con ese código en el inventario, pero puedes diligenciar los datos manualmente.')
    }
  }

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
    const solId = text(sol, 'id')
    const atendidoPor = user.nombre_completo || user.correo
    await saveRecord(
      'solicitudes',
      {
        estado: nuevoEstado,
        atendido_por: atendidoPor,
        cerrado_en: nuevoEstado === 'Completa' ? new Date().toISOString() : null,
      },
      solId,
    )
    if (supabase) {
      try {
        await portalRequest({
          action: 'notify-request-status',
          solicitud_id: solId,
          nuevo_estado: nuevoEstado,
          atendido_por: atendidoPor,
        })
      } catch {
        // Ignorar error de correo secundario si el estado ya se actualizó
      }
    }
    onRefresh()
  }

  async function handleCreateInternal(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    setBusy(true)
    setFormError('')
    try {
      const payload = {
        sede: String(form.get('sede') ?? sede).trim(),
        servicio: normalizeGroupText(String(form.get('servicio') ?? servicio)),
        solicitante_nombre: String(form.get('solicitante_nombre') ?? user.nombre_completo ?? '').trim(),
        solicitante_correo: String(form.get('solicitante_correo') ?? user.correo).trim(),
        solicitante_telefono: String(form.get('solicitante_telefono') ?? user.telefono ?? '').trim(),
        tipo_solicitud: String(form.get('tipo_solicitud') ?? 'Correctivo').trim(),
        prioridad: String(form.get('prioridad') ?? 'Media').trim(),
        codigo_interno: codigoBusqueda.trim(),
        equipo_nombre: normalizeGroupText(equipoNombre.trim() || String(form.get('equipo_nombre') ?? '')),
        marca: marca.trim(),
        modelo: modelo.trim(),
        serie: serie.trim(),
        descripcion_falla: String(form.get('descripcion_falla') ?? '').trim(),
      }

      if (supabase) {
        await portalRequest({
          action: 'submit-maintenance-request',
          ...payload,
        })
      } else {
        const rad = `SOL-${new Date().toISOString().slice(0, 10).replaceAll('-', '')}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`
        await saveRecord('solicitudes', {
          radicado: rad,
          fecha: new Date().toISOString().slice(0, 10),
          institucion: 'Metrum SAS',
          ...payload,
          estado: 'Pendiente',
        })
      }
      setModalOpen(false)
      onRefresh()
    } catch (err) {
      setFormError(errorMessage(err))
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
          <button className="button button-primary" onClick={openNewModal}>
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
                  <td style={{ maxWidth: 320, minWidth: 220, whiteSpace: 'normal', wordBreak: 'break-word' }}>
                    {text(sol, 'descripcion_falla')}
                  </td>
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
          <div className="record-dialog" style={{ maxWidth: 740, width: '95%' }}>
            <header className="record-dialog-header">
              <div>
                <h2>Formulario de Reporte Técnico / Solicitud de Mantenimiento</h2>
                <p>
                  Si tienes el código interno o etiqueta QR del equipo (ej. GF-2026-0001-... o EB-1), ingrésalo para autocompletar los datos.
                </p>
              </div>
              <button type="button" className="icon-button" onClick={() => setModalOpen(false)}>
                <X size={18} />
              </button>
            </header>
            <form
              onSubmit={handleCreateInternal}
              className="record-dialog-body"
              style={{ maxHeight: '80vh', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 14 }}
            >
              {formError && <div className="portal-error">{formError}</div>}

              <h3 style={{ margin: 0, fontSize: 13.5, color: '#007DFC', borderBottom: '1px solid #e2e8f0', paddingBottom: 6 }}>
                1. Identificación del Equipo (Opcional por Código QR / Activo)
              </h3>

              <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end' }}>
                <label className="form-field" style={{ flex: 1, margin: 0 }}>
                  <span>Código Interno o N.º de Inventario (Ej. GF-2026-0001-1ONB, EB-1)</span>
                  <input
                    value={codigoBusqueda}
                    onChange={e => setCodigoBusqueda(e.target.value)}
                    placeholder="Ingresa el código si lo conoces"
                  />
                </label>
                <button type="button" className="button button-secondary" onClick={autocompletarPorCodigoInterno}>
                  <Search size={15} /> Buscar equipo
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <label className="form-field" style={{ margin: 0 }}>
                  <span>Nombre del equipo biomédico *</span>
                  <input
                    name="equipo_nombre"
                    list="catalogo-equipos-interno"
                    value={equipoNombre}
                    onChange={e => setEquipoNombre(e.target.value)}
                    placeholder="Ej. Monitor de signos vitales, Báscula..."
                    required
                  />
                  <datalist id="catalogo-equipos-interno">
                    {NOMBRES_EQUIPOS_CATALOGO.map(item => (
                      <option key={item} value={item} />
                    ))}
                  </datalist>
                </label>
                <label className="form-field" style={{ margin: 0 }}>
                  <span>Sede *</span>
                  <input
                    name="sede"
                    list="sedes-req-list"
                    value={sede}
                    onChange={e => setSede(e.target.value)}
                    placeholder="Escribe o selecciona la sede..."
                    required
                  />
                  <datalist id="sedes-req-list">
                    {sedesList.map(s => (
                      <option key={s} value={s} />
                    ))}
                  </datalist>
                </label>
                <label className="form-field" style={{ margin: 0 }}>
                  <span>Servicio / Consultorio / Área *</span>
                  <input
                    name="servicio"
                    list="servicios-req-list"
                    value={servicio}
                    onChange={e => setServicio(normalizeGroupText(e.target.value))}
                    placeholder="Ej. Consultorio 301, Cirugía, Laboratorio..."
                    required
                  />
                  <datalist id="servicios-req-list">
                    {serviciosList.map(srv => (
                      <option key={srv} value={srv} />
                    ))}
                  </datalist>
                </label>
                <label className="form-field" style={{ margin: 0 }}>
                  <span>Marca / Modelo / Serie</span>
                  <input
                    value={[marca, modelo, serie].filter(Boolean).join(' · ')}
                    onChange={e => setMarca(e.target.value)}
                    placeholder="Opcional"
                  />
                </label>
              </div>

              <h3 style={{ margin: '4px 0 0', fontSize: 13.5, color: '#007DFC', borderBottom: '1px solid #e2e8f0', paddingBottom: 6 }}>
                2. Datos del Solicitante y Detalle de la Falla
              </h3>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <label className="form-field" style={{ margin: 0 }}>
                  <span>Nombres y Apellidos *</span>
                  <input
                    name="solicitante_nombre"
                    defaultValue={user.nombre_completo || ''}
                    placeholder="Nombre de quien reporta"
                    required
                  />
                </label>
                <label className="form-field" style={{ margin: 0 }}>
                  <span>Correo electrónico *</span>
                  <input
                    name="solicitante_correo"
                    type="email"
                    defaultValue={user.correo}
                    placeholder="correo@entidad.com"
                    required
                  />
                </label>
                <label className="form-field" style={{ margin: 0 }}>
                  <span>Teléfono / Extensión</span>
                  <input
                    name="solicitante_telefono"
                    defaultValue={user.telefono || ''}
                    placeholder="Ej. 3180000000"
                  />
                </label>
                <label className="form-field" style={{ margin: 0 }}>
                  <span>Tipo de solicitud *</span>
                  <select name="tipo_solicitud" defaultValue="" required>
                    <option value="">-- Seleccionar --</option>
                    <option value="Correctivo">Mantenimiento Correctivo (Falla)</option>
                    <option value="Diagnostico">Diagnóstico Técnico</option>
                    <option value="Preventivo">Solicitud de Preventivo</option>
                    <option value="Instalacion">Instalación / Traslado</option>
                  </select>
                </label>
                <label className="form-field" style={{ margin: 0 }}>
                  <span>Prioridad Clínica *</span>
                  <select name="prioridad" defaultValue="" required>
                    <option value="">-- Seleccionar --</option>
                    <option value="Baja">Baja (No detiene el servicio)</option>
                    <option value="Media">Media (Requiere revisión pronta)</option>
                    <option value="Alta">Alta (Equipo crítico con falla parcial)</option>
                    <option value="Crítica">Crítica (Equipo fuera de servicio en área crítica)</option>
                  </select>
                </label>
              </div>

              <label className="form-field" style={{ margin: 0 }}>
                <span>Descripción detallada de la falla o solicitud *</span>
                <textarea
                  name="descripcion_falla"
                  rows={4}
                  placeholder="Describe qué ocurre con el equipo, mensajes de error o daño presentado..."
                  required
                />
              </label>

              <footer className="record-dialog-footer" style={{ marginTop: 4 }}>
                <button type="button" className="button button-secondary" onClick={() => setModalOpen(false)}>
                  Cancelar
                </button>
                <button type="submit" className="button button-primary" disabled={busy}>
                  <Wrench size={15} /> {busy ? 'Radicando solicitud…' : 'Radicar Solicitud de Mantenimiento'}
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

// 3. Trazabilidades (Equipos Patrón e Historial de Certificados de Calibración en PDF)
type DraftPatronCertificado = {
  tempId: string
  existingId?: string
  numero_certificado: string
  fecha_calibracion: string
  proxima_calibracion: string
  certificado_url: string
  file?: File | null
  fileName?: string
}

function addOneYearIso(dateStr: string): string {
  if (!dateStr || dateStr.length < 10) return ''
  const d = new Date(`${dateStr.slice(0, 10)}T12:00:00Z`)
  if (Number.isNaN(d.getTime())) return ''
  d.setUTCFullYear(d.getUTCFullYear() + 1)
  return d.toISOString().slice(0, 10)
}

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
  const [editingPatron, setEditingPatron] = useState<DataRow | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  // Estado para los certificados de calibración del instrumento patrón
  const [draftCerts, setDraftCerts] = useState<DraftPatronCertificado[]>([])
  const [deletedCertIds, setDeletedCertIds] = useState<string[]>([])
  const [editingCertTempId, setEditingCertTempId] = useState<string | null>(null)
  const [certNumeroInput, setCertNumeroInput] = useState('')
  const [certFechaEmisionInput, setCertFechaEmisionInput] = useState('')
  const [certFechaVencimientoInput, setCertFechaVencimientoInput] = useState('')
  const [certFileInput, setCertFileInput] = useState<File | null>(null)
  const [certInputError, setCertInputError] = useState('')

  const today = new Date().toISOString().slice(0, 10)

  const rows = data.trazabilidades.rows.filter(t => {
    if (!query.trim()) return true
    const q = query.trim().toLowerCase()
    return [
      text(t, 'patron'),
      text(t, 'variable'),
      text(t, 'marca'),
      text(t, 'modelo'),
      text(t, 'serie'),
      text(t, 'numero_certificado'),
    ].some(v => v.toLowerCase().includes(q))
  })

  function getCertsForPatron(patronRow: DataRow): DataRow[] {
    const pId = text(patronRow, 'id')
    const pName = text(patronRow, 'patron').trim().toUpperCase()
    return data.trazabilidadesCertificados.rows
      .filter(
        c =>
          text(c, 'trazabilidad_id') === pId ||
          (pName && text(c, 'patron').trim().toUpperCase() === pName),
      )
      .sort((a, b) =>
        (text(b, 'fecha_calibracion') || text(b, 'creado_en')).localeCompare(
          text(a, 'fecha_calibracion') || text(a, 'creado_en'),
        ),
      )
  }

  function openNewPatron() {
    setEditingPatron(null)
    setDraftCerts([])
    setDeletedCertIds([])
    setEditingCertTempId(null)
    setCertNumeroInput('')
    setCertFechaEmisionInput('')
    setCertFechaVencimientoInput('')
    setCertFileInput(null)
    setCertInputError('')
    setError('')
    setModalOpen(true)
  }

  function openEditPatron(patronRow: DataRow) {
    const existingCerts: DraftPatronCertificado[] = getCertsForPatron(patronRow).map(c => ({
      tempId: text(c, 'id') || `cert-${Math.random().toString(36).slice(2, 8)}`,
      existingId: text(c, 'id') || undefined,
      numero_certificado: text(c, 'numero_certificado'),
      fecha_calibracion: text(c, 'fecha_calibracion'),
      proxima_calibracion: text(c, 'proxima_calibracion'),
      certificado_url: text(c, 'certificado_url'),
    }))

    // Si el patrón tenía un certificado guardado solo en la fila maestra y aún no en la tabla hija, lo mostramos también
    if (existingCerts.length === 0 && text(patronRow, 'numero_certificado')) {
      existingCerts.push({
        tempId: `legacy-${text(patronRow, 'id')}`,
        existingId: undefined,
        numero_certificado: text(patronRow, 'numero_certificado'),
        fecha_calibracion: text(patronRow, 'fecha_calibracion'),
        proxima_calibracion: text(patronRow, 'proxima_calibracion'),
        certificado_url: text(patronRow, 'certificado_url'),
      })
    }

    setEditingPatron(patronRow)
    setDraftCerts(existingCerts)
    setDeletedCertIds([])
    setEditingCertTempId(null)
    setCertNumeroInput('')
    setCertFechaEmisionInput('')
    setCertFechaVencimientoInput('')
    setCertFileInput(null)
    setCertInputError('')
    setError('')
    setModalOpen(true)
  }

  function handleSaveDraftCert() {
    setCertInputError('')
    const num = certNumeroInput.trim()
    const fEmision = certFechaEmisionInput.trim()
    const fVenc = certFechaVencimientoInput.trim()

    if (!num) {
      setCertInputError('Ingresa el N.º de Certificado ONAC / Laboratorio.')
      return
    }
    if (!fEmision) {
      setCertInputError('Selecciona la Fecha de Emisión del certificado.')
      return
    }
    if (!fVenc) {
      setCertInputError('Verifica o selecciona la Fecha de Vencimiento del certificado.')
      return
    }

    if (editingCertTempId) {
      const target = draftCerts.find(c => c.tempId === editingCertTempId)
      if (!target) return
      if (!certFileInput && !target.certificado_url && !target.file) {
        setCertInputError('Adjunta el archivo PDF del certificado.')
        return
      }
      setDraftCerts(prev =>
        prev.map(item =>
          item.tempId === editingCertTempId
            ? {
                ...item,
                numero_certificado: num,
                fecha_calibracion: fEmision,
                proxima_calibracion: fVenc,
                file: certFileInput ?? item.file ?? null,
                fileName: certFileInput ? certFileInput.name : item.fileName,
              }
            : item,
        ),
      )
      setEditingCertTempId(null)
      setCertNumeroInput('')
      setCertFechaEmisionInput('')
      setCertFechaVencimientoInput('')
      setCertFileInput(null)
      return
    }

    if (!certFileInput) {
      setCertInputError('Selecciona el archivo PDF del certificado de calibración.')
      return
    }

    const newCert: DraftPatronCertificado = {
      tempId: `draft-cert-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      numero_certificado: num,
      fecha_calibracion: fEmision,
      proxima_calibracion: fVenc,
      certificado_url: '',
      file: certFileInput,
      fileName: certFileInput.name,
    }

    setDraftCerts(prev => [newCert, ...prev])
    setCertNumeroInput('')
    setCertFechaEmisionInput('')
    setCertFechaVencimientoInput('')
    setCertFileInput(null)
  }

  function handleEditDraftCert(item: DraftPatronCertificado) {
    setCertInputError('')
    setEditingCertTempId(item.tempId)
    setCertNumeroInput(item.numero_certificado)
    setCertFechaEmisionInput(item.fecha_calibracion)
    setCertFechaVencimientoInput(item.proxima_calibracion)
    setCertFileInput(null)
  }

  function handleRemoveDraftCert(item: DraftPatronCertificado) {
    if (item.existingId) {
      setDeletedCertIds(prev => [...prev, item.existingId!])
    }
    setDraftCerts(prev => prev.filter(c => c.tempId !== item.tempId))
    if (editingCertTempId === item.tempId) {
      setEditingCertTempId(null)
      setCertNumeroInput('')
      setCertFechaEmisionInput('')
      setCertFechaVencimientoInput('')
      setCertFileInput(null)
    }
  }

  async function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    setBusy(true)
    setError('')
    try {
      const patronNombre = String(form.get('patron') ?? '').trim().toUpperCase()
      const variable = String(form.get('variable') ?? '').trim()
      const marca = String(form.get('marca') ?? '').trim()
      const modelo = String(form.get('modelo') ?? '').trim()
      const serie = String(form.get('serie') ?? '').trim()
      const inventario = String(form.get('inventario') ?? '').trim() || 'No registra'

      // Si el usuario dejó un certificado diligenciado en las casillas sin pulsar "Agregar Certificado", lo incluimos automáticamente
      const finalCerts = [...draftCerts]
      if (certNumeroInput.trim() && certFechaEmisionInput.trim() && (certFileInput || editingCertTempId)) {
        const autoVenc = certFechaVencimientoInput.trim() || addOneYearIso(certFechaEmisionInput.trim())
        if (editingCertTempId) {
          const idx = finalCerts.findIndex(c => c.tempId === editingCertTempId)
          if (idx >= 0) {
            finalCerts[idx] = {
              ...finalCerts[idx],
              numero_certificado: certNumeroInput.trim(),
              fecha_calibracion: certFechaEmisionInput.trim(),
              proxima_calibracion: autoVenc,
              file: certFileInput ?? finalCerts[idx].file ?? null,
              fileName: certFileInput ? certFileInput.name : finalCerts[idx].fileName,
            }
          }
        } else if (certFileInput) {
          finalCerts.unshift({
            tempId: `auto-cert-${Date.now()}`,
            numero_certificado: certNumeroInput.trim(),
            fecha_calibracion: certFechaEmisionInput.trim(),
            proxima_calibracion: autoVenc,
            certificado_url: '',
            file: certFileInput,
            fileName: certFileInput.name,
          })
        }
      }

      if (finalCerts.length === 0) {
        throw new Error('Debes adjuntar al menos un Certificado de Calibración en PDF para el instrumento patrón.')
      }

      // Subir archivos PDF de los certificados nuevos o actualizados
      const resolvedCerts: Array<DraftPatronCertificado & { finalUrl: string }> = []
      for (const c of finalCerts) {
        let finalUrl = c.certificado_url
        if (c.file) {
          finalUrl = await uploadBiomedicoFile(
            `trazabilidades/${patronNombre.replace(/[^a-zA-Z0-9_-]/g, '_')}`,
            c.file,
          )
        }
        resolvedCerts.push({ ...c, finalUrl })
      }

      // Ordenar certificados del más reciente al más antiguo para sincronizar el vigente en la fila principal del patrón
      resolvedCerts.sort((a, b) => b.fecha_calibracion.localeCompare(a.fecha_calibracion))
      const latest = resolvedCerts[0]
      const status = latest.proxima_calibracion && latest.proxima_calibracion < today ? 'Red' : 'Green'

      const savedPatron = await saveRecord(
        'trazabilidades',
        {
          patron: patronNombre,
          variable,
          marca,
          modelo,
          serie,
          inventario,
          fecha_calibracion: latest.fecha_calibracion || null,
          proxima_calibracion: latest.proxima_calibracion || null,
          numero_certificado: latest.numero_certificado,
          certificado_url: latest.finalUrl,
          status,
        },
        editingPatron ? text(editingPatron, 'id') : undefined,
      )

      const patronId = text(savedPatron, 'id') || (editingPatron ? text(editingPatron, 'id') : '')

      // Eliminar certificados marcados para borrado
      for (const delId of deletedCertIds) {
        await deleteRecord('trazabilidadesCertificados', delId)
      }

      // Guardar / actualizar todos los certificados en trazabilidades_certificados
      for (const c of resolvedCerts) {
        await saveRecord(
          'trazabilidadesCertificados',
          {
            trazabilidad_id: patronId || null,
            patron: patronNombre,
            variable,
            marca,
            modelo,
            serie,
            fecha_calibracion: c.fecha_calibracion || null,
            proxima_calibracion: c.proxima_calibracion || null,
            numero_certificado: c.numero_certificado,
            certificado_url: c.finalUrl,
          },
          c.existingId,
        )
      }

      setModalOpen(false)
      setEditingPatron(null)
      onRefresh()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  async function handleDeletePatron(patronRow: DataRow) {
    if (!window.confirm(`¿Eliminar el instrumento patrón "${text(patronRow, 'patron')}" y su historial de certificados?`)) return
    try {
      await deleteRecord('trazabilidades', text(patronRow, 'id'))
      onRefresh()
    } catch (err) {
      alert(errorMessage(err))
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <section className="panel" style={{ padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 17 }}>Trazabilidades e Instrumentos Patrón de Medición ({rows.length})</h2>
          <p style={{ margin: '3px 0 0', color: '#64748b', fontSize: 12.5 }}>
            Control de vigencia e historial de certificados PDF ONAC / Laboratorio de los instrumentos patrón utilizados en la calibración de equipos.
          </p>
        </div>
        <button className="button button-primary" onClick={openNewPatron}>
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
                <th>Certificado Vigente</th>
                <th>Emisión → Vencimiento</th>
                <th>Soporte PDF e Historial</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(t => {
                const certs = getCertsForPatron(t)
                const latestCert = certs[0]
                const numCert = latestCert ? text(latestCert, 'numero_certificado') : text(t, 'numero_certificado')
                const fEmision = latestCert ? text(latestCert, 'fecha_calibracion') : text(t, 'fecha_calibracion')
                const fProx = latestCert ? text(latestCert, 'proxima_calibracion') : text(t, 'proxima_calibracion')
                const pdfUrl = latestCert ? text(latestCert, 'certificado_url') : text(t, 'certificado_url')
                const isOk = !(fProx && fProx < today) && text(t, 'status') !== 'Red'
                const totalCerts = Math.max(certs.length, numCert ? 1 : 0)

                return (
                  <tr key={text(t, 'id')}>
                    <td>
                      <span
                        style={{
                          padding: '3px 9px',
                          borderRadius: 99,
                          fontSize: 11,
                          fontWeight: 700,
                          background: isOk ? '#dcfce7' : '#fee2e2',
                          color: isOk ? '#15803d' : '#b91c1c',
                        }}
                      >
                        ● {isOk ? 'Vigente' : 'Vencido'}
                      </span>
                    </td>
                    <td>
                      <strong>{text(t, 'patron')}</strong>
                      <div style={{ fontSize: 11, color: '#64748b' }}>
                        Inv: {text(t, 'inventario') || 'No registra'}
                      </div>
                    </td>
                    <td>{text(t, 'variable')}</td>
                    <td>
                      {text(t, 'marca')} · {text(t, 'modelo')}
                      <div style={{ fontSize: 11, color: '#64748b' }}>S/N: {text(t, 'serie')}</div>
                    </td>
                    <td>
                      <strong style={{ color: '#007DFC' }}>{numCert || 'Sin certificado'}</strong>
                      <div style={{ fontSize: 11, color: '#64748b' }}>
                        {totalCerts} {totalCerts === 1 ? 'certificado registrado' : 'certificados en historial'}
                      </div>
                    </td>
                    <td>
                      {dateLabel(fEmision)} → <strong>{dateLabel(fProx)}</strong>
                    </td>
                    <td>
                      {pdfUrl ? (
                        <a
                          href={pdfUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="button button-secondary"
                          style={{ minHeight: 28, padding: '3px 10px', fontSize: 11.5, textDecoration: 'none' }}
                        >
                          <ExternalLink size={13} /> Abrir Certificado PDF
                        </a>
                      ) : (
                        <span style={{ fontSize: 11.5, color: '#64748b' }}>Sin PDF</span>
                      )}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          type="button"
                          className="button button-secondary"
                          title="Editar patrón o renovar certificado PDF"
                          style={{ minHeight: 28, padding: '3px 9px', fontSize: 11.5 }}
                          onClick={() => openEditPatron(t)}
                        >
                          <Pencil size={13} /> Certificados / Editar
                        </button>
                        <button
                          type="button"
                          className="button button-secondary"
                          title="Eliminar instrumento patrón"
                          style={{ minHeight: 28, padding: '3px 8px', fontSize: 11.5, color: '#B91C1C' }}
                          onClick={() => void handleDeletePatron(t)}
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
        {!rows.length && (
          <div className="empty-state">
            <ShieldCheck size={24} />
            <strong>No hay instrumentos patrón registrados aún</strong>
          </div>
        )}
      </section>

      {modalOpen && (
        <div className="record-dialog-backdrop" role="dialog" aria-modal="true">
          <div className="record-dialog" style={{ maxWidth: 820, width: '96%' }}>
            <header className="record-dialog-header">
              <div>
                <h2>
                  {editingPatron
                    ? `Editar Instrumento Patrón y Certificados · ${text(editingPatron, 'patron')}`
                    : 'Registrar Instrumento Patrón de Trazabilidad'}
                </h2>
                <p>
                  Registra los datos del instrumento patrón y carga su historial de certificados de calibración en PDF (la vigencia sugiere 1 año a partir de la emisión y es editable).
                </p>
              </div>
              <button type="button" className="icon-button" onClick={() => setModalOpen(false)}>
                <X size={18} />
              </button>
            </header>
            <form
              key={editingPatron ? text(editingPatron, 'id') : 'new-patron'}
              onSubmit={handleSave}
              className="record-dialog-body"
              style={{ maxHeight: '80vh', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 16 }}
            >
              {error && <div className="portal-error">{error}</div>}

              {/* SECCIÓN 1: DATOS DEL INSTRUMENTO PATRÓN */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
                <label className="form-field" style={{ margin: 0 }}>
                  <span>Nombre del Patrón *</span>
                  <input
                    name="patron"
                    defaultValue={text(editingPatron, 'patron')}
                    required
                    placeholder="Ej. SIMULADOR NIBP, MASAS 5 KG..."
                  />
                </label>
                <label className="form-field" style={{ margin: 0 }}>
                  <span>Variable Medida *</span>
                  <input
                    name="variable"
                    defaultValue={text(editingPatron, 'variable')}
                    required
                    placeholder="Ej. mmHg, Kg, BPM, °C..."
                  />
                </label>
                <label className="form-field" style={{ margin: 0 }}>
                  <span>Código Inventario / Interno</span>
                  <input
                    name="inventario"
                    defaultValue={text(editingPatron, 'inventario')}
                    placeholder="Ej. PAT-01 o No registra"
                  />
                </label>
                <label className="form-field" style={{ margin: 0 }}>
                  <span>Marca *</span>
                  <input
                    name="marca"
                    defaultValue={text(editingPatron, 'marca')}
                    required
                    placeholder="Ej. CONTEC, FLUKE, PINZUAR..."
                  />
                </label>
                <label className="form-field" style={{ margin: 0 }}>
                  <span>Modelo *</span>
                  <input
                    name="modelo"
                    defaultValue={text(editingPatron, 'modelo')}
                    required
                    placeholder="Ej. MS200"
                  />
                </label>
                <label className="form-field" style={{ margin: 0 }}>
                  <span>Serie *</span>
                  <input
                    name="serie"
                    defaultValue={text(editingPatron, 'serie')}
                    required
                    placeholder="Número de serie del patrón"
                  />
                </label>
              </div>

              {/* SECCIÓN 2: GESTIÓN E HISTORIAL DE CERTIFICADOS DE CALIBRACIÓN EN PDF */}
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
                      <FileText size={16} color="#007DFC" /> Certificados de Calibración del Patrón (PDF)
                    </strong>
                    <span style={{ fontSize: 12, color: '#64748B' }}>
                      Agrega los certificados ONAC / Laboratorio a medida que se renuevan. La fecha de vencimiento se sugiere a 1 año de la emisión y puedes editarla.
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
                    {draftCerts.length} {draftCerts.length === 1 ? 'certificado en trazabilidad' : 'certificados en trazabilidad'}
                  </span>
                </div>

                {certInputError && (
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
                    {certInputError}
                  </div>
                )}

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1.1fr 0.9fr 0.9fr 1.2fr auto',
                    gap: 10,
                    alignItems: 'end',
                    background: '#FFFFFF',
                    padding: 12,
                    borderRadius: 10,
                    border: editingCertTempId ? '1.5px solid #007DFC' : '1px solid #E2E8F0',
                  }}
                >
                  <label className="form-field" style={{ margin: 0 }}>
                    <span>N.º de Certificado *</span>
                    <input
                      value={certNumeroInput}
                      onChange={e => setCertNumeroInput(e.target.value)}
                      placeholder="Ej. CMK-PRES-26242L"
                    />
                  </label>

                  <label className="form-field" style={{ margin: 0 }}>
                    <span>Fecha de Emisión *</span>
                    <input
                      type="date"
                      value={certFechaEmisionInput}
                      onChange={e => {
                        const emision = e.target.value
                        setCertFechaEmisionInput(emision)
                        if (emision) {
                          setCertFechaVencimientoInput(addOneYearIso(emision))
                        }
                      }}
                    />
                  </label>

                  <label className="form-field" style={{ margin: 0 }}>
                    <span>Fecha de Vencimiento (1 año) *</span>
                    <input
                      type="date"
                      value={certFechaVencimientoInput}
                      onChange={e => setCertFechaVencimientoInput(e.target.value)}
                    />
                  </label>

                  <label className="form-field" style={{ margin: 0 }}>
                    <span>Soporte PDF {editingCertTempId ? '(Opcional si no cambia)' : '*'}</span>
                    <input
                      type="file"
                      accept=".pdf,application/pdf,image/*"
                      onChange={e => setCertFileInput(e.target.files?.[0] ?? null)}
                      style={{ padding: '6px 8px', fontSize: 11.5 }}
                    />
                  </label>

                  <div style={{ display: 'flex', gap: 6 }}>
                    {editingCertTempId && (
                      <button
                        type="button"
                        className="button button-secondary"
                        onClick={() => {
                          setEditingCertTempId(null)
                          setCertNumeroInput('')
                          setCertFechaEmisionInput('')
                          setCertFechaVencimientoInput('')
                          setCertFileInput(null)
                          setCertInputError('')
                        }}
                      >
                        Cancelar
                      </button>
                    )}
                    <button
                      type="button"
                      className="button button-secondary"
                      style={{
                        background: editingCertTempId ? '#007DFC' : '#EBFEFF',
                        color: editingCertTempId ? '#FFFFFF' : '#007DFC',
                        borderColor: '#007DFC',
                        fontWeight: 700,
                      }}
                      onClick={handleSaveDraftCert}
                    >
                      <FilePlus2 size={15} /> {editingCertTempId ? 'Actualizar' : 'Agregar Certificado'}
                    </button>
                  </div>
                </div>

                {/* Historial de Certificados del Patrón */}
                {draftCerts.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {draftCerts.map((item, idx) => {
                      const isVencido = Boolean(item.proxima_calibracion && item.proxima_calibracion < today)
                      return (
                        <div
                          key={item.tempId}
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            padding: '8px 12px',
                            borderRadius: 8,
                            background: editingCertTempId === item.tempId ? '#EBFEFF' : '#FFFFFF',
                            border: editingCertTempId === item.tempId ? '1px solid #007DFC' : '1px solid #E2E8F0',
                            gap: 10,
                            flexWrap: 'wrap',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <FileText size={16} color="#007DFC" />
                            <div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <strong style={{ fontSize: 12.5, color: '#0A2540' }}>
                                  Certificado N.º {item.numero_certificado}
                                </strong>
                                {idx === 0 && (
                                  <span
                                    style={{
                                      fontSize: 10.5,
                                      fontWeight: 700,
                                      padding: '1px 7px',
                                      borderRadius: 99,
                                      background: isVencido ? '#FEE2E2' : '#DCFCE7',
                                      color: isVencido ? '#B91C1C' : '#15803D',
                                    }}
                                  >
                                    {isVencido ? 'Vencido' : 'Actual / Vigente'}
                                  </span>
                                )}
                              </div>
                              <div style={{ fontSize: 11, color: '#64748B' }}>
                                Emisión: <strong>{dateLabel(item.fecha_calibracion)}</strong> · Vencimiento:{' '}
                                <strong>{dateLabel(item.proxima_calibracion)}</strong>
                                {item.fileName ? ` · Archivo: ${item.fileName}` : ''}
                              </div>
                            </div>
                          </div>

                          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                            {item.certificado_url && !item.file && (
                              <a
                                href={item.certificado_url}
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
                              onClick={() => handleEditDraftCert(item)}
                            >
                              <Pencil size={13} /> Editar
                            </button>
                            <button
                              type="button"
                              className="button button-secondary"
                              style={{ minHeight: 28, padding: '3px 8px', fontSize: 11.5, color: '#B91C1C' }}
                              onClick={() => handleRemoveDraftCert(item)}
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>

              <footer className="record-dialog-footer" style={{ marginTop: 4 }}>
                <button type="button" className="button button-secondary" onClick={() => setModalOpen(false)}>
                  Cancelar
                </button>
                <button type="submit" className="button button-primary" disabled={busy}>
                  {busy ? 'Guardando…' : editingPatron ? 'Guardar Cambios' : 'Guardar Patrón y Certificados'}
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
  const [editingVar, setEditingVar] = useState<DataRow | null>(null)
  const [busyVar, setBusyVar] = useState(false)
  const [errorVar, setErrorVar] = useState('')
  const q = query.trim().toLowerCase()

  if (mode === 'variables') {
    const rows = data.variablesMetrologicas.rows.filter(
      v => !q || text(v, 'variable').toLowerCase().includes(q) || text(v, 'rango_calibracion').toLowerCase().includes(q),
    )

    function openNewVar() {
      setEditingVar(null)
      setErrorVar('')
      setModalOpen(true)
    }

    function openEditVar(v: DataRow) {
      setEditingVar(v)
      setErrorVar('')
      setModalOpen(true)
    }

    async function handleSaveVar(e: React.FormEvent<HTMLFormElement>) {
      e.preventDefault()
      const form = new FormData(e.currentTarget)
      setBusyVar(true)
      setErrorVar('')
      try {
        const ptsRaw = String(form.get('puntos_calibracion') ?? '')
        const pts = ptsRaw
          .split(/[,;\s]+/)
          .map(x => Number(x.trim()))
          .filter(x => Number.isFinite(x))

        if (pts.length === 0) {
          throw new Error('Ingresa al menos un punto nominal numérico de calibración (ej. 60, 100, 150).')
        }

        await saveRecord(
          'variablesMetrologicas',
          {
            variable: String(form.get('variable') ?? '').trim(),
            unidad: String(form.get('unidad') ?? '').trim(),
            rango_medicion: String(form.get('rango_medicion') ?? '').trim(),
            rango_calibracion: String(form.get('rango_calibracion') ?? '').trim(),
            mep: Number(form.get('mep') ?? 0),
            division_escala: Number(form.get('division_escala') ?? 0),
            puntos_calibracion: pts,
          },
          editingVar ? text(editingVar, 'id') : undefined,
        )
        setModalOpen(false)
        setEditingVar(null)
        onRefresh()
      } catch (err) {
        setErrorVar(errorMessage(err))
      } finally {
        setBusyVar(false)
      }
    }

    async function handleDeleteVar(v: DataRow) {
      if (!window.confirm(`¿Eliminar la variable metrológica "${text(v, 'variable')}"?`)) return
      try {
        await deleteRecord('variablesMetrologicas', text(v, 'id'))
        onRefresh()
      } catch (err) {
        alert(errorMessage(err))
      }
    }

    const defaultPts = editingVar && Array.isArray(editingVar.puntos_calibracion)
      ? editingVar.puntos_calibracion.join(', ')
      : ''

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <section className="panel" style={{ padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 17 }}>Variables Metrológicas ({rows.length})</h2>
            <p style={{ margin: '3px 0 0', color: '#64748b', fontSize: 12.5 }}>
              Catálogo estandarizado de rangos de medición, rangos de calibración, Error Máximo Permitido (MEP), división de escala y puntos nominales.
            </p>
          </div>
          <button className="button button-primary" onClick={openNewVar}>
            <Plus size={15} /> Nueva Variable Metrológica
          </button>
        </section>

        <section className="panel records-panel">
          <div className="table-scroll">
            <table className="records-table">
              <thead>
                <tr>
                  <th>Variable</th>
                  <th>Unidad</th>
                  <th>Rango de Medición</th>
                  <th>Rango de Calibración</th>
                  <th>MEP (±)</th>
                  <th>División de Escala</th>
                  <th>Puntos de Calibración</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(v => {
                  const pts = Array.isArray(v.puntos_calibracion) ? v.puntos_calibracion.join(' - ') : ''
                  return (
                    <tr key={text(v, 'id')}>
                      <td><strong>{text(v, 'variable')}</strong></td>
                      <td>{text(v, 'unidad') || '-'}</td>
                      <td>{text(v, 'rango_medicion')}</td>
                      <td>{text(v, 'rango_calibracion')}</td>
                      <td><strong>{Number(v.mep).toFixed(2)}</strong></td>
                      <td>{Number(v.division_escala).toFixed(2)}</td>
                      <td>{pts}</td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button
                            type="button"
                            className="button button-secondary"
                            title="Editar variable metrológica"
                            style={{ minHeight: 28, padding: '3px 9px', fontSize: 11.5 }}
                            onClick={() => openEditVar(v)}
                          >
                            <Pencil size={13} /> Editar
                          </button>
                          <button
                            type="button"
                            className="button button-secondary"
                            title="Eliminar variable metrológica"
                            style={{ minHeight: 28, padding: '3px 8px', fontSize: 11.5, color: '#B91C1C' }}
                            onClick={() => void handleDeleteVar(v)}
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
        </section>

        {modalOpen && (
          <div className="record-dialog-backdrop" role="dialog" aria-modal="true">
            <div className="record-dialog" style={{ maxWidth: 600, width: '95%' }}>
              <header className="record-dialog-header">
                <div>
                  <h2>
                    {editingVar
                      ? `Editar Variable Metrológica · ${text(editingVar, 'variable')}`
                      : 'Agregar Nueva Variable Metrológica'}
                  </h2>
                  <p>Define los rangos, tolerancia MEP, resolución y puntos nominales de calibración.</p>
                </div>
                <button type="button" className="icon-button" onClick={() => setModalOpen(false)}>
                  <X size={18} />
                </button>
              </header>
              <form
                key={editingVar ? text(editingVar, 'id') : 'new-var'}
                onSubmit={handleSaveVar}
                className="record-dialog-body"
              >
                {errorVar && <div className="portal-error" style={{ marginBottom: 12 }}>{errorVar}</div>}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <label className="form-field">
                    <span>Variable (Equipo y Parámetro) *</span>
                    <input
                      name="variable"
                      defaultValue={text(editingVar, 'variable')}
                      required
                      placeholder="Ej. Bascula digital Kg"
                    />
                  </label>
                  <label className="form-field">
                    <span>Unidad de Medida *</span>
                    <input
                      name="unidad"
                      defaultValue={text(editingVar, 'unidad')}
                      required
                      placeholder="Ej. Kg, mmHg, BPM, °C..."
                    />
                  </label>
                  <label className="form-field">
                    <span>Rango de Medición *</span>
                    <input
                      name="rango_medicion"
                      defaultValue={text(editingVar, 'rango_medicion')}
                      required
                      placeholder="Ej. 0 a 180"
                    />
                  </label>
                  <label className="form-field">
                    <span>Rango de Calibración *</span>
                    <input
                      name="rango_calibracion"
                      defaultValue={text(editingVar, 'rango_calibracion')}
                      required
                      placeholder="Ej. 20 a 150"
                    />
                  </label>
                  <label className="form-field">
                    <span>MEP (Error Máximo Permitido ±) *</span>
                    <input
                      type="number"
                      step="0.01"
                      name="mep"
                      defaultValue={editingVar ? text(editingVar, 'mep') : ''}
                      placeholder="Ej. 2.0"
                      required
                    />
                  </label>
                  <label className="form-field">
                    <span>División de Escala (Resolución) *</span>
                    <input
                      type="number"
                      step="0.01"
                      name="division_escala"
                      defaultValue={editingVar ? text(editingVar, 'division_escala') : ''}
                      placeholder="Ej. 0.1"
                      required
                    />
                  </label>
                </div>
                <label className="form-field" style={{ marginTop: 10 }}>
                  <span>Puntos Nominales de Calibración (Separados por coma) *</span>
                  <input
                    name="puntos_calibracion"
                    defaultValue={defaultPts}
                    placeholder="Ej. 60, 100, 150"
                    required
                  />
                </label>
                <footer className="record-dialog-footer" style={{ marginTop: 14 }}>
                  <button type="button" className="button button-secondary" onClick={() => setModalOpen(false)}>
                    Cancelar
                  </button>
                  <button type="submit" className="button button-primary" disabled={busyVar}>
                    {busyVar ? 'Guardando…' : editingVar ? 'Guardar Cambios' : 'Guardar Variable'}
                  </button>
                </footer>
              </form>
            </div>
          </div>
        )}
      </div>
    )
  }

  // Modo 'rutinas' (Protocolos Preventivos)
  const protRows = data.protocolosPreventivos.rows.filter(
    p =>
      !q ||
      text(p, 'equipo_tipo').toLowerCase().includes(q) ||
      text(p, 'rutina').toLowerCase().includes(q) ||
      text(p, 'texto_completo').toLowerCase().includes(q),
  )

  function openNewRutina() {
    setEditingVar(null)
    setErrorVar('')
    setModalOpen(true)
  }

  function openEditRutina(p: DataRow) {
    setEditingVar(p)
    setErrorVar('')
    setModalOpen(true)
  }

  async function handleSaveRutina(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    setBusyVar(true)
    setErrorVar('')
    try {
      const eq = String(form.get('equipo_tipo') ?? '').trim().toUpperCase()
      const rut = String(form.get('rutina') ?? '').trim()
      if (!eq || !rut) {
        throw new Error('Completa el nombre de la familia/equipo y las actividades del protocolo.')
      }
      await saveRecord(
        'protocolosPreventivos',
        {
          equipo_tipo: eq,
          rutina: rut,
          texto_completo: `${eq}: ${rut}`,
        },
        editingVar ? text(editingVar, 'id') : undefined,
      )
      setModalOpen(false)
      setEditingVar(null)
      onRefresh()
    } catch (err) {
      setErrorVar(errorMessage(err))
    } finally {
      setBusyVar(false)
    }
  }

  async function handleDeleteRutina(p: DataRow) {
    if (!window.confirm(`¿Eliminar el protocolo preventivo de "${text(p, 'equipo_tipo')}"?`)) return
    try {
      await deleteRecord('protocolosPreventivos', text(p, 'id'))
      onRefresh()
    } catch (err) {
      alert(errorMessage(err))
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <section className="panel" style={{ padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 17 }}>Rutinas y Protocolos de Mantenimiento Preventivo ({protRows.length})</h2>
          <p style={{ margin: '3px 0 0', color: '#64748b', fontSize: 12.5 }}>
            Protocolos técnicos estandarizados por familia de equipo biomédico utilizados al generar reportes de mantenimiento.
          </p>
        </div>
        <button className="button button-primary" onClick={openNewRutina}>
          <Plus size={15} /> Nuevo Protocolo Preventivo
        </button>
      </section>

      <section className="panel records-panel">
        <div className="table-scroll">
          <table className="records-table">
            <thead>
              <tr>
                <th style={{ width: 220 }}>Familia / Tipo de Equipo</th>
                <th>Actividades de la Rutina Preventiva</th>
                <th style={{ width: 150 }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {protRows.map(p => (
                <tr key={text(p, 'id')}>
                  <td style={{ whiteSpace: 'normal', wordBreak: 'break-word' }}>
                    <strong>{text(p, 'equipo_tipo')}</strong>
                  </td>
                  <td style={{ whiteSpace: 'normal', wordBreak: 'break-word', lineHeight: 1.55 }}>
                    {text(p, 'rutina')}
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        className="button button-secondary"
                        title="Editar rutina preventiva"
                        style={{ minHeight: 28, padding: '3px 9px', fontSize: 11.5 }}
                        onClick={() => openEditRutina(p)}
                      >
                        <Pencil size={13} /> Editar
                      </button>
                      <button
                        type="button"
                        className="button button-secondary"
                        title="Eliminar rutina preventiva"
                        style={{ minHeight: 28, padding: '3px 8px', fontSize: 11.5, color: '#B91C1C' }}
                        onClick={() => void handleDeleteRutina(p)}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {modalOpen && (
        <div className="record-dialog-backdrop" role="dialog" aria-modal="true">
          <div className="record-dialog" style={{ maxWidth: 620, width: '95%' }}>
            <header className="record-dialog-header">
              <div>
                <h2>
                  {editingVar
                    ? `Editar Protocolo Preventivo · ${text(editingVar, 'equipo_tipo')}`
                    : 'Agregar Protocolo de Mantenimiento Preventivo'}
                </h2>
                <p>Define el nombre de la familia o tipo de equipo y las actividades técnicas de su rutina.</p>
              </div>
              <button type="button" className="icon-button" onClick={() => setModalOpen(false)}>
                <X size={18} />
              </button>
            </header>
            <form
              key={editingVar ? text(editingVar, 'id') : 'new-rutina'}
              onSubmit={handleSaveRutina}
              className="record-dialog-body"
            >
              {errorVar && <div className="portal-error" style={{ marginBottom: 12 }}>{errorVar}</div>}
              <label className="form-field">
                <span>Nombre del Equipo / Familia *</span>
                <input
                  name="equipo_tipo"
                  defaultValue={text(editingVar, 'equipo_tipo')}
                  required
                  placeholder="Ej. DESFIBRILADOR"
                />
              </label>
              <label className="form-field" style={{ marginTop: 10 }}>
                <span>Actividades del Protocolo Preventivo *</span>
                <textarea
                  name="rutina"
                  rows={5}
                  defaultValue={text(editingVar, 'rutina')}
                  required
                  placeholder="Prueba funcionamiento inicial, limpieza integral externa e interna, verificación de descarga..."
                />
              </label>
              <footer className="record-dialog-footer" style={{ marginTop: 14 }}>
                <button type="button" className="button button-secondary" onClick={() => setModalOpen(false)}>
                  Cancelar
                </button>
                <button type="submit" className="button button-primary" disabled={busyVar}>
                  {busyVar ? 'Guardando…' : editingVar ? 'Guardar Cambios' : 'Guardar Protocolo'}
                </button>
              </footer>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

// 5. Información Documentada (Control de versiones, archivos históricos y vigencia cada 2 años estilo SARLAFT / PESV)
type DocSelection = {
  id: string
  create: boolean
  edit: boolean
}

const validityStyles: Record<ValidityTone, { bg: string; color: string; dot: string; border: string }> = {
  current: { bg: '#DCFCE7', color: '#15803D', dot: '#22C55E', border: '#86EFAC' },
  'six-months': { bg: '#FEF9C3', color: '#A16207', dot: '#EAB308', border: '#FDE047' },
  'three-months': { bg: '#FFEDD5', color: '#C2410C', dot: '#F97316', border: '#FDBA74' },
  expired: { bg: '#FEE2E2', color: '#B91C1C', dot: '#EF4444', border: '#FCA5A5' },
  unknown: { bg: '#F1F5F9', color: '#475569', dot: '#94A3B8', border: '#CBD5E1' },
}

function DocumentTimer({ date, today }: { date: string; today: string }) {
  const status = documentValidity(date, today)
  const palette = validityStyles[status.tone]
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '3px 10px',
            borderRadius: 9999,
            fontSize: 11,
            fontWeight: 700,
            background: palette.bg,
            color: palette.color,
            border: `1px solid ${palette.border}`,
          }}
        >
          <span
            style={{
              width: 7,
              height: 7,
              borderRadius: '50%',
              background: palette.dot,
              display: 'inline-block',
            }}
          />
          {status.label}
        </span>
        <span style={{ fontSize: 11.5, fontWeight: 700, color: '#1E293B' }}>{status.countdown}</span>
      </div>
      {status.due && (
        <small style={{ fontSize: 11, color: '#64748B' }}>
          Actualizar a más tardar: <strong>{dateLabel(status.due)}</strong>
        </small>
      )}
    </div>
  )
}

export function DocumentsAndActivitiesModule({
  data,
  user,
  query = '',
  onRefresh,
}: {
  data: DashboardData
  user?: Profile
  query?: string
  onRefresh: () => void
}) {
  const [selection, setSelection] = useState<DocSelection | null>(null)
  const [page, setPage] = useState(0)
  const today = new Date().toISOString().slice(0, 10)

  // Formularios del modal de expediente documental
  const [codigo, setCodigo] = useState('')
  const [tipo, setTipo] = useState<string>('manual')
  const [titulo, setTitulo] = useState('')
  const [fechaDocumento, setFechaDocumento] = useState(today)
  const [notasCambio, setNotasCambio] = useState('')
  const [archivo, setArchivo] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const term = query.trim().toLowerCase()
  const items = data.documentosBiomedicos.rows
    .filter(item =>
      [text(item, 'codigo'), text(item, 'titulo'), typeLabel(text(item, 'tipo_documento'))].some(v =>
        v.toLowerCase().includes(term),
      ),
    )
    .sort((a, b) => text(a, 'codigo').localeCompare(text(b, 'codigo'), 'es', { numeric: true }))

  const pages = Math.max(1, Math.ceil(items.length / 20))
  const currentPage = Math.min(page, pages - 1)

  const selectedDoc = selection && !selection.create
    ? data.documentosBiomedicos.rows.find(d => text(d, 'id') === selection.id) ?? null
    : null

  const versionesDelDoc = selectedDoc
    ? data.documentosVersiones.rows
        .filter(
          v =>
            text(v, 'documento_id') === text(selectedDoc, 'id') ||
            text(v, 'codigo') === text(selectedDoc, 'codigo'),
        )
        .sort((a, b) => Number(b.revision ?? 0) - Number(a.revision ?? 0))
    : []

  function openNewDocument() {
    setError('')
    setMessage('')
    setCodigo('')
    setTipo('manual')
    setTitulo('')
    setFechaDocumento(today)
    setNotasCambio('')
    setArchivo(null)
    setSelection({ id: 'new', create: true, edit: true })
  }

  function openDocumentDialog(doc: DataRow, editMode: boolean) {
    setError('')
    setMessage('')
    setCodigo(text(doc, 'codigo'))
    const rawTipo = text(doc, 'tipo_documento').toLowerCase()
    setTipo(Object.hasOwn(documentTypes, rawTipo) ? rawTipo : 'manual')
    setTitulo(text(doc, 'titulo'))
    setFechaDocumento(text(doc, 'fecha_aprobacion') || today)
    setNotasCambio('')
    setArchivo(null)
    setSelection({ id: text(doc, 'id'), create: false, edit: editMode })
  }

  async function handleSaveVersion(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!selection) return
    setError('')
    setMessage('')

    const cleanCodigo = codigo.trim().toUpperCase()
    if (!/^[A-Z0-9_-]{1,50}$/.test(cleanCodigo)) {
      setError('Código: usa entre 1 y 50 letras, números, guiones o guiones bajos, sin espacios (ej. IBM-M-01).')
      return
    }
    const cleanTitulo = titulo.trim()
    if (cleanTitulo.length < 2 || cleanTitulo.length > 240) {
      setError('El título del documento debe tener entre 2 y 240 caracteres.')
      return
    }
    if (!fechaDocumento) {
      setError('Indica una fecha de creación o actualización válida.')
      return
    }
    const cleanNotas = notasCambio.trim()
    if (cleanNotas.length < 20) {
      setError('Describe el registro o cambio con al menos 20 caracteres para conservar la trazabilidad.')
      return
    }
    if (!archivo || !archivo.size || archivo.size > documentMaxBytes) {
      setError('Carga el archivo final de esta versión (PDF, Word, Excel o imagen · máximo 10 MB).')
      return
    }

    setBusy(true)
    try {
      const prevRevision = selectedDoc ? Number(selectedDoc.revision ?? 1) : 0
      const nextRevision = selection.create ? 1 : prevRevision + 1
      const fileUrl = await uploadBiomedicoFile(
        `documentos_controlados/${cleanCodigo}/v${nextRevision}`,
        archivo,
      )
      const autorNombre = user?.nombre_completo || user?.correo || 'Ingeniería Biomédica'
      const autorCorreo = user?.correo || ''

      const savedDoc = await saveRecord(
        'documentosBiomedicos',
        {
          codigo: cleanCodigo,
          titulo: cleanTitulo,
          tipo_documento: tipo,
          version: String(nextRevision),
          revision: nextRevision,
          vigente: true,
          fecha_aprobacion: fechaDocumento,
          url_recuperacion: fileUrl,
          archivo_nombre: archivo.name,
          notas_cambio: cleanNotas,
          autor_nombre: autorNombre,
          actualizado_en: new Date().toISOString(),
        },
        selection.create ? undefined : selection.id,
      )

      const docId = text(savedDoc, 'id')
      await saveRecord('documentosVersiones', {
        documento_id: docId,
        revision: nextRevision,
        numero_version: String(nextRevision),
        codigo: cleanCodigo,
        titulo: cleanTitulo,
        tipo_documento: tipo,
        fecha_aprobacion: fechaDocumento,
        notas_cambio: cleanNotas,
        archivo_nombre: archivo.name,
        url_recuperacion: fileUrl,
        autor_nombre: autorNombre,
        autor_correo: autorCorreo,
      })

      setArchivo(null)
      setNotasCambio('')
      setMessage(`Versión ${nextRevision} guardada. Los datos y archivos anteriores se conservan en el historial.`)
      setSelection({ id: docId, create: false, edit: false })
      onRefresh()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Barra superior informativa idéntica en estructura a SARLAFT / PESV */}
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
            Información Documentada · Control de Versiones
          </h2>
          <p style={{ margin: '4px 0 0', color: '#475569', fontSize: 12.5 }}>
            Repositorio privado · Cada actualización conserva sus datos y el archivo anterior (PDF, Word, Excel o imagen).
          </p>
        </div>
        <button className="button button-primary" onClick={openNewDocument}>
          <FilePlus2 size={16} /> Nuevo documento
        </button>
      </section>

      {/* Leyenda del semáforo de vigencia a 2 años */}
      <div
        style={{
          padding: '10px 16px',
          borderRadius: 12,
          background: '#EBFEFF',
          border: '1px solid #13D3F766',
          fontSize: 12,
          color: '#003333',
          fontWeight: 600,
        }}
      >
        Actualización cada 2 años desde la fecha documental de la última versión.{' '}
        <span style={{ color: '#15803D' }}>● Verde: más de 6 meses</span> ·{' '}
        <span style={{ color: '#A16207' }}>● Amarillo: hasta 6 meses</span> ·{' '}
        <span style={{ color: '#C2410C' }}>● Naranja: hasta 3 meses</span> ·{' '}
        <span style={{ color: '#B91C1C' }}>● Rojo: vencido</span>.
      </div>

      {/* Tabla principal de Documentos Controlados */}
      <section className="panel records-panel">
        <div className="records-toolbar">
          <div>
            <h2>Documentos controlados</h2>
            <p>
              {items.length} {items.length === 1 ? 'documento' : 'documentos'}
              {term ? ' coincidentes' : ''}
            </p>
          </div>
        </div>

        <div className="table-scroll">
          <table className="records-table" aria-label="Documentos controlados">
            <thead>
              <tr>
                <th>Código</th>
                <th>Título</th>
                <th>Tipo / versión</th>
                <th>Fecha del documento</th>
                <th>Vigencia y tiempo restante</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {items.slice(currentPage * 20, (currentPage + 1) * 20).map(item => {
                const rev = Number(item.revision ?? item.version ?? 1)
                return (
                  <tr key={text(item, 'id')}>
                    <td>
                      <strong style={{ color: '#0A2540' }}>{text(item, 'codigo')}</strong>
                    </td>
                    <td style={{ whiteSpace: 'normal', maxWidth: 320 }}>
                      <strong>{text(item, 'titulo')}</strong>
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 3, alignItems: 'flex-start' }}>
                        <span>{typeLabel(text(item, 'tipo_documento'))}</span>
                        <span
                          style={{
                            padding: '2px 8px',
                            borderRadius: 6,
                            background: '#EBFEFF',
                            color: '#007DFC',
                            fontWeight: 700,
                            fontSize: 11,
                          }}
                        >
                          {rev > 0 ? `v${rev}` : 'v1'}
                        </span>
                      </div>
                    </td>
                    <td>{dateLabel(text(item, 'fecha_aprobacion'))}</td>
                    <td>
                      <DocumentTimer date={text(item, 'fecha_aprobacion')} today={today} />
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="button button-secondary"
                          style={{ minHeight: 30, padding: '4px 11px', fontSize: 11.5 }}
                          onClick={() => openDocumentDialog(item, false)}
                        >
                          <History size={14} /> Ver archivo e historial
                        </button>
                        <button
                          type="button"
                          className="button button-primary"
                          style={{ minHeight: 30, padding: '4px 12px', fontSize: 11.5 }}
                          onClick={() => openDocumentDialog(item, true)}
                        >
                          <Pencil size={14} /> Actualizar documento
                        </button>
                        {text(item, 'url_recuperacion') && (
                          <a
                            href={text(item, 'url_recuperacion')}
                            target="_blank"
                            rel="noreferrer"
                            className="button button-secondary"
                            style={{ minHeight: 30, padding: '4px 11px', fontSize: 11.5, textDecoration: 'none' }}
                          >
                            <Eye size={14} /> Ver archivo
                          </a>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {!items.length && (
          <div className="empty-state">
            <FileText size={24} />
            <strong>{term ? 'No hay documentos coincidentes.' : 'Aún no hay documentos registrados.'}</strong>
            <p style={{ margin: '4px 0 12px', fontSize: 12.5, color: '#64748b' }}>
              Haz clic en &ldquo;Nuevo documento&rdquo; para cargar la Versión 1 con control de vigencia a 2 años.
            </p>
          </div>
        )}

        <div className="table-footer">
          <span>
            Página {currentPage + 1} de {pages}
          </span>
          <div className="pagination">
            <button
              type="button"
              className="button button-secondary"
              disabled={currentPage === 0}
              onClick={() => setPage(p => Math.max(0, p - 1))}
            >
              Anterior
            </button>
            <button
              type="button"
              className="button button-secondary"
              disabled={currentPage + 1 >= pages}
              onClick={() => setPage(p => Math.min(pages - 1, p + 1))}
            >
              Siguiente
            </button>
          </div>
        </div>
      </section>

      {/* EXPEDIENTE DOCUMENTAL Y CONTROL DE VERSIONES (MODAL ESTILO SARLAFT / PESV) */}
      {selection && (
        <div className="record-dialog-backdrop" role="dialog" aria-modal="true">
          <div className="record-dialog" style={{ maxWidth: 920, width: '96%' }}>
            <header className="record-dialog-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: 12,
                    background: '#EBFEFF',
                    color: '#1089FE',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <FileText size={22} />
                </span>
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
                    INFORMACIÓN DOCUMENTADA · CONTROL DE VERSIONES
                  </span>
                  <h2 style={{ marginTop: 2 }}>
                    {selectedDoc
                      ? `${text(selectedDoc, 'codigo')} · ${text(selectedDoc, 'titulo')}`
                      : 'Nuevo documento'}
                  </h2>
                  <p>Repositorio privado · Versiones y trazabilidad de cambios</p>
                </div>
              </div>
              <button
                type="button"
                className="icon-button"
                disabled={busy}
                onClick={() => setSelection(null)}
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
              {error && <div className="portal-error">{error}</div>}
              {message && <div className="portal-success">{message}</div>}

              {selectedDoc && (
                <>
                  {/* Barra de acciones del expediente */}
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 10,
                    }}
                  >
                    <span style={{ fontSize: 12.5, fontWeight: 700, color: '#0A2540' }}>
                      Versión controlada actual: v{Number(selectedDoc.revision ?? selectedDoc.version ?? 1)}
                    </span>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        type="button"
                        className="button button-secondary"
                        disabled={busy}
                        onClick={onRefresh}
                      >
                        <RefreshCw size={14} /> Recargar documento
                      </button>
                      {selection.edit ? (
                        <button
                          type="button"
                          className="button button-secondary"
                          disabled={busy}
                          onClick={() => setSelection({ ...selection, edit: false })}
                        >
                          <History size={14} /> Consultar historial
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="button button-primary"
                          disabled={busy}
                          onClick={() => setSelection({ ...selection, edit: true })}
                        >
                          <FilePlus2 size={14} /> Crear nueva versión
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Información Vigente */}
                  <section
                    style={{
                      padding: 18,
                      borderRadius: 14,
                      background: '#F8FAFC',
                      border: '1px solid #E2E8F0',
                    }}
                  >
                    <h3 style={{ margin: '0 0 12px', fontSize: 14.5, color: '#0A2540', fontWeight: 800 }}>
                      Información vigente
                    </h3>
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                        gap: 12,
                        marginBottom: 14,
                      }}
                    >
                      <div style={{ padding: '10px 12px', background: '#FFFFFF', borderRadius: 10, border: '1px solid #E2E8F0' }}>
                        <div style={{ fontSize: 11, color: '#64748B', fontWeight: 600 }}>Código permanente</div>
                        <strong style={{ fontSize: 13.5, color: '#0A2540' }}>{text(selectedDoc, 'codigo')}</strong>
                      </div>
                      <div style={{ padding: '10px 12px', background: '#FFFFFF', borderRadius: 10, border: '1px solid #E2E8F0' }}>
                        <div style={{ fontSize: 11, color: '#64748B', fontWeight: 600 }}>Tipo</div>
                        <strong style={{ fontSize: 13.5, color: '#0A2540' }}>
                          {typeLabel(text(selectedDoc, 'tipo_documento'))}
                        </strong>
                      </div>
                      <div style={{ padding: '10px 12px', background: '#FFFFFF', borderRadius: 10, border: '1px solid #E2E8F0' }}>
                        <div style={{ fontSize: 11, color: '#64748B', fontWeight: 600 }}>Fecha del documento</div>
                        <strong style={{ fontSize: 13.5, color: '#0A2540' }}>
                          {dateLabel(text(selectedDoc, 'fecha_aprobacion'))}
                        </strong>
                      </div>
                      <div
                        style={{
                          gridColumn: '1 / -1',
                          padding: '10px 12px',
                          background: '#FFFFFF',
                          borderRadius: 10,
                          border: '1px solid #E2E8F0',
                        }}
                      >
                        <div style={{ fontSize: 11, color: '#64748B', fontWeight: 600 }}>Título</div>
                        <strong style={{ fontSize: 13.5, color: '#0A2540' }}>{text(selectedDoc, 'titulo')}</strong>
                      </div>
                    </div>
                    {text(selectedDoc, 'url_recuperacion') && (
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        <a
                          href={text(selectedDoc, 'url_recuperacion')}
                          target="_blank"
                          rel="noreferrer"
                          className="button button-primary"
                          style={{ textDecoration: 'none' }}
                        >
                          <ExternalLink size={14} /> Abrir / Descargar Archivo Vigente
                          {text(selectedDoc, 'archivo_nombre') ? ` (${text(selectedDoc, 'archivo_nombre')})` : ''}
                        </a>
                      </div>
                    )}
                  </section>

                  {/* Plazo de actualización · Cada 2 años */}
                  <section
                    style={{
                      padding: 18,
                      borderRadius: 14,
                      background: '#FFFFFF',
                      border: '1px solid #E2E8F0',
                    }}
                  >
                    <h3 style={{ margin: '0 0 10px', fontSize: 14.5, color: '#0A2540', fontWeight: 800 }}>
                      Plazo de actualización · Cada 2 años
                    </h3>
                    <DocumentTimer date={text(selectedDoc, 'fecha_aprobacion')} today={today} />
                    <p style={{ margin: '8px 0 0', fontSize: 12, color: '#64748B' }}>
                      Calculado desde la fecha documental de la última versión guardada, no desde la fecha de carga del archivo.
                    </p>
                  </section>
                </>
              )}

              {/* Formulario de Creación Inicial (v1) o Nueva Versión (vN+1) */}
              {selection.edit && (
                <form
                  onSubmit={handleSaveVersion}
                  style={{
                    padding: 18,
                    borderRadius: 14,
                    background: '#EBFEFF',
                    border: '1px solid #13D3F788',
                  }}
                >
                  <h3 style={{ margin: '0 0 14px', fontSize: 15, color: '#0A2540', fontWeight: 800 }}>
                    {selection.create
                      ? 'Registro inicial · Versión 1'
                      : `Nueva versión ${Number(selectedDoc?.revision ?? 1) + 1}`}
                  </h3>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    <label className="form-field">
                      <span>Código del documento *</span>
                      <input
                        required
                        readOnly={!selection.create}
                        maxLength={50}
                        value={codigo}
                        onChange={e => setCodigo(e.target.value)}
                        placeholder="Ej. IBM-M-01"
                        style={!selection.create ? { background: '#F1F5F9', fontWeight: 700 } : undefined}
                      />
                      <small style={{ fontSize: 11, color: '#475569' }}>
                        {!selection.create
                          ? 'El código no cambia entre versiones.'
                          : 'Único. Letras, números, guiones y guiones bajos; hasta 50 caracteres.'}
                      </small>
                    </label>

                    <label className="form-field">
                      <span>Tipo de documento *</span>
                      <select value={tipo} onChange={e => setTipo(e.target.value)}>
                        {Object.entries(documentTypes).map(([key, label]) => (
                          <option key={key} value={key}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="form-field" style={{ gridColumn: '1 / -1' }}>
                      <span>Título del documento *</span>
                      <input
                        required
                        minLength={2}
                        maxLength={240}
                        value={titulo}
                        onChange={e => setTitulo(e.target.value)}
                        placeholder="Ej. Manual de Tecnovigilancia y Mantenimiento Biomédico"
                      />
                    </label>

                    <label className="form-field">
                      <span>Fecha de creación o actualización del documento *</span>
                      <input
                        required
                        type="date"
                        min="1900-01-01"
                        max="9999-12-31"
                        value={fechaDocumento}
                        onChange={e => setFechaDocumento(e.target.value)}
                      />
                    </label>

                    <label className="form-field">
                      <span>Archivo final de esta versión (PDF, Word, Excel o imagen · máx. 10 MB) *</span>
                      <input
                        required
                        type="file"
                        accept={documentAcceptAttribute}
                        onChange={e => setArchivo(e.target.files?.[0] ?? null)}
                        style={{ padding: '6px 8px', background: '#FFFFFF' }}
                      />
                    </label>
                  </div>

                  <label className="form-field" style={{ marginTop: 12 }}>
                    <span>Descripción del registro o cambio *</span>
                    <textarea
                      required
                      minLength={20}
                      maxLength={12000}
                      rows={3}
                      value={notasCambio}
                      onChange={e => setNotasCambio(e.target.value)}
                      placeholder="Describe qué se crea o actualiza en esta versión del documento (mínimo 20 caracteres)..."
                    />
                    <small style={{ fontSize: 11, color: '#475569' }}>
                      Mínimo 20 caracteres. Se conservará en el historial junto con el autor y la fecha de guardado.
                    </small>
                  </label>

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginTop: 14,
                      paddingTop: 12,
                      borderTop: '1px solid #13D3F766',
                    }}
                  >
                    <span style={{ fontSize: 12, color: '#003333', fontWeight: 600 }}>
                      {archivo || notasCambio ? 'Listo para guardar nueva versión controlada' : 'Completa los campos y adjunta el archivo'}
                    </span>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        type="button"
                        className="button button-secondary"
                        disabled={busy}
                        onClick={() =>
                          selection.create ? setSelection(null) : setSelection({ ...selection, edit: false })
                        }
                      >
                        Cancelar
                      </button>
                      <button type="submit" className="button button-primary" disabled={busy}>
                        <Upload size={14} />{' '}
                        {busy ? 'Guardando versión…' : 'Guardar versión y archivo'}
                      </button>
                    </div>
                  </div>
                </form>
              )}

              {/* Historial inmutable de versiones y archivos */}
              {selectedDoc && (
                <section
                  style={{
                    padding: 18,
                    borderRadius: 14,
                    background: '#FFFFFF',
                    border: '1px solid #E2E8F0',
                  }}
                >
                  <h3 style={{ margin: '0 0 12px', fontSize: 14.5, color: '#0A2540', fontWeight: 800 }}>
                    Historial de cambios y archivos ({versionesDelDoc.length})
                  </h3>
                  {versionesDelDoc.length === 0 ? (
                    <p style={{ margin: 0, fontSize: 12.5, color: '#64748B' }}>
                      Versión inicial registrada ({dateLabel(text(selectedDoc, 'fecha_aprobacion'))}). Al actualizar el documento se listarán aquí todas las versiones históricas con sus respectivos archivos.
                    </p>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      {versionesDelDoc.map(ver => {
                        const isCurrent =
                          Number(ver.revision) === Number(selectedDoc.revision ?? 1)
                        return (
                          <details
                            key={text(ver, 'id')}
                            open={isCurrent}
                            style={{
                              padding: '12px 14px',
                              borderRadius: 10,
                              border: '1px solid #E2E8F0',
                              background: '#F8FAFC',
                            }}
                          >
                            <summary
                              style={{
                                cursor: 'pointer',
                                fontWeight: 700,
                                color: '#0A2540',
                                fontSize: 13,
                              }}
                            >
                              Versión {text(ver, 'numero_version') || text(ver, 'revision')} ·{' '}
                              {dateLabel(text(ver, 'creado_en').slice(0, 10))} ·{' '}
                              {text(ver, 'autor_nombre') || 'Ingeniería Biomédica'}
                              {isCurrent ? ' · Actual' : ''}
                            </summary>
                            <div
                              style={{
                                display: 'grid',
                                gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                                gap: 10,
                                marginTop: 12,
                                fontSize: 12,
                              }}
                            >
                              <div>
                                <div style={{ color: '#64748B', fontSize: 11 }}>Título de esta versión</div>
                                <strong>{text(ver, 'titulo')}</strong>
                              </div>
                              <div>
                                <div style={{ color: '#64748B', fontSize: 11 }}>Tipo</div>
                                <strong>{typeLabel(text(ver, 'tipo_documento'))}</strong>
                              </div>
                              <div>
                                <div style={{ color: '#64748B', fontSize: 11 }}>Fecha del documento</div>
                                <strong>{dateLabel(text(ver, 'fecha_aprobacion'))}</strong>
                              </div>
                              <div>
                                <div style={{ color: '#64748B', fontSize: 11 }}>Guardado en el sistema</div>
                                <strong>
                                  {text(ver, 'creado_en')
                                    ? new Date(text(ver, 'creado_en')).toLocaleString('es-CO')
                                    : 'Sin fecha'}
                                </strong>
                              </div>
                              <div style={{ gridColumn: 'span 2' }}>
                                <div style={{ color: '#64748B', fontSize: 11 }}>Archivo</div>
                                <strong>{text(ver, 'archivo_nombre') || 'Documento controlado'}</strong>
                              </div>
                              <div style={{ gridColumn: '1 / -1' }}>
                                <div style={{ color: '#64748B', fontSize: 11 }}>Descripción del registro o cambio</div>
                                <p style={{ margin: '3px 0 0', color: '#1E293B', whiteSpace: 'pre-wrap' }}>
                                  {text(ver, 'notas_cambio')}
                                </p>
                              </div>
                            </div>
                            {text(ver, 'url_recuperacion') && (
                              <div style={{ marginTop: 12 }}>
                                <a
                                  href={text(ver, 'url_recuperacion')}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="button button-secondary"
                                  style={{ minHeight: 30, padding: '4px 12px', fontSize: 12, textDecoration: 'none' }}
                                >
                                  <ExternalLink size={13} /> Ver / Descargar Archivo (v{text(ver, 'numero_version')})
                                </a>
                              </div>
                            )}
                          </details>
                        )
                      })}
                    </div>
                  )}
                </section>
              )}
            </div>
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
  const [tituloSoporte, setTituloSoporte] = useState<string>('')
  const [fechaEmision, setFechaEmision] = useState('')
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

    const tituloFinal = tituloSoporte.trim().replace(/\s+/g, ' ')
    if (!tituloFinal) {
      setUploadError('Escribe o selecciona el título del soporte documental.')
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
      setTituloSoporte('')
      setFechaEmision('')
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
                <div style={{ marginBottom: 12 }}>
                  <h3 style={{ margin: 0, fontSize: 14.5, color: '#0A2540', fontWeight: 800 }}>
                    Cargar Nuevo Soporte Documental (PDF)
                  </h3>
                  <p style={{ margin: '2px 0 0', fontSize: 12, color: '#003333' }}>
                    Escribe o selecciona por coincidencia el título del soporte (Contrato, Hoja de Vida, Registro INVIMA, Certificados, etc.).
                  </p>
                </div>

                {uploadError && <div className="portal-error">{uploadError}</div>}

                <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 1fr 1fr 1.2fr', gap: 12, alignItems: 'end' }}>
                  <label className="form-field" style={{ margin: 0 }}>
                    <span>Título del Soporte *</span>
                    <input
                      list="titulos-soporte-personal-list"
                      value={tituloSoporte}
                      onChange={e => setTituloSoporte(e.target.value)}
                      placeholder="Escribe o selecciona el título..."
                      required
                    />
                    <datalist id="titulos-soporte-personal-list">
                      {titulosDinamicos.map(t => (
                        <option key={t} value={t} />
                      ))}
                    </datalist>
                  </label>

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
