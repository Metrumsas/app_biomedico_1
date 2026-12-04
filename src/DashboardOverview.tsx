import {
  AlertTriangle,
  ArrowRight,
  Building2,
  ClipboardCheck,
  Gauge,
  Package,
  ShieldCheck,
  Wrench,
} from 'lucide-react'
import { dateLabel, extractSedesList, text } from './lib/dashboard-data'
import type { DashboardData } from './lib/dashboard-data'

export default function DashboardOverview({
  data,
  onNavigate,
}: {
  data: DashboardData
  onNavigate: (moduleId: string) => void
}) {
  const equipos = data.inventario.rows
  const activos = equipos.filter(e => text(e, 'estado') !== 'Inactivo')
  const inactivos = equipos.filter(e => text(e, 'estado') === 'Inactivo')
  const alDia = activos.filter(e => text(e, 'status_inventario') !== 'Red')
  const pendientes = activos.filter(e => text(e, 'status_inventario') === 'Red')

  const reportes = data.reportesMantenimiento.rows
  const calibraciones = data.calibraciones.rows
  const solicitudesPendientes = data.solicitudes.rows.filter(s => text(s, 'estado') !== 'Completa')
  const repuestosPendientes = data.repuestosCotizar.rows.filter(r => text(r, 'estado') !== 'Entregado')

  const cumplimientoPct = activos.length ? Math.round((alDia.length / activos.length) * 100) : 100

  const sedesList = extractSedesList(data)

  const kpis = [
    {
      label: 'Equipos Biomédicos Activos',
      value: activos.length,
      sub: `${inactivos.length} inactivos / dados de baja`,
      icon: Package,
      tone: '#1089FE',
      bg: '#EBFEFF',
      target: 'inventario',
    },
    {
      label: 'Cumplimiento Preventivo',
      value: `${cumplimientoPct}%`,
      sub: `${alDia.length} al día (Verde) · ${pendientes.length} pendientes (Rojo)`,
      icon: ShieldCheck,
      tone: '#059669',
      bg: '#ECFDF5',
      target: 'cronograma',
    },
    {
      label: 'Reportes de Mantenimiento',
      value: reportes.length,
      sub: `${data.protocolosPreventivos.rows.length} protocolos preventivos cargados`,
      icon: Wrench,
      tone: '#007DFC',
      bg: '#EBFEFF',
      target: 'mantenimiento',
    },
    {
      label: 'Certificados de Calibración',
      value: calibraciones.length,
      sub: `${data.variablesMetrologicas.rows.length} variables metrológicas configuradas`,
      icon: Gauge,
      tone: '#5651A3',
      bg: '#F3F1FC',
      target: 'calibracion',
    },
    {
      label: 'Solicitudes / Tickets Abiertos',
      value: solicitudesPendientes.length,
      sub: `${data.solicitudes.rows.length} solicitudes totales recibidas`,
      icon: AlertTriangle,
      tone: '#D97706',
      bg: '#FEF3C7',
      target: 'solicitudes',
    },
    {
      label: 'Repuestos y Trazabilidades',
      value: `${data.trazabilidades.rows.length} patrones`,
      sub: `${repuestosPendientes.length} repuestos por cotizar / entregar`,
      icon: ClipboardCheck,
      tone: '#003333',
      bg: '#E6FBF4',
      target: 'trazabilidades',
    },
  ]

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Banner Institucional González Flórez */}
      <section
        style={{
          borderRadius: 20,
          padding: '22px 28px',
          color: '#ffffff',
          background:
            'radial-gradient(at 100% 100%, #4EE4B6, transparent 62%), linear-gradient(95deg, #007DFC 0%, #1089FE 52%, #13D3F7 100%)',
          boxShadow: '0 14px 32px -10px rgba(16, 137, 254, 0.30)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 20,
          flexWrap: 'wrap',
        }}
      >
        <div>
          <span
            style={{
              display: 'inline-block',
              fontSize: 10.5,
              fontWeight: 800,
              letterSpacing: '0.09em',
              textTransform: 'uppercase',
              background: 'rgba(255,255,255,0.2)',
              padding: '4px 12px',
              borderRadius: 9999,
              marginBottom: 8,
            }}
          >
            GONZÁLEZ FLÓREZ · RADIOLOGÍA ESPECIALIZADA
          </span>
          <h2 style={{ margin: 0, fontSize: 22, fontWeight: 900, letterSpacing: '-0.02em' }}>
            Tablero de Control · Ingeniería Biomédica y Metrología
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: 13, opacity: 0.92 }}>
            Monitoreo en tiempo real del inventario tecnológico, cronograma preventivo, calibraciones y tickets por sede.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button
            type="button"
            onClick={() => onNavigate('inventario')}
            style={{
              background: '#ffffff',
              color: '#1089FE',
              border: 0,
              borderRadius: 9999,
              padding: '9px 18px',
              fontWeight: 800,
              fontSize: 12,
              cursor: 'pointer',
              boxShadow: '0 6px 16px rgba(10,37,64,0.14)',
            }}
          >
            GESTIONAR INVENTARIO
          </button>
          <button
            type="button"
            onClick={() => onNavigate('mantenimiento')}
            style={{
              background: 'rgba(255,255,255,0.14)',
              color: '#ffffff',
              border: '1.5px solid rgba(255,255,255,0.8)',
              borderRadius: 9999,
              padding: '9px 18px',
              fontWeight: 800,
              fontSize: 12,
              cursor: 'pointer',
            }}
          >
            NUEVO MANTENIMIENTO
          </button>
        </div>
      </section>
      {/* Grid de Indicadores Clave */}
      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 14 }}>
        {kpis.map(k => (
          <article
            key={k.label}
            className="panel"
            onClick={() => onNavigate(k.target)}
            style={{
              padding: '18px 20px',
              cursor: 'pointer',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: 10,
              borderLeft: `4px solid ${k.tone}`,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 12.5, fontWeight: 700, color: '#475569' }}>{k.label}</span>
              <span
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 8,
                  background: k.bg,
                  color: k.tone,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <k.icon size={18} />
              </span>
            </div>
            <div style={{ fontSize: 28, fontWeight: 800, color: '#0f172a', letterSpacing: '-0.03em' }}>
              {k.value}
            </div>
            <div style={{ fontSize: 12, color: '#64748b', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>{k.sub}</span>
              <ArrowRight size={14} style={{ color: k.tone }} />
            </div>
          </article>
        ))}
      </section>

      {/* Distribución por Sedes y Catálogos Base */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.35fr 1fr', gap: 18 }}>
        <section className="panel" style={{ padding: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <div>
              <h2 style={{ margin: 0, fontSize: 16, color: '#007DFC', fontWeight: 800 }}>
                Distribución de Inventario y Mantenimientos por Sede
              </h2>
              <p style={{ margin: '2px 0 0', fontSize: 12, color: '#64748b' }}>
                Sedes clínicas configuradas · González Flórez Radiología Especializada
              </p>
            </div>
            <button className="button button-secondary" onClick={() => onNavigate('inventario')}>
              Ver Inventario <ArrowRight size={14} />
            </button>
          </div>
          {sedesList.length === 0 ? (
            <div
              style={{
                padding: '18px',
                borderRadius: 12,
                background: '#f8fafc',
                border: '1px dashed #cbd5e1',
                color: '#64748b',
                fontSize: 13,
              }}
            >
              Aún no hay sedes ni equipos registrados. A medida que registres equipos biomédicos en{' '}
              <strong>Inventario</strong>, aquí se mostrará automáticamente el resumen por cada sede o servicio.
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 10 }}>
              {sedesList.map(sede => {
                const eqSede = activos.filter(e => text(e, 'sede') === sede)
                const repSede = reportes.filter(r => text(r, 'sede') === sede)
                const calSede = calibraciones.filter(c => text(c, 'sede') === sede)
                return (
                  <div
                    key={sede}
                    onClick={() => onNavigate('inventario')}
                    style={{
                      padding: '12px 14px',
                      borderRadius: 10,
                      background: '#f8fafc',
                      border: '1px solid #e2e8f0',
                      cursor: 'pointer',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        fontWeight: 700,
                        color: '#1e293b',
                        fontSize: 13.5,
                      }}
                    >
                      <Building2 size={14} color="#1089FE" /> {sede}
                    </div>
                    <div style={{ fontSize: 12, color: '#475569', marginTop: 6 }}>
                      <strong>{eqSede.length}</strong> equipos activos
                    </div>
                    <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 2 }}>
                      {repSede.length} mant. · {calSede.length} cal.
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </section>

        <section className="panel" style={{ padding: 20 }}>
          <h2 style={{ margin: '0 0 6px', fontSize: 16, color: '#007DFC', fontWeight: 800 }}>
            Configuración Técnica y Metrológica
          </h2>
          <p style={{ margin: '0 0 14px', fontSize: 12, color: '#64748b' }}>
            Estándares operativos de mantenimiento preventivo, metrología y perfiles autorizados.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div
              onClick={() => onNavigate('rutinas')}
              style={{
                padding: '12px 14px',
                borderRadius: 8,
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                cursor: 'pointer',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <div>
                <strong>{data.protocolosPreventivos.rows.length} Protocolos Preventivos</strong>
                <div style={{ fontSize: 11.5, color: '#64748b' }}>
                  Rutinas por familia de equipo biomédico (Autoclaves, Monitores, Básculas, etc.)
                </div>
              </div>
              <ArrowRight size={15} color="#1089FE" />
            </div>

            <div
              onClick={() => onNavigate('variables')}
              style={{
                padding: '12px 14px',
                borderRadius: 8,
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                cursor: 'pointer',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <div>
                <strong>{data.variablesMetrologicas.rows.length} Variables Metrológicas</strong>
                <div style={{ fontSize: 11.5, color: '#64748b' }}>
                  Rangos de medición, MEP, división de escala y puntos nominales de calibración
                </div>
              </div>
              <ArrowRight size={15} color="#1089FE" />
            </div>

            <div
              onClick={() => onNavigate('personal')}
              style={{
                padding: '12px 14px',
                borderRadius: 8,
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                cursor: 'pointer',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <div>
                <strong>Roles TI y Operativa Configurados</strong>
                <div style={{ fontSize: 11.5, color: '#64748b' }}>
                  Control de Registro INVIMA (RH), firmas digitales y permisos operativos
                </div>
              </div>
              <ArrowRight size={15} color="#1089FE" />
            </div>
          </div>
        </section>
      </div>

      {/* Últimas Actividades Registradas */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18 }}>
        <section className="panel" style={{ padding: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <h2 style={{ margin: 0, fontSize: 15.5 }}>Últimos Reportes de Mantenimiento</h2>
            <button className="portal-link" onClick={() => onNavigate('mantenimiento')}>
              Ver todos <ArrowRight size={13} />
            </button>
          </div>
          {reportes.length === 0 ? (
            <p style={{ fontSize: 12.5, color: '#64748b', margin: 0 }}>
              Aún no hay reportes registrados. Ve a <strong>Mantenimiento</strong> para crear el primero.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {reportes.slice(0, 5).map(r => (
                <div
                  key={text(r, 'id')}
                  style={{
                    padding: '10px 12px',
                    borderRadius: 8,
                    background: '#f8fafc',
                    border: '1px solid #e2e8f0',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <div>
                    <strong>{text(r, 'equipo_nombre')}</strong> ({text(r, 'codigo_inventario')})
                    <div style={{ fontSize: 11.5, color: '#64748b' }}>
                      {text(r, 'sede')} · {text(r, 'servicio')} · Reporte {text(r, 'numero_reporte')}
                    </div>
                  </div>
                  <span style={{ fontSize: 11.5, fontWeight: 600, color: '#15803d' }}>
                    {dateLabel(text(r, 'fecha_ejecucion'))}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="panel" style={{ padding: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <h2 style={{ margin: 0, fontSize: 15.5 }}>Solicitudes de Mantenimiento Recientes</h2>
            <button className="portal-link" onClick={() => onNavigate('solicitudes')}>
              Ir a Solicitudes <ArrowRight size={13} />
            </button>
          </div>
          {data.solicitudes.rows.length === 0 ? (
            <p style={{ fontSize: 12.5, color: '#64748b', margin: 0 }}>
              No hay tickets abiertos en este momento.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {data.solicitudes.rows.slice(0, 5).map(s => (
                <div
                  key={text(s, 'id')}
                  style={{
                    padding: '10px 12px',
                    borderRadius: 8,
                    background: '#f8fafc',
                    border: '1px solid #e2e8f0',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <div>
                    <strong>{text(s, 'radicado')} · {text(s, 'equipo_nombre')}</strong>
                    <div style={{ fontSize: 11.5, color: '#64748b' }}>
                      {text(s, 'sede')} · {text(s, 'servicio')} — {text(s, 'descripcion_falla').slice(0, 55)}
                    </div>
                  </div>
                  <span
                    style={{
                      padding: '2px 8px',
                      borderRadius: 99,
                      fontSize: 11,
                      fontWeight: 700,
                      background: text(s, 'estado') === 'Completa' ? '#dcfce7' : '#fef3c7',
                      color: text(s, 'estado') === 'Completa' ? '#15803d' : '#b45309',
                    }}
                  >
                    {text(s, 'estado')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
