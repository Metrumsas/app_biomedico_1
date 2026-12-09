import { useEffect, useState } from 'react'
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  FileText,
  QrCode,
  Search,
  ShieldCheck,
  Stethoscope,
  Wrench,
} from 'lucide-react'
import { NOMBRES_EQUIPOS_CATALOGO } from './lib/catalogs'
import {
  dateLabel,
  qrImageUrl,
  readLocalSource,
  saveRecord,
  text,
} from './lib/dashboard-data'
import type { DataRow } from './lib/dashboard-data'
import { generarHojaVidaPdf } from './lib/biomedico-pdf'
import { errorMessage, portalRequest } from './lib/portal-api'
import { ImageLightboxModal } from './lib/ImageLightbox'
import type { LightboxImage } from './lib/ImageLightbox'
import { supabase } from './lib/supabase'

export default function PublicIntake({
  kind,
  onNavigate,
}: {
  kind: 'solicitud' | 'qr'
  onNavigate: (path: string) => void
}) {
  return kind === 'qr' ? (
    <PublicQrEquipmentView onNavigate={onNavigate} />
  ) : (
    <PublicMaintenanceRequestForm onNavigate={onNavigate} />
  )
}

function PublicMaintenanceRequestForm({ onNavigate }: { onNavigate: (path: string) => void }) {
  const params = new URLSearchParams(window.location.search)
  const prefillCode = params.get('codigo') || ''
  const prefillName = params.get('equipo') || ''
  const prefillSede = params.get('sede') || ''
  const prefillServicio = params.get('servicio') || ''
  const prefillMarca = params.get('marca') || ''
  const prefillModelo = params.get('modelo') || ''
  const prefillSerie = params.get('serie') || ''

  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [radicado, setRadicado] = useState<{ radicado: string; fecha: string; equipo: string; correo?: string } | null>(null)
  const [codigoBusqueda, setCodigoBusqueda] = useState(prefillCode)
  const [sede, setSede] = useState(prefillSede)
  const [servicio, setServicio] = useState(prefillServicio)
  const [equipoNombre, setEquipoNombre] = useState(prefillName)
  const [marca, setMarca] = useState(prefillMarca)
  const [modelo, setModelo] = useState(prefillModelo)
  const [serie, setSerie] = useState(prefillSerie)

  async function autocompletarPorCodigo() {
    const code = codigoBusqueda.trim()
    if (!code) return
    setError('')
    try {
      if (supabase) {
        const { data, error: rpcErr } = await supabase.rpc('consultar_equipo_qr', { p_codigo: code })
        if (rpcErr) throw rpcErr
        if (data && typeof data === 'object' && 'equipo' in data && data.equipo) {
          const eq = data.equipo as DataRow
          setEquipoNombre(text(eq, 'nombre'))
          setSede(text(eq, 'sede') || 'Principal')
          setServicio(text(eq, 'servicio'))
          setMarca(text(eq, 'marca'))
          setModelo(text(eq, 'modelo'))
          setSerie(text(eq, 'serie'))
          return
        }
      }
      const localInv = readLocalSource('inventario')
      const found = localInv.find(
        r =>
          text(r, 'codigo_interno').toLowerCase() === code.toLowerCase() ||
          text(r, 'codigo_inventario').toLowerCase() === code.toLowerCase(),
      )
      if (found) {
        setEquipoNombre(text(found, 'nombre'))
        setSede(text(found, 'sede') || 'Principal')
        setServicio(text(found, 'servicio'))
        setMarca(text(found, 'marca'))
        setModelo(text(found, 'modelo'))
        setSerie(text(found, 'serie'))
      } else {
        setError('No se encontró un equipo con ese código, pero puedes diligenciar los datos manualmente.')
      }
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    setBusy(true)
    setError('')
    try {
      const payload = {
        sede: String(form.get('sede') ?? sede).trim(),
        servicio: String(form.get('servicio') ?? servicio).trim(),
        solicitante_nombre: String(form.get('solicitante_nombre') ?? '').trim(),
        solicitante_correo: String(form.get('solicitante_correo') ?? '').trim(),
        solicitante_telefono: String(form.get('solicitante_telefono') ?? '').trim(),
        tipo_solicitud: String(form.get('tipo_solicitud') ?? 'Correctivo').trim(),
        prioridad: String(form.get('prioridad') ?? 'Media').trim(),
        codigo_interno: codigoBusqueda.trim(),
        equipo_nombre: equipoNombre.trim() || String(form.get('equipo_nombre') ?? '').trim(),
        marca: marca.trim(),
        modelo: modelo.trim(),
        serie: serie.trim(),
        descripcion_falla: String(form.get('descripcion_falla') ?? '').trim(),
      }

      if (supabase) {
        try {
          const res = await portalRequest<{ ok: boolean; radicado: string; fecha: string }>({
            action: 'submit-maintenance-request',
            ...payload,
          })
          setRadicado({
            radicado: res.radicado,
            fecha: res.fecha,
            equipo: payload.equipo_nombre,
            correo: payload.solicitante_correo,
          })
        } catch {
          const { data, error: rpcErr } = await supabase.rpc('radicar_solicitud_publica', {
            p_sede: payload.sede,
            p_servicio: payload.servicio,
            p_solicitante_nombre: payload.solicitante_nombre,
            p_solicitante_correo: payload.solicitante_correo,
            p_solicitante_telefono: payload.solicitante_telefono,
            p_tipo_solicitud: payload.tipo_solicitud,
            p_prioridad: payload.prioridad,
            p_codigo_interno: payload.codigo_interno,
            p_equipo_nombre: payload.equipo_nombre,
            p_marca: payload.marca,
            p_modelo: payload.modelo,
            p_serie: payload.serie,
            p_descripcion_falla: payload.descripcion_falla,
          })
          if (rpcErr) throw rpcErr
          const res = data as { radicado: string; fecha: string }
          setRadicado({
            radicado: res.radicado,
            fecha: res.fecha,
            equipo: payload.equipo_nombre,
            correo: payload.solicitante_correo,
          })
        }
      } else {
        const genRad = `SOL-${new Date().toISOString().slice(0, 10).replaceAll('-', '')}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`
        const today = new Date().toISOString().slice(0, 10)
        await saveRecord('solicitudes', {
          radicado: genRad,
          fecha: today,
          institucion: 'Metrum SAS',
          ...payload,
          estado: 'Pendiente',
        })
        setRadicado({
          radicado: genRad,
          fecha: today,
          equipo: payload.equipo_nombre,
          correo: payload.solicitante_correo,
        })
      }
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="intake-layout">
      <aside className="intake-intro">
        <button className="portal-link" onClick={() => onNavigate('/')}>
          <ArrowLeft size={15} /> Volver al inicio
        </button>
        <h1>Solicitud de Mantenimiento Biomédico</h1>
        <p>
          Reporta fallas técnicas, solicita diagnósticos o asistencia de ingeniería biomédica en cualquier sede de{' '}
          <strong>González Flórez · Radiología Especializada</strong> sin necesidad de iniciar sesión.
        </p>
        <div className="intake-note">
          <Stethoscope size={20} />
          <div>
            <strong>Respuesta oportuna y trazabilidad</strong>
            <br />
            Al enviar la solicitud recibirás un número de radicado único. El equipo de Ingeniería Biomédica atenderá el caso según el nivel de prioridad clínica.
          </div>
        </div>
      </aside>

      <section className="intake-card">
        {radicado ? (
          <div className="intake-confirmation">
            <CheckCircle2 size={38} />
            <h2>¡Solicitud radicada con éxito!</h2>
            <strong>Radicado N.º: {radicado.radicado}</strong>
            <p>
              Equipo reportado: <strong>{radicado.equipo}</strong> · Fecha: {dateLabel(radicado.fecha)}.
              <br />
              Se ha enviado confirmación al correo <strong>{radicado.correo || 'del solicitante'}</strong> y se notificó al equipo de Ingeniería Biomédica de Metrum SAS. Recibirás también notificación cuando cambie el estado de tu solicitud.
            </p>
            <div style={{ display: 'flex', gap: 10, marginTop: 10 }}>
              <button className="button button-primary" onClick={() => setRadicado(null)}>
                Radicar otra solicitud
              </button>
              <button className="button button-secondary" onClick={() => onNavigate('/')}>
                Ir al portal principal
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <h2>Formulario de Reporte Técnico</h2>
            <p className="intake-subtitle">
              Si tienes el código interno o etiqueta QR del equipo (ej. EB-1 o 1A9022026), ingrésalo para autocompletar los datos.
            </p>

            {error && (
              <div className="portal-error" role="alert">
                {error}
              </div>
            )}

            <h3>1. Identificación del Equipo (Opcional por Código QR / Activo)</h3>
            <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end', marginBottom: 16 }}>
              <label className="form-field" style={{ flex: 1, margin: 0 }}>
                <span>Código Interno o N.º de Inventario (Ej. EB-225, 225A9022026)</span>
                <input
                  value={codigoBusqueda}
                  onChange={e => setCodigoBusqueda(e.target.value)}
                  placeholder="Ingresa el código si lo conoces"
                />
              </label>
              <button type="button" className="button button-secondary" onClick={autocompletarPorCodigo}>
                <Search size={15} /> Buscar equipo
              </button>
            </div>

            <div className="form-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              <label className="form-field">
                <span>Nombre del equipo biomédico *</span>
                <input
                  name="equipo_nombre"
                  list="catalogo-equipos-publico"
                  value={equipoNombre}
                  onChange={e => setEquipoNombre(e.target.value)}
                  placeholder="Ej. Monitor de signos vitales, Báscula..."
                  required
                />
                <datalist id="catalogo-equipos-publico">
                  {NOMBRES_EQUIPOS_CATALOGO.map(item => (
                    <option key={item} value={item} />
                  ))}
                </datalist>
              </label>
              <label className="form-field">
                <span>Sede *</span>
                <input
                  name="sede"
                  value={sede}
                  onChange={e => setSede(e.target.value)}
                  placeholder="Ej. Sede Bucaramanga, Sede Socorro..."
                  required
                />
              </label>
              <label className="form-field">
                <span>Servicio / Consultorio / Área *</span>
                <input
                  name="servicio"
                  value={servicio}
                  onChange={e => setServicio(e.target.value)}
                  placeholder="Ej. Consultorio 1, Cirugía, Laboratorio..."
                  required
                />
              </label>
              <label className="form-field">
                <span>Marca / Modelo / Serie</span>
                <input
                  value={[marca, modelo, serie].filter(Boolean).join(' · ')}
                  onChange={e => setMarca(e.target.value)}
                  placeholder="Opcional"
                />
              </label>
            </div>

            <h3>2. Datos del Solicitante y Detalle de la Falla</h3>
            <div className="form-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              <label className="form-field">
                <span>Nombres y Apellidos *</span>
                <input name="solicitante_nombre" placeholder="Nombre de quien reporta" required />
              </label>
              <label className="form-field">
                <span>Correo electrónico *</span>
                <input name="solicitante_correo" type="email" placeholder="correo@entidad.com" required />
              </label>
              <label className="form-field">
                <span>Teléfono / Extensión</span>
                <input name="solicitante_telefono" placeholder="Ej. 3180000000" />
              </label>
              <label className="form-field">
                <span>Tipo de solicitud *</span>
                <select name="tipo_solicitud" defaultValue="Correctivo">
                  <option value="Correctivo">Mantenimiento Correctivo (Falla)</option>
                  <option value="Diagnostico">Diagnóstico Técnico</option>
                  <option value="Preventivo">Solicitud de Preventivo</option>
                  <option value="Instalacion">Instalación / Traslado</option>
                </select>
              </label>
              <label className="form-field">
                <span>Prioridad Clínica *</span>
                <select name="prioridad" defaultValue="Media">
                  <option value="Baja">Baja (No detiene el servicio)</option>
                  <option value="Media">Media (Requiere revisión pronta)</option>
                  <option value="Alta">Alta (Equipo crítico con falla parcial)</option>
                  <option value="Crítica">Crítica (Equipo fuera de servicio en área crítica)</option>
                </select>
              </label>
            </div>

            <label className="form-field" style={{ marginTop: 12 }}>
              <span>Descripción detallada de la falla o solicitud *</span>
              <textarea
                name="descripcion_falla"
                rows={4}
                placeholder="Describe qué ocurre con el equipo, mensajes de error o daño presentado..."
                required
              />
            </label>

            <button
              type="submit"
              className="button button-primary"
              style={{ width: '100%', marginTop: 18 }}
              disabled={busy}
            >
              <Wrench size={16} /> {busy ? 'Radicando solicitud…' : 'Radicar Solicitud de Mantenimiento'}
            </button>
          </form>
        )}
      </section>
    </div>
  )
}

function PublicQrEquipmentView({ onNavigate }: { onNavigate: (path: string) => void }) {
  const params = new URLSearchParams(window.location.search)
  const initialCode = params.get('codigo') || ''
  const [codigo, setCodigo] = useState(initialCode)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [lightbox, setLightbox] = useState<LightboxImage | null>(null)
  const [result, setResult] = useState<{
    equipo: DataRow
    reportes: DataRow[]
    calibraciones: DataRow[]
    anexos: DataRow[]
  } | null>(null)

  async function buscarEquipo(codeToSearch: string) {
    const clean = codeToSearch.trim()
    if (!clean) return
    setLoading(true)
    setError('')
    try {
      if (supabase) {
        const { data, error: rpcErr } = await supabase.rpc('consultar_equipo_qr', { p_codigo: clean })
        if (rpcErr) throw rpcErr
        if (data && typeof data === 'object' && 'equipo' in data && data.equipo) {
          const typed = data as {
            equipo: DataRow
            reportes: DataRow[]
            calibraciones: DataRow[]
            anexos: DataRow[]
          }
          setResult(typed)
          return
        }
      }

      const inv = readLocalSource('inventario')
      const equipo = inv.find(
        r =>
          text(r, 'codigo_interno').toLowerCase() === clean.toLowerCase() ||
          text(r, 'codigo_inventario').toLowerCase() === clean.toLowerCase() ||
          text(r, 'id') === clean,
      )
      if (!equipo) {
        setResult(null)
        setError(`No se encontró ningún equipo registrado con el código "${clean}".`)
        return
      }
      const eqId = text(equipo, 'id')
      const eqCode = text(equipo, 'codigo_interno')
      const reportes = readLocalSource('reportesMantenimiento').filter(
        r => text(r, 'inventario_id') === eqId || text(r, 'codigo_interno') === eqCode,
      )
      const calibraciones = readLocalSource('calibraciones').filter(
        c => text(c, 'inventario_id') === eqId || text(c, 'codigo_interno') === eqCode,
      )
      const anexos = readLocalSource('inventarioAnexos').filter(
        a => text(a, 'inventario_id') === eqId || text(a, 'codigo_interno') === eqCode,
      )
      setResult({ equipo, reportes, calibraciones, anexos })
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (initialCode) {
      void buscarEquipo(initialCode)
    }
  }, [initialCode])

  const eq = result?.equipo

  return (
    <div className="intake-layout">
      <aside className="intake-intro">
        <button className="portal-link" onClick={() => onNavigate('/')}>
          <ArrowLeft size={15} /> Volver al inicio
        </button>
        <h1>Consulta Pública por Código QR</h1>
        <p>
          Verifica en tiempo real la hoja de vida del equipo biomédico, su estado operativo, último mantenimiento,
          certificado de calibración y reporta fallas directamente desde el servicio.
        </p>
        <div className="intake-note">
          <QrCode size={22} />
          <div>
            <strong>Habilitación y Auditoría</strong>
            <br />
            Cada etiqueta QR adherida al equipo permite consultar sus soportes técnicos (INVIMA, manuales, reportes y
            certificados) durante visitas de habilitación.
          </div>
        </div>
      </aside>

      <section className="intake-card">
        <h2>Consultar Ficha Técnica de Equipo</h2>
        <p className="intake-subtitle">Ingresa el código interno o código de activo (Ej. EB-1, EB-225, 225A9022026).</p>

        <form
          onSubmit={e => {
            e.preventDefault()
            void buscarEquipo(codigo)
          }}
          style={{ display: 'flex', gap: 10, marginBottom: 20 }}
        >
          <input
            value={codigo}
            onChange={e => setCodigo(e.target.value)}
            placeholder="Código del equipo biomédico..."
            style={{
              flex: 1,
              minHeight: 42,
              padding: '8px 12px',
              borderRadius: 6,
              border: '1px solid #dce3ee',
              fontSize: 14,
            }}
          />
          <button type="submit" className="button button-primary" disabled={loading}>
            <Search size={16} /> {loading ? 'Consultando…' : 'Consultar'}
          </button>
        </form>

        {error && (
          <div className="portal-error" role="alert">
            {error}
          </div>
        )}

        {eq && result && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 14,
                padding: 18,
                borderRadius: 12,
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
              }}
            >
              <div>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '3px 10px',
                    borderRadius: 99,
                    fontSize: 11.5,
                    fontWeight: 700,
                    background: text(eq, 'status_inventario') === 'Red' ? '#fee2e2' : '#dcfce7',
                    color: text(eq, 'status_inventario') === 'Red' ? '#b91c1c' : '#15803d',
                  }}
                >
                  <ShieldCheck size={13} /> {text(eq, 'estado')} · {text(eq, 'estado_funcionamiento')}
                </span>
                <h3 style={{ margin: '8px 0 4px', border: 0, padding: 0, fontSize: 19, color: '#0f172a' }}>
                  {text(eq, 'nombre')}
                </h3>
                <p style={{ margin: 0, fontSize: 13, color: '#475569' }}>
                  Código Interno: <strong>{text(eq, 'codigo_interno')}</strong> · Activo:{' '}
                  <strong>{text(eq, 'codigo_inventario')}</strong> · Riesgo: <strong>Clase {text(eq, 'nivel_riesgo')}</strong>
                </p>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                {text(eq, 'imagen_url') && (
                  <img
                    src={text(eq, 'imagen_url')}
                    alt={text(eq, 'nombre')}
                    title="Haz clic para ver la fotografía completa"
                    onClick={() =>
                      setLightbox({
                        src: text(eq, 'imagen_url'),
                        title: `Fotografía del Equipo · ${text(eq, 'nombre')}`,
                        subtitle: `${text(eq, 'codigo_interno')} · ${text(eq, 'sede')} · ${text(eq, 'servicio')}`,
                      })
                    }
                    style={{
                      width: 82,
                      height: 82,
                      objectFit: 'cover',
                      borderRadius: 10,
                      border: '1px solid #cbd5e1',
                      background: '#fff',
                      cursor: 'zoom-in',
                    }}
                  />
                )}
                <img
                  src={qrImageUrl(text(eq, 'codigo_interno'), 220)}
                  alt="QR Equipo"
                  title="Haz clic para ampliar la Etiqueta QR"
                  onClick={() =>
                    setLightbox({
                      src: qrImageUrl(text(eq, 'codigo_interno'), 420),
                      title: `Etiqueta QR Oficial · ${text(eq, 'nombre')}`,
                      subtitle: `Código Único: ${text(eq, 'codigo_interno')}`,
                    })
                  }
                  style={{
                    width: 82,
                    height: 82,
                    borderRadius: 10,
                    border: '1px solid #13D3F7',
                    background: '#fff',
                    padding: 4,
                    cursor: 'zoom-in',
                  }}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10 }}>
              {[
                ['Marca / Modelo', `${text(eq, 'marca')} · ${text(eq, 'modelo')}`],
                ['Serie', text(eq, 'serie')],
                ['Registro INVIMA', text(eq, 'registro_invima')],
                ['Sede y Servicio', `${text(eq, 'sede')} · ${text(eq, 'servicio')}`],
                ['Frecuencia Mantenimiento', `${text(eq, 'frecuencia_mantenimiento')} (${text(eq, 'meses_mantenimiento')})`],
                ['Último / Próximo Mant.', `${dateLabel(text(eq, 'ultimo_mantenimiento'))} → ${dateLabel(text(eq, 'proximo_mantenimiento'))}`],
              ].map(([label, val]) => (
                <div
                  key={label}
                  style={{ padding: '10px 12px', background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8 }}
                >
                  <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600 }}>{label}</div>
                  <div style={{ fontSize: 13, color: '#1e293b', fontWeight: 600, marginTop: 2 }}>{val || 'Sin registrar'}</div>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              <button
                type="button"
                className="button button-primary"
                onClick={() => generarHojaVidaPdf(eq, result.reportes, result.calibraciones, result.anexos)}
              >
                <FileText size={15} /> Descargar Hoja de Vida (PDF)
              </button>
              <button
                type="button"
                className="button button-secondary"
                onClick={() =>
                  onNavigate(
                    `/solicitudes/publica?codigo=${encodeURIComponent(text(eq, 'codigo_interno'))}&equipo=${encodeURIComponent(text(eq, 'nombre'))}&sede=${encodeURIComponent(text(eq, 'sede'))}&servicio=${encodeURIComponent(text(eq, 'servicio'))}&marca=${encodeURIComponent(text(eq, 'marca'))}&modelo=${encodeURIComponent(text(eq, 'modelo'))}&serie=${encodeURIComponent(text(eq, 'serie'))}`,
                  )
                }
              >
                <AlertTriangle size={15} /> Reportar Falla de este Equipo
              </button>
            </div>

            <div>
              <h3>Últimos Mantenimientos Ejecutados ({result.reportes.length})</h3>
              {result.reportes.length === 0 ? (
                <p style={{ fontSize: 13, color: '#64748b' }}>Sin reportes de mantenimiento registrados.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {result.reportes.slice(0, 5).map((r, i) => (
                    <div
                      key={i}
                      style={{
                        padding: 12,
                        borderRadius: 8,
                        border: '1px solid #e2e8f0',
                        background: '#f8fafc',
                        fontSize: 12.5,
                      }}
                    >
                      <strong>
                        Reporte {text(r, 'numero_reporte')} · {text(r, 'tipo_mantenimiento')}
                      </strong>{' '}
                      ({dateLabel(text(r, 'fecha_ejecucion'))}) — Estado: <strong>{text(r, 'estado_final_equipo')}</strong>
                      <div style={{ color: '#475569', marginTop: 4 }}>{text(r, 'rutina_mantenimiento')}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      <ImageLightboxModal image={lightbox} onClose={() => setLightbox(null)} />
    </div>
  )
}
