import { useCallback, useEffect, useState } from 'react'
import {
  AlertTriangle,
  BookOpen,
  CalendarClock,
  CalendarDays,
  ClipboardList,
  FileText,
  Gauge,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  PowerOff,
  RefreshCw,
  Search,
  ShieldCheck,
  UsersRound,
  Wrench,
  X,
} from 'lucide-react'
import './App.css'
import './RecordDialog.css'
import { emptyData, loadSource, sources } from './lib/dashboard-data'
import type { DashboardData, DataRow, Source } from './lib/dashboard-data'
import { isSuperAdmin } from './lib/portal-api'
import type { Profile } from './lib/portal-api'
import { roleLabels } from './lib/roles'
import DashboardOverview from './DashboardOverview'
import InventoryModule from './InventoryModule'
import MaintenanceModule from './MaintenanceModule'
import CalibrationModule from './CalibrationModule'
import ScheduleModule from './ScheduleModule'
import {
  CatalogsModule,
  DocumentsAndActivitiesModule,
  ExclusiveUserRolesModule,
  RequestsModule,
  SparePartsModule,
  StaffUsersModule,
  TraceabilityModule,
} from './OperationalModules'

const modules = [
  { id: 'inventario', label: 'Inventario', icon: Package, superAdminOnly: false },
  { id: 'dashboard', label: 'Resumen general', icon: LayoutDashboard, superAdminOnly: false },
  { id: 'mantenimiento', label: 'Mantenimiento', icon: Wrench, superAdminOnly: false },
  { id: 'calibracion', label: 'Calibración', icon: Gauge, superAdminOnly: false },
  { id: 'solicitudes', label: 'Solicitudes', icon: AlertTriangle, superAdminOnly: false },
  { id: 'inactivos', label: 'Inactivos', icon: PowerOff, superAdminOnly: false },
  { id: 'cronograma', label: 'Cronograma', icon: CalendarDays, superAdminOnly: false },
  { id: 'proximos', label: 'Próximos', icon: CalendarClock, superAdminOnly: false },
  { id: 'repuestos', label: 'Repuestos', icon: ClipboardList, superAdminOnly: false },
  { id: 'trazabilidades', label: 'Trazabilidades', icon: ShieldCheck, superAdminOnly: false },
  { id: 'variables', label: 'Variables metrológicas', icon: Gauge, superAdminOnly: false },
  { id: 'rutinas', label: 'Rutinas de mantenimiento', icon: FileText, superAdminOnly: false },
  { id: 'informacion', label: 'Información documentada', icon: BookOpen, superAdminOnly: false },
  { id: 'personal', label: 'Personal', icon: UsersRound, superAdminOnly: false },
  { id: 'usuarios-roles', label: 'Usuarios y roles', icon: ShieldCheck, superAdminOnly: true },
] as const

type ModuleId = (typeof modules)[number]['id']

const pathFor = (id: ModuleId) => (id === 'dashboard' ? '/dashboard' : `/dashboard/${id}`)

function resolveInitialModule(): ModuleId {
  const found = modules.find(m => pathFor(m.id) === window.location.pathname)
  return found ? found.id : 'dashboard'
}

export default function App({
  user,
  onSignOut,
}: {
  user: Profile
  onSignOut: () => void
}) {
  const [active, setActive] = useState<ModuleId>(resolveInitialModule)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [data, setData] = useState<DashboardData>(emptyData)
  const [loading, setLoading] = useState(true)
  const [refreshTick, setRefreshTick] = useState(0)
  const [preselectedEquipo, setPreselectedEquipo] = useState<DataRow | null>(null)

  const selectModule = useCallback((id: ModuleId) => {
    window.history.pushState({}, '', pathFor(id))
    setActive(id)
    setSidebarOpen(false)
  }, [])

  useEffect(() => {
    const onPop = () => setActive(resolveInitialModule())
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    const keys = Object.keys(sources) as Source[]
    void Promise.all(keys.map(async k => [k, await loadSource(k, controller.signal)] as const)).then(entries => {
      if (controller.signal.aborted) return
      const next = emptyData()
      for (const [k, state] of entries) {
        next[k] = state
      }
      setData(next)
      setLoading(false)
    })
    return () => controller.abort()
  }, [refreshTick])

  const triggerRefresh = useCallback(() => {
    setRefreshTick(t => t + 1)
  }, [])

  const visibleModules = modules.filter(m => !m.superAdminOnly || isSuperAdmin(user))
  const currentModuleMeta = visibleModules.find(m => m.id === active) ?? visibleModules[0]

  return (
    <div className="app-shell">
      <aside className={`sidebar ${sidebarOpen ? 'sidebar-open' : ''}`}>
        <div className="brand-row">
          <div className="brand-top">
            <img
              className="brand-logo"
              src="/gfr-isotipo.png"
              alt="González Flórez"
              style={{
                width: 40,
                height: 40,
                filter: 'brightness(0) invert(1) drop-shadow(0 2px 8px rgba(16, 137, 254, 0.45))',
              }}
            />
            <div>
              <div className="brand-title" style={{ letterSpacing: '0.02em', fontSize: 15 }}>
                GONZÁLEZ FLÓREZ
              </div>
              <div className="brand-subtitle" style={{ color: '#13D3F7' }}>
                INGENIERÍA BIOMÉDICA
              </div>
            </div>
          </div>
        </div>

        <nav className="nav-list" style={{ overflowY: 'auto', flex: 1 }}>
          {visibleModules.map(item => {
            const Icon = item.icon
            const isCurrent = active === item.id
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-item ${isCurrent ? 'nav-item-active' : ''}`}
                onClick={() => selectModule(item.id)}
              >
                <Icon size={17} />
                <span>{item.label}</span>
              </button>
            )
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="user-chip">
            <div className="user-avatar">
              {(user.nombre_completo || user.correo || 'M').slice(0, 1).toUpperCase()}
            </div>
            <div className="user-meta">
              <strong>{user.nombre_completo || user.correo}</strong>
              <span>{roleLabels[user.rol]}</span>
            </div>
          </div>
          <button type="button" className="button button-secondary logout-button" onClick={onSignOut}>
            <LogOut size={15} /> Salir
          </button>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="icon-button mobile-menu-btn"
              onClick={() => setSidebarOpen(s => !s)}
              aria-label="Menú"
            >
              {sidebarOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
            <div>
              <h1 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#007DFC' }}>{currentModuleMeta.label}</h1>
              <span style={{ fontSize: 11.5, color: '#4B5563', fontWeight: 500 }}>
                González Flórez · Radiología Especializada · Ingeniería Biomédica (Metrum SAS)
              </span>
            </div>
          </div>

          <div className="topbar-right" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <label className="search-box" style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#fff', border: '1px solid #dce3ee', borderRadius: 8, padding: '6px 12px', minWidth: 250 }}>
              <Search size={15} color="#64748b" />
              <input
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder={`Buscar en ${currentModuleMeta.label.toLowerCase()}…`}
                style={{ border: 0, outline: 'none', width: '100%', fontSize: 13 }}
              />
            </label>
            <button
              type="button"
              className="button button-secondary"
              onClick={triggerRefresh}
              title="Sincronizar datos"
            >
              <RefreshCw size={15} className={loading ? 'spin' : ''} /> Sincronizar
            </button>
          </div>
        </header>

        <main className="content-area" style={{ padding: '22px 26px' }}>
          <div style={{ display: active === 'dashboard' ? 'block' : 'none' }}>
            <DashboardOverview
              data={data}
              onNavigate={target => selectModule(target as ModuleId)}
            />
          </div>

          <div style={{ display: active === 'inventario' ? 'block' : 'none' }}>
            <InventoryModule
              data={data}
              user={user}
              query={query}
              onlyInactive={false}
              onRefresh={triggerRefresh}
              onQuickMaintenance={eq => {
                setPreselectedEquipo(eq)
                selectModule('mantenimiento')
              }}
              onQuickCalibration={eq => {
                setPreselectedEquipo(eq)
                selectModule('calibracion')
              }}
            />
          </div>

          <div style={{ display: active === 'inactivos' ? 'block' : 'none' }}>
            <InventoryModule
              data={data}
              user={user}
              query={query}
              onlyInactive={true}
              onRefresh={triggerRefresh}
              onQuickMaintenance={eq => {
                setPreselectedEquipo(eq)
                selectModule('mantenimiento')
              }}
              onQuickCalibration={eq => {
                setPreselectedEquipo(eq)
                selectModule('calibracion')
              }}
            />
          </div>

          <div style={{ display: active === 'mantenimiento' ? 'block' : 'none' }}>
            <MaintenanceModule
              data={data}
              user={user}
              query={query}
              preselectedEquipo={preselectedEquipo}
              onClearPreselected={() => setPreselectedEquipo(null)}
              onRefresh={triggerRefresh}
            />
          </div>

          <div style={{ display: active === 'calibracion' ? 'block' : 'none' }}>
            <CalibrationModule
              data={data}
              user={user}
              query={query}
              preselectedEquipo={preselectedEquipo}
              onClearPreselected={() => setPreselectedEquipo(null)}
              onRefresh={triggerRefresh}
            />
          </div>

          <div style={{ display: active === 'cronograma' ? 'block' : 'none' }}>
            <ScheduleModule
              data={data}
              mode="cronograma"
              query={query}
              onQuickMaintenance={eq => {
                setPreselectedEquipo(eq)
                selectModule('mantenimiento')
              }}
            />
          </div>

          <div style={{ display: active === 'proximos' ? 'block' : 'none' }}>
            <ScheduleModule
              data={data}
              mode="proximos"
              query={query}
              onQuickMaintenance={eq => {
                setPreselectedEquipo(eq)
                selectModule('mantenimiento')
              }}
            />
          </div>

          <div style={{ display: active === 'solicitudes' ? 'block' : 'none' }}>
            <RequestsModule
              data={data}
              user={user}
              query={query}
              onRefresh={triggerRefresh}
              onAttendWithReport={eq => {
                setPreselectedEquipo(eq)
                selectModule('mantenimiento')
              }}
            />
          </div>

          <div style={{ display: active === 'repuestos' ? 'block' : 'none' }}>
            <SparePartsModule
              data={data}
              user={user}
              query={query}
              onRefresh={triggerRefresh}
            />
          </div>

          <div style={{ display: active === 'trazabilidades' ? 'block' : 'none' }}>
            <TraceabilityModule
              data={data}
              query={query}
              onRefresh={triggerRefresh}
            />
          </div>

          <div style={{ display: active === 'variables' ? 'block' : 'none' }}>
            <CatalogsModule
              data={data}
              mode="variables"
              query={query}
              onRefresh={triggerRefresh}
            />
          </div>

          <div style={{ display: active === 'rutinas' ? 'block' : 'none' }}>
            <CatalogsModule
              data={data}
              mode="rutinas"
              query={query}
              onRefresh={triggerRefresh}
            />
          </div>

          <div style={{ display: active === 'informacion' ? 'block' : 'none' }}>
            <DocumentsAndActivitiesModule
              data={data}
              user={user}
              query={query}
              onRefresh={triggerRefresh}
            />
          </div>

          <div style={{ display: active === 'personal' ? 'block' : 'none' }}>
            <StaffUsersModule
              data={data}
              user={user}
              query={query}
              onRefresh={triggerRefresh}
              onNavigateToRoles={isSuperAdmin(user) ? () => selectModule('usuarios-roles') : undefined}
            />
          </div>

          {isSuperAdmin(user) && (
            <div style={{ display: active === 'usuarios-roles' ? 'block' : 'none' }}>
              <ExclusiveUserRolesModule
                data={data}
                user={user}
                onRefresh={triggerRefresh}
              />
            </div>
          )}
        </main>
      </div>
    </div>
  )
}
