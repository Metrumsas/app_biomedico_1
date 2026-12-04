import { useState } from 'react'
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Wrench,
} from 'lucide-react'
import { DEFAULT_SEDES } from './lib/catalogs'
import { dateLabel, text } from './lib/dashboard-data'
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

export default function ScheduleModule({
  data,
  mode,
  query,
  onQuickMaintenance,
}: {
  data: DashboardData
  mode: 'cronograma' | 'proximos'
  query: string
  onQuickMaintenance: (equipo: DataRow) => void
}) {
  const [selectedMes, setSelectedMes] = useState<string>('Todos')
  const [selectedSede, setSelectedSede] = useState<string>('Todas')
  const [calMonth, setCalMonth] = useState(() => new Date().toISOString().slice(0, 7))
  const [selectedDay, setSelectedDay] = useState<string | null>(null)

  const sedesList = data.sedes.rows.length
    ? data.sedes.rows.map(s => text(s, 'nombre'))
    : [...DEFAULT_SEDES]

  const activos = data.inventario.rows.filter(e => text(e, 'estado') !== 'Inactivo')
  const normalizedQuery = query.trim().toLowerCase()

  if (mode === 'cronograma') {
    const mesCounts = MESES.reduce<Record<string, number>>((acc, m) => {
      acc[m] = activos.filter(e =>
        text(e, 'meses_mantenimiento').toLowerCase().includes(m.toLowerCase()),
      ).length
      return acc
    }, {})

    const filtered = activos.filter(eq => {
      if (
        selectedMes !== 'Todos' &&
        !text(eq, 'meses_mantenimiento').toLowerCase().includes(selectedMes.toLowerCase())
      ) {
        return false
      }
      if (selectedSede !== 'Todas' && text(eq, 'sede') !== selectedSede) return false
      if (!normalizedQuery) return true
      return [
        text(eq, 'codigo_inventario'),
        text(eq, 'codigo_interno'),
        text(eq, 'nombre'),
        text(eq, 'sede'),
        text(eq, 'servicio'),
        text(eq, 'meses_mantenimiento'),
      ].some(v => v.toLowerCase().includes(normalizedQuery))
    })

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <section className="panel" style={{ padding: '16px 20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
            <div>
              <h2 style={{ margin: 0, fontSize: 17 }}>Cronograma Anual de Mantenimiento Preventivo por Mes y Sede</h2>
              <p style={{ margin: '3px 0 0', color: '#64748b', fontSize: 12.5 }}>
                Filtra los equipos programados para cada mes del año y ejecuta sus mantenimientos preventivos directamente.
              </p>
            </div>
            <select
              value={selectedSede}
              onChange={e => setSelectedSede(e.target.value)}
              style={{ padding: '7px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13, background: '#fff' }}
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
              Todos los meses ({activos.length})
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
              <h2>Equipos Programados ({filtered.length})</h2>
              <p>Mes seleccionado: {selectedMes} · Sede: {selectedSede}</p>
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
                {filtered.map(eq => (
                  <tr key={text(eq, 'id')}>
                    <td><strong>{text(eq, 'codigo_inventario')}</strong></td>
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
                      <span style={{ padding: '3px 8px', borderRadius: 6, background: '#EBFEFF', color: '#007DFC', fontWeight: 600, fontSize: 11.5 }}>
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
          {!filtered.length && (
            <div className="empty-state">
              <Calendar size={24} />
              <strong>No hay equipos programados para este filtro</strong>
            </div>
          )}
        </section>
      </div>
    )
  }

  // Modo 'proximos': Calendario Mensual Interactivo (como vista Próximos de AppSheet)
  const monthStart = new Date(`${calMonth}-01T12:00:00Z`)
  const daysInMonth = new Date(Date.UTC(monthStart.getUTCFullYear(), monthStart.getUTCMonth() + 1, 0)).getUTCDate()
  const startOffset = monthStart.getUTCDay() // 0 = Sunday

  function moveMonth(delta: number) {
    const next = new Date(monthStart)
    next.setUTCMonth(next.getUTCMonth() + delta)
    setCalMonth(next.toISOString().slice(0, 7))
    setSelectedDay(null)
  }

  const equiposConFecha = activos.filter(e => text(e, 'proximo_mantenimiento').startsWith(calMonth))
  const dayMap = equiposConFecha.reduce<Record<string, DataRow[]>>((acc, e) => {
    const d = text(e, 'proximo_mantenimiento')
    if (!acc[d]) acc[d] = []
    acc[d].push(e)
    return acc
  }, {})

  const upcomingSorted = [...activos]
    .filter(e => text(e, 'proximo_mantenimiento'))
    .sort((a, b) => text(a, 'proximo_mantenimiento').localeCompare(text(b, 'proximo_mantenimiento')))

  const dayItems = selectedDay ? dayMap[selectedDay] ?? [] : []

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <section className="panel" style={{ padding: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 17 }}>Calendario de Próximos Mantenimientos y Vencimientos</h2>
            <p style={{ margin: '3px 0 0', color: '#64748b', fontSize: 12.5 }}>
              Visualiza día a día los equipos que tienen fecha de próximo mantenimiento programada.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <button type="button" className="button button-secondary" onClick={() => moveMonth(-1)}>
              <ChevronLeft size={16} />
            </button>
            <strong style={{ minWidth: 130, textAlign: 'center', fontSize: 14 }}>
              {monthStart.toLocaleDateString('es-CO', { month: 'long', year: 'numeric', timeZone: 'UTC' }).toUpperCase()}
            </strong>
            <button type="button" className="button button-secondary" onClick={() => moveMonth(1)}>
              <ChevronRight size={16} />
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
            <div key={d} style={{ textAlign: 'center', fontSize: 11.5, fontWeight: 700, color: '#64748b', padding: '4px 0' }}>
              {d}
            </div>
          ))}
          {Array.from({ length: startOffset }).map((_, i) => (
            <div key={`empty-${i}`} style={{ minHeight: 84, background: '#f8fafc', borderRadius: 8 }} />
          ))}
          {Array.from({ length: daysInMonth }).map((_, idx) => {
            const dayNum = String(idx + 1).padStart(2, '0')
            const dateStr = `${calMonth}-${dayNum}`
            const items = dayMap[dateStr] ?? []
            const isSelected = selectedDay === dateStr
            return (
              <div
                key={dateStr}
                onClick={() => setSelectedDay(dateStr)}
                style={{
                  minHeight: 88,
                  padding: 8,
                  borderRadius: 8,
                  border: isSelected ? '2px solid #1089FE' : '1px solid #e2e8f0',
                  background: items.length ? '#f0fdf4' : '#fff',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 4,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 700, fontSize: 12, color: '#334155' }}>{dayNum}</span>
                  {items.length > 0 && (
                    <span style={{ fontSize: 10.5, fontWeight: 700, padding: '1px 6px', borderRadius: 99, background: '#16a34a', color: '#fff' }}>
                      {items.length}
                    </span>
                  )}
                </div>
                {items.slice(0, 2).map(eq => (
                  <div
                    key={text(eq, 'id')}
                    style={{
                      fontSize: 10.5,
                      padding: '2px 5px',
                      borderRadius: 4,
                      background: '#dcfce7',
                      color: '#166534',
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
                  <div style={{ fontSize: 10, color: '#15803d', fontWeight: 600 }}>+{items.length - 2} más</div>
                )}
              </div>
            )
          })}
        </div>

        {selectedDay && (
          <div style={{ marginTop: 16, padding: 14, borderRadius: 8, background: '#f8fafc', border: '1px solid #cbd5e1' }}>
            <h3 style={{ margin: '0 0 8px', fontSize: 14 }}>
              Equipos programados para el {dateLabel(selectedDay)} ({dayItems.length})
            </h3>
            {dayItems.length === 0 ? (
              <p style={{ margin: 0, fontSize: 12.5, color: '#64748b' }}>No hay mantenimientos programados en esta fecha.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {dayItems.map(eq => (
                  <div
                    key={text(eq, 'id')}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '8px 12px',
                      background: '#fff',
                      borderRadius: 6,
                      border: '1px solid #e2e8f0',
                    }}
                  >
                    <div>
                      <strong>{text(eq, 'codigo_inventario')} · {text(eq, 'nombre')}</strong>
                      <span style={{ marginLeft: 8, fontSize: 12, color: '#64748b' }}>
                        ({text(eq, 'sede')} · {text(eq, 'servicio')})
                      </span>
                    </div>
                    <button
                      type="button"
                      className="button button-primary"
                      style={{ minHeight: 28, padding: '3px 10px', fontSize: 12 }}
                      onClick={() => onQuickMaintenance(eq)}
                    >
                      <Wrench size={13} /> Registrar Mantenimiento
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      <section className="panel records-panel">
        <div className="records-toolbar">
          <div>
            <h2>Próximos Vencimientos en Cola ({upcomingSorted.length})</h2>
            <p>Equipos ordenados cronológicamente según su fecha de próximo mantenimiento.</p>
          </div>
        </div>
        <div className="table-scroll">
          <table className="records-table">
            <thead>
              <tr>
                <th>Próxima Fecha</th>
                <th>Activo</th>
                <th>Equipo</th>
                <th>Sede / Servicio</th>
                <th>Frecuencia</th>
                <th>Acción</th>
              </tr>
            </thead>
            <tbody>
              {upcomingSorted.slice(0, 30).map(eq => (
                <tr key={text(eq, 'id')}>
                  <td>
                    <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      <Clock size={13} /> {dateLabel(text(eq, 'proximo_mantenimiento'))}
                    </strong>
                  </td>
                  <td>{text(eq, 'codigo_inventario')}</td>
                  <td><strong>{text(eq, 'nombre')}</strong></td>
                  <td>{text(eq, 'sede')} · {text(eq, 'servicio')}</td>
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
      </section>
    </div>
  )
}
