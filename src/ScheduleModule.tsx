import { useState } from 'react'
import {
  AlertTriangle,
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  ShieldAlert,
  Wrench,
} from 'lucide-react'
import { dateLabel, extractSedesList, text } from './lib/dashboard-data'
import type { DashboardData, DataRow } from './lib/dashboard-data'

const MESES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
] as const

type PriorityStatus = {
  rank: 1 | 2 | 3 | 4 // 1 = Sin mantenimiento, 2 = Vencido, 3 = Próximos 15 días, 4 = Próximo (>15 días)
  label: string
  tone: 'red' | 'amber' | 'green'
  daysDiff: number | null
}

function evaluateEquipmentPriority(eq: DataRow, todayStr: string): PriorityStatus {
  const prox = text(eq, 'proximo_mantenimiento').trim()
  const ult = text(eq, 'ultimo_mantenimiento').trim()

  if (!prox && !ult) {
    return {
      rank: 1,
      label: 'Sin mantenimiento realizado',
      tone: 'red',
      daysDiff: null,
    }
  }

  if (!prox) {
    return {
      rank: 1,
      label: 'Sin próximo mantenimiento asignado',
      tone: 'red',
      daysDiff: null,
    }
  }

  const todayDate = new Date(`${todayStr}T12:00:00Z`)
  const proxDate = new Date(`${prox}T12:00:00Z`)
  const diffDays = Math.round((proxDate.getTime() - todayDate.getTime()) / (1000 * 60 * 60 * 24))

  if (prox < todayStr || diffDays < 0) {
    return {
      rank: 2,
      label: `Vencido (${Math.abs(diffDays)} ${Math.abs(diffDays) === 1 ? 'día' : 'días'})`,
      tone: 'red',
      daysDiff: diffDays,
    }
  }

  if (diffDays <= 15) {
    return {
      rank: 3,
      label: diffDays === 0 ? 'Vence hoy' : `Vence en ${diffDays} ${diffDays === 1 ? 'día' : 'días'}`,
      tone: 'amber',
      daysDiff: diffDays,
    }
  }

  return {
    rank: 4,
    label: `Programado (en ${diffDays} días)`,
    tone: 'green',
    daysDiff: diffDays,
  }
}

export default function ScheduleModule({
  data,
  query,
  onQuickMaintenance,
}: {
  data: DashboardData
  query: string
  onQuickMaintenance: (equipo: DataRow) => void
}) {
  const [selectedMes, setSelectedMes] = useState<string>('Todos')
  const [selectedSede, setSelectedSede] = useState<string>('Todas')
  const [calMonth, setCalMonth] = useState(() => new Date().toISOString().slice(0, 7))
  const [selectedDay, setSelectedDay] = useState<string | null>(null)
  const [showAllQueue, setShowAllQueue] = useState<boolean>(false)
  const [showAllStatusQueue, setShowAllStatusQueue] = useState<boolean>(false)

  const sedesList = extractSedesList(data)
  const todayStr = new Date().toISOString().slice(0, 10)

  const activos = data.inventario.rows.filter(e => text(e, 'estado') !== 'Inactivo')
  const programables = activos.filter(
    e => text(e, 'frecuencia_mantenimiento') && text(e, 'frecuencia_mantenimiento') !== 'No aplica',
  )
  const normalizedQuery = query.trim().toLowerCase()

  const matchesSearch = (eq: DataRow) => {
    if (selectedSede !== 'Todas' && text(eq, 'sede') !== selectedSede) return false
    if (!normalizedQuery) return true
    return [
      text(eq, 'codigo_inventario'),
      text(eq, 'codigo_interno'),
      text(eq, 'nombre'),
      text(eq, 'marca'),
      text(eq, 'modelo'),
      text(eq, 'serie'),
      text(eq, 'sede'),
      text(eq, 'servicio'),
      text(eq, 'meses_mantenimiento'),
    ].some(v => v.toLowerCase().includes(normalizedQuery))
  }

  // ---------------------------------------------------------------------------
  // BLOQUE 1: Calendario Mensual Interactivo + Panel Lateral de Prioridades
  // ---------------------------------------------------------------------------
  const monthStart = new Date(`${calMonth}-01T12:00:00Z`)
  const daysInMonth = new Date(
    Date.UTC(monthStart.getUTCFullYear(), monthStart.getUTCMonth() + 1, 0),
  ).getUTCDate()
  const startOffset = monthStart.getUTCDay() // 0 = Domingo

  function moveMonth(delta: number) {
    const next = new Date(monthStart)
    next.setUTCMonth(next.getUTCMonth() + delta)
    setCalMonth(next.toISOString().slice(0, 7))
    setSelectedDay(null)
  }

  const equiposConFechaMes = programables
    .filter(matchesSearch)
    .filter(e => text(e, 'proximo_mantenimiento').startsWith(calMonth))

  const dayMap = equiposConFechaMes.reduce<Record<string, DataRow[]>>((acc, e) => {
    const d = text(e, 'proximo_mantenimiento')
    if (!acc[d]) acc[d] = []
    acc[d].push(e)
    return acc
  }, {})

  const dayItems = selectedDay ? dayMap[selectedDay] ?? [] : []

  // Equipos evaluados completos para el panel lateral de prioridades
  const allEvaluated = programables
    .filter(matchesSearch)
    .map(eq => ({
      eq,
      priority: evaluateEquipmentPriority(eq, todayStr),
    }))
    .sort((a, b) => {
      if (a.priority.rank !== b.priority.rank) return a.priority.rank - b.priority.rank
      const proxA = text(a.eq, 'proximo_mantenimiento') || '0000-00-00'
      const proxB = text(b.eq, 'proximo_mantenimiento') || '0000-00-00'
      if (proxA !== proxB) return proxA.localeCompare(proxB)
      return text(a.eq, 'nombre').localeCompare(text(b.eq, 'nombre'), 'es', { numeric: true })
    })

  // Prioridades para el costado derecho del calendario:
  // - Sin mantenimiento o vencidos (rank 1 y 2)
  // - Próximos a vencer en 15 días (rank 3)
  const urgentesSinMantOVencidos = allEvaluated.filter(
    item => item.priority.rank === 1 || item.priority.rank === 2,
  )
  const urgentesProximos15Dias = allEvaluated.filter(item => item.priority.rank === 3)

  // Bloque 2 (Próximos Vencimientos y Prioridades en Cola):
  // Conserva los equipos sin mantenimiento (rank 1) y los vencidos (rank 2),
  // y en los programados solo incluye los que tienen vencimiento en el mes actual/seleccionado (calMonth).
  const currentMonthPrefix = todayStr.slice(0, 7)
  const evaluatedQueue = allEvaluated.filter(({ eq, priority }) => {
    if (priority.rank === 1 || priority.rank === 2) return true
    const prox = text(eq, 'proximo_mantenimiento').trim()
    return prox.startsWith(calMonth) || prox.startsWith(currentMonthPrefix)
  })

  // Límite de 10 equipos para el Bloque 2 con opción de "Cargar todos"
  const visibleQueue = showAllQueue ? evaluatedQueue : evaluatedQueue.slice(0, 10)

  // ---------------------------------------------------------------------------
  // BLOQUE 2B: Prioridades por Estado Final del Equipo (Requiere correctivo,
  // Equipo no encontrado, Fuera de servicio, etc. Excluye Normal funcionamiento y Sugerencia de baja)
  // ---------------------------------------------------------------------------
  const statusPriorityItems = activos
    .filter(matchesSearch)
    .filter(eq => {
      const ef = text(eq, 'estado_funcionamiento').trim()
      if (!ef) return false
      const lower = ef.toLowerCase()
      return lower !== 'normal funcionamiento' && lower !== 'sugerencia de baja'
    })
    .map(eq => {
      const eqId = text(eq, 'id')
      const eqCode = text(eq, 'codigo_interno')
      const eqReportes = data.reportesMantenimiento.rows
        .filter(r => text(r, 'inventario_id') === eqId || text(r, 'codigo_interno') === eqCode)
        .sort((a, b) => {
          const fa = text(a, 'fecha_ejecucion') || text(a, 'creado_en')
          const fb = text(b, 'fecha_ejecucion') || text(b, 'creado_en')
          return fb.localeCompare(fa)
        })
      const ultimoReporte = eqReportes[0] ?? null
      const observacionesJustificacion = ultimoReporte
        ? text(ultimoReporte, 'observaciones') || text(ultimoReporte, 'diagnostico_fallas') || 'Sin observación registrada en el reporte'
        : 'Estado asignado en el inventario (sin reporte asociado aún)'

      return {
        eq,
        estadoFinal: text(eq, 'estado_funcionamiento').trim(),
        ultimoReporte,
        observacionesJustificacion,
      }
    })

  const visibleStatusQueue = showAllStatusQueue
    ? statusPriorityItems
    : statusPriorityItems.slice(0, 10)

  // ---------------------------------------------------------------------------
  // BLOQUE 3: Cronograma Anual por Meses
  // ---------------------------------------------------------------------------
  const activosFiltradosSede = activos.filter(
    e => selectedSede === 'Todas' || text(e, 'sede') === selectedSede,
  )

  const mesCounts = MESES.reduce<Record<string, number>>((acc, m) => {
    acc[m] = activosFiltradosSede.filter(e =>
      text(e, 'meses_mantenimiento').toLowerCase().includes(m.toLowerCase()),
    ).length
    return acc
  }, {})

  const filteredCronograma = activos.filter(eq => {
    if (
      selectedMes !== 'Todos' &&
      !text(eq, 'meses_mantenimiento').toLowerCase().includes(selectedMes.toLowerCase())
    ) {
      return false
    }
    return matchesSearch(eq)
  })

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* BLOQUE 1: CALENDARIO DE MANTENIMIENTOS + PANEL LATERAL DE PRIORIDADES */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1.65fr 1fr',
          gap: 18,
          alignItems: 'stretch',
        }}
      >
        {/* Izquierda: Calendario Mensual */}
        <section className="panel" style={{ padding: 20, margin: 0 }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 12,
              marginBottom: 14,
            }}
          >
            <div>
              <h2 style={{ margin: 0, fontSize: 17 }}>
                Calendario de Próximos Mantenimientos y Vencimientos
              </h2>
              <p style={{ margin: '3px 0 0', color: '#64748b', fontSize: 12.5 }}>
                Visualiza día a día los equipos que tienen fecha de próximo mantenimiento programada.
              </p>
            </div>
            <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
              <select
                value={selectedSede}
                onChange={e => setSelectedSede(e.target.value)}
                style={{
                  padding: '6px 10px',
                  borderRadius: 8,
                  border: '1px solid #cbd5e1',
                  fontSize: 12.5,
                  background: '#fff',
                }}
              >
                <option value="Todas">Sede: Todas</option>
                {sedesList.map(s => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <button type="button" className="button button-secondary" onClick={() => moveMonth(-1)}>
                <ChevronLeft size={15} />
              </button>
              <strong style={{ minWidth: 125, textAlign: 'center', fontSize: 13 }}>
                {monthStart
                  .toLocaleDateString('es-CO', { month: 'long', year: 'numeric', timeZone: 'UTC' })
                  .toUpperCase()}
              </strong>
              <button type="button" className="button button-secondary" onClick={() => moveMonth(1)}>
                <ChevronRight size={15} />
              </button>
              <button
                type="button"
                className="button button-secondary"
                onClick={() => {
                  setCalMonth(new Date().toISOString().slice(0, 7))
                  setSelectedDay(null)
                }}
              >
                Hoy
              </button>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6 }}>
            {['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'].map(d => (
              <div
                key={d}
                style={{
                  textAlign: 'center',
                  fontSize: 11.5,
                  fontWeight: 700,
                  color: '#64748b',
                  padding: '4px 0',
                }}
              >
                {d}
              </div>
            ))}
            {Array.from({ length: startOffset }).map((_, i) => (
              <div key={`empty-${i}`} style={{ minHeight: 74, background: '#f8fafc', borderRadius: 8 }} />
            ))}
            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const dayNum = String(idx + 1).padStart(2, '0')
              const dateStr = `${calMonth}-${dayNum}`
              const items = dayMap[dateStr] ?? []
              const isSelected = selectedDay === dateStr
              const isToday = dateStr === todayStr
              const isPast = dateStr < todayStr && items.length > 0
              return (
                <div
                  key={dateStr}
                  onClick={() => setSelectedDay(dateStr)}
                  style={{
                    minHeight: 76,
                    padding: 6,
                    borderRadius: 8,
                    border: isSelected
                      ? '2px solid #1089FE'
                      : isToday
                        ? '1.5px solid #007DFC'
                        : '1px solid #e2e8f0',
                    background: items.length
                      ? isPast
                        ? '#fef2f2'
                        : '#f0fdf4'
                      : isToday
                        ? '#EBFEFF'
                        : '#fff',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 3,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span
                      style={{
                        fontWeight: 700,
                        fontSize: 11.5,
                        color: isToday ? '#007DFC' : '#334155',
                      }}
                    >
                      {dayNum}
                    </span>
                    {items.length > 0 && (
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 700,
                          padding: '1px 5px',
                          borderRadius: 99,
                          background: isPast ? '#dc2626' : '#16a34a',
                          color: '#fff',
                        }}
                      >
                        {items.length}
                      </span>
                    )}
                  </div>
                  {items.slice(0, 2).map(eq => (
                    <div
                      key={text(eq, 'id')}
                      style={{
                        fontSize: 10,
                        padding: '2px 4px',
                        borderRadius: 4,
                        background: isPast ? '#fee2e2' : '#dcfce7',
                        color: isPast ? '#991b1b' : '#166534',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        fontWeight: 600,
                      }}
                    >
                      {text(eq, 'nombre')}
                    </div>
                  ))}
                  {items.length > 2 && (
                    <div style={{ fontSize: 9.5, color: '#15803d', fontWeight: 600 }}>
                      +{items.length - 2} más
                    </div>
                  )}
                </div>
              )
            })}
          </div>

          {selectedDay && (
            <div
              style={{
                marginTop: 14,
                padding: 12,
                borderRadius: 8,
                background: '#f8fafc',
                border: '1px solid #cbd5e1',
              }}
            >
              <h3 style={{ margin: '0 0 8px', fontSize: 13.5 }}>
                Equipos programados para el {dateLabel(selectedDay)} ({dayItems.length})
              </h3>
              {dayItems.length === 0 ? (
                <p style={{ margin: 0, fontSize: 12, color: '#64748b' }}>
                  No hay mantenimientos programados en esta fecha.
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {dayItems.map(eq => (
                    <div
                      key={text(eq, 'id')}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '7px 10px',
                        background: '#fff',
                        borderRadius: 6,
                        border: '1px solid #e2e8f0',
                      }}
                    >
                      <div>
                        <strong>
                          {text(eq, 'codigo_interno')} · {text(eq, 'nombre')}
                        </strong>
                        <span style={{ marginLeft: 8, fontSize: 11.5, color: '#64748b' }}>
                          ({text(eq, 'sede')} · {text(eq, 'servicio')})
                        </span>
                      </div>
                      <button
                        type="button"
                        className="button button-primary"
                        style={{ minHeight: 28, padding: '3px 10px', fontSize: 11.5 }}
                        onClick={() => onQuickMaintenance(eq)}
                      >
                        <Wrench size={13} /> Ejecutar
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>

        {/* Derecha: Panel de Prioridades (Vencen en 15 días + Sin mantenimiento o Vencidos) */}
        <section
          className="panel"
          style={{
            padding: 18,
            margin: 0,
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
            maxHeight: 620,
            overflowY: 'auto',
          }}
        >
          <div>
            <h2 style={{ margin: 0, fontSize: 16.5, display: 'flex', alignItems: 'center', gap: 8, color: '#0A2540' }}>
              <ShieldAlert size={18} color="#DC2626" /> Prioridades de Mantenimiento
            </h2>
            <p style={{ margin: '3px 0 0', color: '#64748b', fontSize: 12 }}>
              Equipos sin mantenimiento realizado, con mantenimiento vencido o próximos a vencer en 15 días.
            </p>
          </div>

          {/* Subbloque A: Vencen en los próximos 15 días */}
          <div
            style={{
              borderRadius: 10,
              border: '1px solid #FDE68A',
              background: '#FFFBEB',
              padding: 12,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <strong style={{ fontSize: 12.5, color: '#92400E', display: 'flex', alignItems: 'center', gap: 6 }}>
                <Clock size={14} color="#D97706" /> Vencen en los próximos 15 días
              </strong>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 800,
                  padding: '2px 8px',
                  borderRadius: 99,
                  background: '#FEF3C7',
                  color: '#B45309',
                  border: '1px solid #F59E0B',
                }}
              >
                {urgentesProximos15Dias.length}
              </span>
            </div>

            {urgentesProximos15Dias.length === 0 ? (
              <p style={{ margin: 0, fontSize: 11.5, color: '#92400E' }}>
                Ningún equipo vence en los próximos 15 días.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {urgentesProximos15Dias.map(({ eq, priority }) => (
                  <div
                    key={text(eq, 'id')}
                    style={{
                      background: '#FFFFFF',
                      border: '1px solid #FDE68A',
                      borderRadius: 8,
                      padding: '8px 10px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 8,
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <strong style={{ fontSize: 12, color: '#0A2540', display: 'block' }}>
                        {text(eq, 'nombre')}
                      </strong>
                      <div style={{ fontSize: 11, color: '#64748B' }}>
                        {text(eq, 'sede')} · {text(eq, 'servicio')}
                      </div>
                      <span style={{ fontSize: 11, fontWeight: 700, color: '#B45309' }}>
                        {priority.label} ({dateLabel(text(eq, 'proximo_mantenimiento'))})
                      </span>
                    </div>
                    <button
                      type="button"
                      className="button button-primary"
                      style={{ minHeight: 28, padding: '4px 10px', fontSize: 11.5, flexShrink: 0 }}
                      onClick={() => onQuickMaintenance(eq)}
                    >
                      <Wrench size={12} /> Ejecutar
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Subbloque B: Sin mantenimiento realizado o Mantenimiento Vencido */}
          <div
            style={{
              borderRadius: 10,
              border: '1px solid #FECACA',
              background: '#FEF2F2',
              padding: 12,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <strong style={{ fontSize: 12.5, color: '#991B1B', display: 'flex', alignItems: 'center', gap: 6 }}>
                <AlertTriangle size={14} color="#DC2626" /> Sin mantenimiento o Vencidos
              </strong>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 800,
                  padding: '2px 8px',
                  borderRadius: 99,
                  background: '#FEE2E2',
                  color: '#B91C1C',
                  border: '1px solid #F87171',
                }}
              >
                {urgentesSinMantOVencidos.length}
              </span>
            </div>

            {urgentesSinMantOVencidos.length === 0 ? (
              <p style={{ margin: 0, fontSize: 11.5, color: '#15803D', fontWeight: 600 }}>
                Todos los equipos cuentan con mantenimiento vigente al día.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {urgentesSinMantOVencidos.map(({ eq, priority }) => (
                  <div
                    key={text(eq, 'id')}
                    style={{
                      background: '#FFFFFF',
                      border: '1px solid #FECACA',
                      borderRadius: 8,
                      padding: '8px 10px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 8,
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <strong style={{ fontSize: 12, color: '#0A2540', display: 'block' }}>
                        {text(eq, 'nombre')}
                      </strong>
                      <div style={{ fontSize: 11, color: '#64748B' }}>
                        {text(eq, 'codigo_interno')} · {text(eq, 'sede')} · {text(eq, 'servicio')}
                      </div>
                      <span style={{ fontSize: 11, fontWeight: 700, color: '#B91C1C' }}>
                        ● {priority.label}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="button button-primary"
                      style={{ minHeight: 28, padding: '4px 10px', fontSize: 11.5, flexShrink: 0 }}
                      onClick={() => onQuickMaintenance(eq)}
                    >
                      <Wrench size={12} /> Ejecutar
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* BLOQUE 2: PRÓXIMOS VENCIMIENTOS EN COLA (ORDENADOS: SIN MANTENIMIENTO -> VENCIDOS -> PRÓXIMOS, LÍMITE 10) */}
      <section className="panel records-panel">
        <div
          className="records-toolbar"
          style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}
        >
          <div>
            <h2>
              Próximos Vencimientos y Prioridades en Cola (Mostrando {visibleQueue.length} de {evaluatedQueue.length})
            </h2>
            <p>
              Incluye únicamente: 1.º Sin mantenimiento realizado · 2.º Vencidos · 3.º Programados con vencimiento en el mes ({monthStart.toLocaleDateString('es-CO', { month: 'long', year: 'numeric', timeZone: 'UTC' })}).
            </p>
          </div>
          {evaluatedQueue.length > 10 && (
            <button
              type="button"
              className="button button-secondary"
              onClick={() => setShowAllQueue(prev => !prev)}
            >
              {showAllQueue ? (
                <>
                  <ChevronUp size={15} /> Mostrar solo los primeros 10
                </>
              ) : (
                <>
                  <ChevronDown size={15} /> Cargar todos ({evaluatedQueue.length} equipos)
                </>
              )}
            </button>
          )}
        </div>

        <div className="table-scroll">
          <table className="records-table">
            <thead>
              <tr>
                <th>Estado / Prioridad</th>
                <th>Próxima Fecha</th>
                <th>Código / Activo</th>
                <th>Equipo Biomédico</th>
                <th>Sede / Servicio</th>
                <th>Frecuencia</th>
                <th>Acción</th>
              </tr>
            </thead>
            <tbody>
              {visibleQueue.map(({ eq, priority }) => (
                <tr key={text(eq, 'id')}>
                  <td>
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                        padding: '3px 9px',
                        borderRadius: 99,
                        fontSize: 11,
                        fontWeight: 700,
                        background:
                          priority.tone === 'red'
                            ? '#FEE2E2'
                            : priority.tone === 'amber'
                              ? '#FEF3C7'
                              : '#DCFCE7',
                        color:
                          priority.tone === 'red'
                            ? '#B91C1C'
                            : priority.tone === 'amber'
                              ? '#B45309'
                              : '#15803D',
                      }}
                    >
                      ● {priority.label}
                    </span>
                  </td>
                  <td>
                    <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      <Clock size={13} /> {dateLabel(text(eq, 'proximo_mantenimiento'))}
                    </strong>
                  </td>
                  <td>
                    <strong style={{ color: '#007DFC' }}>{text(eq, 'codigo_interno')}</strong>
                    <div style={{ fontSize: 11, color: '#64748b' }}>
                      Inv: {text(eq, 'codigo_inventario') || 'No registra'}
                    </div>
                  </td>
                  <td>
                    <strong>{text(eq, 'nombre')}</strong>
                    <div style={{ fontSize: 11, color: '#64748b' }}>
                      {text(eq, 'marca')} · {text(eq, 'modelo')} · S/N: {text(eq, 'serie')}
                    </div>
                  </td>
                  <td>
                    <strong>{text(eq, 'sede')}</strong>
                    <div style={{ fontSize: 11.5, color: '#475569' }}>{text(eq, 'servicio')}</div>
                  </td>
                  <td>{text(eq, 'frecuencia_mantenimiento')}</td>
                  <td>
                    <button
                      type="button"
                      className="button button-secondary"
                      style={{ minHeight: 28, padding: '3px 10px', fontSize: 12 }}
                      onClick={() => onQuickMaintenance(eq)}
                    >
                      <Wrench size={13} /> Atender
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {evaluatedQueue.length > 10 && (
          <div style={{ padding: '12px 16px', borderTop: '1px solid #e2e8f0', textAlign: 'center' }}>
            <button
              type="button"
              className="button button-secondary"
              onClick={() => setShowAllQueue(prev => !prev)}
            >
              {showAllQueue ? (
                <>
                  <ChevronUp size={15} /> Contraer a los primeros 10 equipos
                </>
              ) : (
                <>
                  <ChevronDown size={15} /> Cargar todos los {evaluatedQueue.length} equipos en cola
                </>
              )}
            </button>
          </div>
        )}
      </section>

      {/* BLOQUE 2B: PRIORIDADES SEGÚN EL ESTADO FINAL DEL EQUIPO Y JUSTIFICACIÓN TÉCNICA */}
      <section className="panel records-panel">
        <div
          className="records-toolbar"
          style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}
        >
          <div>
            <h2>
              Prioridades por Estado Operativo del Equipo (Mostrando {visibleStatusQueue.length} de {statusPriorityItems.length})
            </h2>
            <p>
              Equipos con estado final pendiente de atención (Requiere correctivo, Equipo no encontrado, Fuera de servicio) y la justificación registrada por el técnico en Observaciones y Recomendaciones.
            </p>
          </div>
          {statusPriorityItems.length > 10 && (
            <button
              type="button"
              className="button button-secondary"
              onClick={() => setShowAllStatusQueue(prev => !prev)}
            >
              {showAllStatusQueue ? (
                <>
                  <ChevronUp size={15} /> Mostrar solo los primeros 10
                </>
              ) : (
                <>
                  <ChevronDown size={15} /> Cargar todos ({statusPriorityItems.length} equipos)
                </>
              )}
            </button>
          )}
        </div>

        <div className="table-scroll">
          <table className="records-table">
            <thead>
              <tr>
                <th>Estado Final del Equipo</th>
                <th>Código / Activo</th>
                <th>Equipo Biomédico</th>
                <th>Sede / Servicio</th>
                <th>Observaciones y Recomendaciones (Justificación Técnica)</th>
                <th>Último Reporte</th>
                <th>Acción</th>
              </tr>
            </thead>
            <tbody>
              {visibleStatusQueue.map(({ eq, estadoFinal, ultimoReporte, observacionesJustificacion }) => {
                const isFueraServicio = estadoFinal.toLowerCase().includes('fuera')
                return (
                  <tr key={text(eq, 'id')}>
                    <td>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                          padding: '3px 9px',
                          borderRadius: 99,
                          fontSize: 11,
                          fontWeight: 700,
                          background: isFueraServicio ? '#FEE2E2' : '#FEF3C7',
                          color: isFueraServicio ? '#B91C1C' : '#B45309',
                        }}
                      >
                        ● {estadoFinal}
                      </span>
                    </td>
                    <td>
                      <strong style={{ color: '#007DFC' }}>{text(eq, 'codigo_interno')}</strong>
                      <div style={{ fontSize: 11, color: '#64748b' }}>
                        Inv: {text(eq, 'codigo_inventario') || 'No registra'}
                      </div>
                    </td>
                    <td>
                      <strong>{text(eq, 'nombre')}</strong>
                      <div style={{ fontSize: 11, color: '#64748b' }}>
                        {text(eq, 'marca')} · {text(eq, 'modelo')} · S/N: {text(eq, 'serie')}
                      </div>
                    </td>
                    <td>
                      <strong>{text(eq, 'sede')}</strong>
                      <div style={{ fontSize: 11.5, color: '#475569' }}>{text(eq, 'servicio')}</div>
                    </td>
                    <td style={{ maxWidth: 320, minWidth: 230, whiteSpace: 'normal', wordBreak: 'break-word' }}>
                      <div style={{ fontSize: 12, color: '#0A2540', fontWeight: 600, lineHeight: 1.45, whiteSpace: 'normal' }}>
                        {observacionesJustificacion}
                      </div>
                    </td>
                    <td>
                      {ultimoReporte ? (
                        <div>
                          <strong>#{text(ultimoReporte, 'numero_reporte')}</strong>
                          <div style={{ fontSize: 11, color: '#64748b' }}>
                            {dateLabel(text(ultimoReporte, 'fecha_ejecucion'))} · {text(ultimoReporte, 'ejecutado_por_nombre')}
                          </div>
                        </div>
                      ) : (
                        <span style={{ fontSize: 11.5, color: '#64748b' }}>Sin reporte previo</span>
                      )}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="button button-primary"
                        style={{ minHeight: 28, padding: '3px 10px', fontSize: 12 }}
                        onClick={() => onQuickMaintenance(eq)}
                      >
                        <Wrench size={13} /> Atender
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {statusPriorityItems.length === 0 && (
          <div className="empty-state">
            <Calendar size={22} />
            <strong>No hay equipos pendientes por estado operativo (Requiere correctivo / No encontrado / Fuera de servicio)</strong>
          </div>
        )}

        {statusPriorityItems.length > 10 && (
          <div style={{ padding: '12px 16px', borderTop: '1px solid #e2e8f0', textAlign: 'center' }}>
            <button
              type="button"
              className="button button-secondary"
              onClick={() => setShowAllStatusQueue(prev => !prev)}
            >
              {showAllStatusQueue ? (
                <>
                  <ChevronUp size={15} /> Contraer a los primeros 10 equipos
                </>
              ) : (
                <>
                  <ChevronDown size={15} /> Cargar todos ({statusPriorityItems.length} equipos)
                </>
              )}
            </button>
          </div>
        )}
      </section>

      {/* BLOQUE 3: CRONOGRAMA ANUAL DE MANTENIMIENTO PREVENTIVO POR MES Y SEDE */}
      <section className="panel" style={{ padding: '16px 20px' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
            marginBottom: 14,
          }}
        >
          <div>
            <h2 style={{ margin: 0, fontSize: 17 }}>
              Cronograma Anual de Mantenimiento Preventivo por Mes y Sede
            </h2>
            <p style={{ margin: '3px 0 0', color: '#64748b', fontSize: 12.5 }}>
              Filtra los equipos programados para cada mes del año y ejecuta sus mantenimientos preventivos directamente.
            </p>
          </div>
          <select
            value={selectedSede}
            onChange={e => setSelectedSede(e.target.value)}
            style={{
              padding: '7px 12px',
              borderRadius: 8,
              border: '1px solid #cbd5e1',
              fontSize: 13,
              background: '#fff',
            }}
          >
            <option value="Todas">Sede: Todas</option>
            {sedesList.map(s => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => setSelectedMes('Todos')}
            style={{
              padding: '7px 13px',
              borderRadius: 8,
              border: selectedMes === 'Todos' ? '1px solid #1089FE' : '1px solid #e2e8f0',
              background: selectedMes === 'Todos' ? '#EBFEFF' : '#fff',
              color: selectedMes === 'Todos' ? '#007DFC' : '#334155',
              fontWeight: 600,
              fontSize: 12.5,
              cursor: 'pointer',
            }}
          >
            Todos los meses ({activosFiltradosSede.length})
          </button>
          {MESES.map(m => (
            <button
              key={m}
              type="button"
              onClick={() => setSelectedMes(m)}
              style={{
                padding: '7px 12px',
                borderRadius: 8,
                border: selectedMes === m ? '1px solid #1089FE' : '1px solid #e2e8f0',
                background: selectedMes === m ? '#EBFEFF' : '#fff',
                color: selectedMes === m ? '#007DFC' : '#334155',
                fontWeight: 600,
                fontSize: 12.5,
                cursor: 'pointer',
              }}
            >
              {m} <span style={{ opacity: 0.7 }}>({mesCounts[m] ?? 0})</span>
            </button>
          ))}
        </div>
      </section>

      <section className="panel records-panel">
        <div className="records-toolbar">
          <div>
            <h2>Equipos Programados por Mes ({filteredCronograma.length})</h2>
            <p>
              Mes seleccionado: {selectedMes} · Sede: {selectedSede}
            </p>
          </div>
        </div>
        <div className="table-scroll">
          <table className="records-table">
            <thead>
              <tr>
                <th>Activo</th>
                <th>Equipo Biomédico</th>
                <th>Sede / Servicio</th>
                <th>Frecuencia</th>
                <th>Meses Programados</th>
                <th>Último Mant.</th>
                <th>Próximo Mant.</th>
                <th>Ejecutar</th>
              </tr>
            </thead>
            <tbody>
              {filteredCronograma.map(eq => (
                <tr key={text(eq, 'id')}>
                  <td>
                    <strong style={{ color: '#007DFC' }}>{text(eq, 'codigo_interno')}</strong>
                    <div style={{ fontSize: 11, color: '#64748b' }}>
                      Inv: {text(eq, 'codigo_inventario') || 'No registra'}
                    </div>
                  </td>
                  <td>
                    <strong>{text(eq, 'nombre')}</strong>
                    <div style={{ fontSize: 11, color: '#64748b' }}>
                      {text(eq, 'marca')} · {text(eq, 'modelo')} · S/N: {text(eq, 'serie')}
                    </div>
                  </td>
                  <td>
                    <strong>{text(eq, 'sede')}</strong>
                    <div style={{ fontSize: 11.5, color: '#475569' }}>{text(eq, 'servicio')}</div>
                  </td>
                  <td>{text(eq, 'frecuencia_mantenimiento')}</td>
                  <td>
                    <span
                      style={{
                        padding: '3px 8px',
                        borderRadius: 6,
                        background: '#EBFEFF',
                        color: '#007DFC',
                        fontWeight: 600,
                        fontSize: 11.5,
                      }}
                    >
                      {text(eq, 'meses_mantenimiento')}
                    </span>
                  </td>
                  <td>{dateLabel(text(eq, 'ultimo_mantenimiento'))}</td>
                  <td>{dateLabel(text(eq, 'proximo_mantenimiento'))}</td>
                  <td>
                    <button
                      type="button"
                      className="button button-primary"
                      style={{ minHeight: 30, padding: '4px 10px', fontSize: 12 }}
                      onClick={() => onQuickMaintenance(eq)}
                    >
                      <Wrench size={13} /> Ejecutar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!filteredCronograma.length && (
          <div className="empty-state">
            <Calendar size={24} />
            <strong>No hay equipos programados para este filtro</strong>
          </div>
        )}
      </section>
    </div>
  )
}
