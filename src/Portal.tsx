import { useCallback, useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import {
  ArrowRight,
  ChevronLeft,
  LogIn,
  QrCode,
  ShieldCheck,
  Stethoscope,
  UsersRound,
  Wrench,
} from 'lucide-react'
import Dashboard from './App'
import { requireSupabase, supabase } from './lib/supabase'
import PublicIntake from './PublicIntake'
import './Portal.css'
import { errorMessage } from './lib/portal-api'
import type { Profile } from './lib/portal-api'
import { isUserRole } from './lib/roles'
import type { UserRole } from './lib/roles'

const otpVerifiedTokens = new Set<string>()
const invitationExpired = 'El enlace de invitación venció o ya fue usado. Pide al administrador TI que reenvíe la invitación.'
const recoveryExpired = 'El enlace de recuperación venció o ya fue usado. Solicita uno nuevo para cambiar tu contraseña.'
const DEMO_SESSION_KEY = 'biomedico_metrum_demo_profile_v1'

type UrlOtpState = {
  kind?: 'invite' | 'recovery'
  token?: string
  info?: string
  error?: string
  isRecoveryUrl?: boolean
}

function otpFromUrl(): UrlOtpState {
  const pathname = window.location.pathname
  const params = new URLSearchParams(window.location.search)
  const hash = new URLSearchParams(window.location.hash.slice(1))
  const urlType = params.get('type') || hash.get('type')
  const isRecoveryPath = pathname === '/restablecer-contrasena' || urlType === 'recovery'
  const isInvitePath = pathname === '/activar-cuenta' || urlType === 'invite'

  if (!isRecoveryPath && !isInvitePath) return {}

  const targetPath = isInvitePath ? '/activar-cuenta' : '/restablecer-contrasena'
  if (params.get('error_description') || hash.get('error_description') || params.get('error_code') || hash.get('error_code')) {
    window.history.replaceState({}, '', targetPath)
    return {
      kind: isInvitePath ? 'invite' : 'recovery',
      error: isInvitePath ? invitationExpired : recoveryExpired,
      isRecoveryUrl: isRecoveryPath,
    }
  }

  const token = params.get('token_hash') || hash.get('token_hash')
  if (token && (urlType === 'invite' || urlType === 'recovery') && !otpVerifiedTokens.has(token)) {
    return {
      kind: urlType,
      token,
      info: urlType === 'invite' ? 'Validando tu invitación…' : 'Validando tu enlace de recuperación…',
      isRecoveryUrl: urlType === 'recovery',
    }
  }

  return isRecoveryPath ? { kind: 'recovery', isRecoveryUrl: true } : {}
}

function readLocalDemoProfile(): Profile | null {
  try {
    const raw = localStorage.getItem(DEMO_SESSION_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (parsed && typeof parsed === 'object' && isUserRole(parsed.rol)) {
      return parsed as Profile
    }
  } catch {
    // ignore
  }
  return null
}

export default function Portal() {
  const [urlOtp, setUrlOtp] = useState<UrlOtpState>(otpFromUrl)
  const [path, setPath] = useState(() =>
    urlOtp.kind === 'invite'
      ? '/activar-cuenta'
      : urlOtp.kind === 'recovery'
        ? '/restablecer-contrasena'
        : window.location.pathname,
  )
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(() => (supabase ? null : readLocalDemoProfile()))
  const [loading, setLoading] = useState(Boolean(supabase))
  const [authError, setAuthError] = useState('')
  const [authInfo, setAuthInfo] = useState('')
  const [recovery, setRecovery] = useState(() => Boolean(urlOtp.isRecoveryUrl))

  const navigate = useCallback((target: string) => {
    window.history.pushState({}, '', target)
    setPath(target.split('?')[0])
  }, [])

  useEffect(() => {
    const tokenHash = urlOtp.token
    const kind = urlOtp.kind
    if (!supabase || !tokenHash || !kind || otpVerifiedTokens.has(tokenHash)) return
    otpVerifiedTokens.add(tokenHash)
    const cleanPath = kind === 'invite' ? '/activar-cuenta' : '/restablecer-contrasena'
    window.history.replaceState({}, '', cleanPath)
    void supabase.auth.verifyOtp({ type: kind, token_hash: tokenHash }).then(({ data, error }) => {
      if (error) {
        setUrlOtp({
          kind,
          error: kind === 'invite' ? invitationExpired : recoveryExpired,
          isRecoveryUrl: kind === 'recovery',
        })
        return
      }
      if (data?.session) setSession(data.session)
      if (kind === 'recovery') setRecovery(true)
      setUrlOtp({
        kind,
        info:
          kind === 'invite'
            ? 'Invitación verificada. Elige tu contraseña para activar tu cuenta.'
            : 'Enlace verificado. Define tu nueva contraseña.',
        isRecoveryUrl: kind === 'recovery',
      })
    })
  }, [urlOtp.kind, urlOtp.token])

  const loadProfile = useCallback(async (activeSession: Session | null) => {
    if (!supabase || !activeSession) {
      setProfile(null)
      setLoading(false)
      return
    }
    setLoading(true)
    const { data, error } = await supabase
      .from('perfiles')
      .select('id, identificacion, nombre_completo, correo, telefono, registro_invima, cargo, rol, foto_url, firma_data_url, bloqueado')
      .eq('id', activeSession.user.id)
      .maybeSingle()

    if (error) {
      setAuthError(error.message)
      setProfile(null)
    } else if (!data || data.bloqueado || !isUserRole(data.rol)) {
      setAuthError('Tu cuenta no tiene un rol autorizado (TI u Operativa) o se encuentra suspendida.')
      setProfile(null)
    } else {
      setAuthError('')
      setProfile({
        id: data.id,
        identificacion: data.identificacion,
        nombre_completo: data.nombre_completo,
        correo: data.correo || activeSession.user.email || '',
        telefono: data.telefono,
        registro_invima: data.registro_invima,
        cargo: data.cargo,
        rol: data.rol,
        foto_url: data.foto_url,
        firma_data_url: data.firma_data_url,
      })
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    const onPopState = () => setPath(window.location.pathname)
    window.addEventListener('popstate', onPopState)
    if (!supabase) return () => window.removeEventListener('popstate', onPopState)

    void supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      void loadProfile(data.session)
    })

    const { data: listener } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (event === 'PASSWORD_RECOVERY') setRecovery(true)
      setSession(nextSession)
      void loadProfile(nextSession)
    })

    return () => {
      window.removeEventListener('popstate', onPopState)
      listener.subscription.unsubscribe()
    }
  }, [loadProfile])

  async function signOut(): Promise<boolean> {
    if (!supabase) {
      localStorage.removeItem(DEMO_SESSION_KEY)
      setProfile(null)
      navigate('/')
      return true
    }
    const { error } = await supabase.auth.signOut()
    if (error) {
      setAuthError(error.message)
      return false
    }
    setProfile(null)
    setSession(null)
    navigate('/')
    return true
  }

  function startDemoSession(role: UserRole) {
    const demoUser: Profile =
      role === 'ti'
        ? {
            id: 'local-ti-user',
            identificacion: '1098724281',
            nombre_completo: 'Jonathan Martinez Bedoya',
            correo: 'jonathan.martinez@gasparsoftware.com',
            telefono: '3182353603',
            registro_invima: 'RH-11209-505',
            cargo: 'TI / Dirección Ingeniería Biomédica',
            rol: 'ti',
          }
        : {
            id: 'local-operativa-user',
            identificacion: '1102360810',
            nombre_completo: 'Luisa Tarazona Buitrago',
            correo: 'luisa.tarazona@metrumsas.com',
            telefono: '3016309154',
            registro_invima: 'RH-201907-372',
            cargo: 'Ingeniera Biomédica',
            rol: 'operativa',
          }
    localStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(demoUser))
    setProfile(demoUser)
    navigate('/dashboard')
  }

  const privateRoute = path.startsWith('/dashboard')
  if (loading && privateRoute) {
    return <div className="portal-loading">Cargando plataforma de Ingeniería Biomédica · González Flórez…</div>
  }

  if (privateRoute && profile && !recovery) {
    return <Dashboard user={profile} onSignOut={signOut} />
  }

  const authView =
    privateRoute ||
    path === '/iniciar-sesion' ||
    path === '/recuperar-contrasena' ||
    path === '/restablecer-contrasena' ||
    path === '/activar-cuenta'

  return (
    <div className="portal-shell">
      <header className="portal-header">
        <a
          href="/"
          className="portal-logo"
          onClick={e => {
            e.preventDefault()
            navigate('/')
          }}
        >
          <img className="portal-logo-full" src="/gfr-logo-blue.svg" alt="González Flórez Radiología Especializada" />
        </a>
        <nav>
          <a
            href="/solicitudes/publica"
            onClick={e => {
              e.preventDefault()
              navigate('/solicitudes/publica')
            }}
          >
            Solicitar Mantenimiento
          </a>
          <a
            href="/equipo-qr"
            onClick={e => {
              e.preventDefault()
              navigate('/equipo-qr')
            }}
          >
            Consulta QR de Equipo
          </a>
          <button
            className="button button-primary"
            onClick={() => navigate(profile ? '/dashboard' : '/iniciar-sesion')}
          >
            <LogIn size={16} />
            {profile ? 'PANEL BIOMÉDICO' : 'INGRESO PERSONAL'}
          </button>
        </nav>
      </header>

      {!supabase && (
        <div className="portal-config" role="status">
          <strong>Modo Local Activo (Catálogos Precargados):</strong> Puedes explorar y operar todos los módulos con persistencia local inmediata, o configurar <code>VITE_SUPABASE_URL</code> y <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> en <code>.env.local</code> para conectar con Supabase.
        </div>
      )}

      {authView ? (
        <AuthForm
          key={path}
          path={privateRoute ? '/iniciar-sesion' : path}
          session={session}
          profile={profile}
          authError={((path === '/activar-cuenta' || path === '/restablecer-contrasena') && urlOtp.error) || authError}
          authInfo={((path === '/activar-cuenta' || path === '/restablecer-contrasena') && urlOtp.info) || authInfo}
          navigate={navigate}
          onSignOut={signOut}
          onStartDemo={startDemoSession}
          onPasswordChanged={() => {
            setRecovery(false)
            setUrlOtp({})
            setAuthInfo('Contraseña actualizada. Inicia sesión con tu nueva contraseña.')
          }}
        />
      ) : path === '/solicitudes/publica' || path === '/equipo-qr' ? (
        <PublicIntake
          key={path + window.location.search}
          kind={path === '/equipo-qr' ? 'qr' : 'solicitud'}
          onNavigate={navigate}
        />
      ) : (
        <main className="portal-home">
          <section className="gfr-hero-banner">
            <div className="gfr-hero-content">
              <span className="gfr-hero-badge">
                <Stethoscope size={14} /> INGENIERÍA BIOMÉDICA Y TECNOLOGÍA CLÍNICA
              </span>
              <h1>
                La tranquilidad de un buen diagnóstico, respaldada por tecnología segura.
              </h1>
              <p>
                Plataforma integral de <strong>González Flórez · Radiología Especializada</strong> (operada junto a{' '}
                <strong>Metrum SAS</strong>) para la gestión de hojas de vida de equipos biomédicos, mantenimiento
                preventivo y correctivo, calibración metrológica y trazabilidad por sede.
              </p>
              <div className="gfr-hero-actions">
                <button
                  type="button"
                  className="gfr-btn-white"
                  onClick={() => navigate('/solicitudes/publica')}
                >
                  <Wrench size={16} /> RADICAR SOLICITUD DE MANTENIMIENTO
                </button>
                <button
                  type="button"
                  className="gfr-btn-outline-white"
                  onClick={() => navigate('/equipo-qr')}
                >
                  <QrCode size={16} /> CONSULTAR HOJA DE VIDA QR
                </button>
              </div>
            </div>
            <img
              className="gfr-hero-watermark"
              src="/gfr-isotipo.png"
              alt="Isotipo González Flórez"
            />
          </section>

          <div className="portal-section-heading">
            <h2>Nuestros Servicios de Ingeniería Biomédica</h2>
            <p>
              Diseñados bajo los más altos estándares de habilitación en salud, metrología biomédica, tecnovigilancia y seguridad del paciente.
            </p>
          </div>

          <div className="portal-choices">
            <a
              href="/solicitudes/publica"
              className="portal-choice"
              onClick={e => {
                e.preventDefault()
                navigate('/solicitudes/publica')
              }}
            >
              <div className="portal-choice-icon">
                <Wrench size={26} />
              </div>
              <h2>Solicitudes y Tickets</h2>
              <p>
                Reporta fallas técnicas de equipos de imágenes diagnósticas o biomédicos, solicita diagnósticos o mantenimiento correctivo en cualquier sede sin necesidad de cuenta.
              </p>
              <strong>
                RADICAR SOLICITUD <ArrowRight size={16} />
              </strong>
            </a>

            <a
              href="/equipo-qr"
              className="portal-choice"
              onClick={e => {
                e.preventDefault()
                navigate('/equipo-qr')
              }}
            >
              <div className="portal-choice-icon">
                <QrCode size={26} />
              </div>
              <h2>Hoja de Vida por QR</h2>
              <p>
                Consulta en tiempo real la ficha técnica del equipo, registro INVIMA, último reporte de mantenimiento y certificado de calibración escaneando su etiqueta QR.
              </p>
              <strong>
                CONSULTAR EQUIPO QR <ArrowRight size={16} />
              </strong>
            </a>

            <a
              href="/iniciar-sesion"
              className="portal-choice"
              onClick={e => {
                e.preventDefault()
                navigate(profile ? '/dashboard' : '/iniciar-sesion')
              }}
            >
              <div className="portal-choice-icon">
                <ShieldCheck size={26} />
              </div>
              <h2>Gestión y Metrología</h2>
              <p>
                Acceso para Ingeniería Biomédica y TI: control de inventario por sede, cronograma anual, cálculo metrológico punto a punto, patrones y certificados PDF.
              </p>
              <strong>
                INGRESAR AL PANEL <ArrowRight size={16} />
              </strong>
            </a>
          </div>

          <div className="portal-internal">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <UsersRound size={20} color="#007DFC" />
              <span>
                <strong>González Flórez · Radiología Especializada</strong> · Gestión Tecnológica y Biomédica (Metrum SAS)
              </span>
            </div>
            <button onClick={() => navigate('/iniciar-sesion')}>
              Acceder al espacio de trabajo <ArrowRight size={14} />
            </button>
          </div>
        </main>
      )}
      <footer className="portal-footer">
        Copyright © 2026 González Flórez Radiología Especializada · Ingeniería Biomédica y Metrología (Metrum SAS). Todos los derechos reservados.
      </footer>
    </div>
  )
}

function AuthForm({
  path,
  session,
  profile,
  authError,
  authInfo,
  navigate,
  onSignOut,
  onStartDemo,
  onPasswordChanged,
}: {
  path: string
  session: Session | null
  profile: Profile | null
  authError: string
  authInfo: string
  navigate: (path: string) => void
  onSignOut: () => Promise<boolean>
  onStartDemo: (role: UserRole) => void
  onPasswordChanged: () => void
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const forgot = path === '/recuperar-contrasena'
  const reset = path === '/restablecer-contrasena' || path === '/activar-cuenta'
  const activation = path === '/activar-cuenta'

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    setBusy(true)
    setError('')
    setMessage('')
    try {
      const email = String(fields.get('email') ?? '').trim().toLowerCase()
      const password = String(fields.get('password') ?? '')

      if (!supabase) {
        if (email.includes('operativa') || email.includes('luisa')) {
          onStartDemo('operativa')
        } else {
          onStartDemo('ti')
        }
        return
      }

      const client = requireSupabase()
      if (forgot) {
        const { error } = await client.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/restablecer-contrasena`,
        })
        if (error) throw error
        setMessage('Si el correo tiene una cuenta habilitada, recibirás un enlace para restablecer tu contraseña.')
      } else if (reset) {
        if (!session)
          throw new Error(
            activation
              ? 'Abre el enlace de invitación que recibiste por correo.'
              : 'Abre el enlace de recuperación que recibiste por correo.',
          )
        if (password !== fields.get('confirmation')) throw new Error('Las contraseñas no coinciden.')
        const { error } = await client.auth.updateUser({ password })
        if (error) throw error
        if (activation) {
          navigate('/dashboard')
          return
        }
        if (!(await onSignOut())) throw new Error('La contraseña cambió, pero no se pudo cerrar la sesión.')
        onPasswordChanged()
      } else {
        const { error } = await client.auth.signInWithPassword({ email, password })
        if (error) throw error
        navigate('/dashboard')
      }
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="auth-layout">
      <div className="auth-intro">
        <img className="auth-intro-logo" src="/gfr-logo-stacked.png" alt="González Flórez Radiología Especializada" />
        <h1>
          Gestión Biomédica y Metrología,
          <br />
          en un solo lugar.
        </h1>
        <p>
          Acceso exclusivo para el equipo de Ingeniería Biomédica y Tecnología de{' '}
          <strong>González Flórez · Radiología Especializada</strong> y <strong>Metrum SAS</strong>: roles{' '}
          <strong>TI (Administrador)</strong> y <strong>Operativa (Ingeniería Biomédica)</strong>.
        </p>
      </div>
      <section className="auth-card">
        <button className="portal-link" onClick={() => navigate('/')}>
          <ChevronLeft size={15} /> Volver al portal público
        </button>
        <h2>
          {forgot ? 'Recuperar contraseña' : activation ? 'Activa tu cuenta' : reset ? 'Nueva contraseña' : 'Iniciar sesión'}
        </h2>
        <p>
          {forgot
            ? 'Te enviaremos un enlace a tu correo registrado.'
            : reset
              ? 'Elige una contraseña segura.'
              : 'Ingresa con tu correo institucional.'}
        </p>
        {session && !reset ? (
          <div className="auth-existing">
            <p>{profile ? `Sesión activa: ${profile.correo}` : 'Hay una sesión activa sin acceso autorizado.'}</p>
            {profile && (
              <button className="button button-primary" onClick={() => navigate('/dashboard')}>
                Ir al dashboard
              </button>
            )}
            <button className="button button-secondary" onClick={onSignOut}>
              Cerrar sesión
            </button>
          </div>
        ) : (
          <form onSubmit={submit}>
            {!reset && (
              <label className="form-field">
                <span>Correo electrónico</span>
                <input
                  name="email"
                  type="email"
                  defaultValue="jonathan.martinez@gasparsoftware.com"
                  autoComplete="email"
                  required
                />
              </label>
            )}
            {!forgot && (
              <label className="form-field">
                <span>{reset ? 'Nueva contraseña' : 'Contraseña'}</span>
                <input
                  name="password"
                  type="password"
                  defaultValue={!supabase ? 'Jota113026*' : undefined}
                  autoComplete={reset ? 'new-password' : 'current-password'}
                  required
                />
              </label>
            )}
            {reset && (
              <label className="form-field">
                <span>Confirmar contraseña</span>
                <input name="confirmation" type="password" autoComplete="new-password" required />
              </label>
            )}
            <button className="button button-primary auth-submit" disabled={busy} type="submit">
              {busy ? 'Procesando…' : forgot ? 'Enviar enlace' : reset ? 'Guardar contraseña' : 'Ingresar'}
            </button>
          </form>
        )}

        {!supabase && !forgot && !reset && (
          <div style={{ marginTop: 18, paddingTop: 16, borderTop: '1px solid #e2e8f0' }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: '#475569', marginBottom: 8 }}>
              Acceso rápido (Modo Local sin variables Supabase):
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <button type="button" className="button button-secondary" onClick={() => onStartDemo('ti')}>
                <ShieldCheck size={14} /> Entrar como TI
              </button>
              <button type="button" className="button button-secondary" onClick={() => onStartDemo('operativa')}>
                <Stethoscope size={14} /> Entrar Operativa
              </button>
            </div>
          </div>
        )}

        {(error || authError) && (
          <div className="portal-error" role="alert">
            {error || authError}
          </div>
        )}
        {(message || authInfo) && (
          <div className="portal-success" role="status">
            {message || authInfo}
          </div>
        )}
        <button
          className="portal-link auth-forgot"
          onClick={() => navigate(forgot || reset ? '/iniciar-sesion' : '/recuperar-contrasena')}
        >
          {forgot || reset ? 'Volver a iniciar sesión' : '¿Olvidaste tu contraseña?'}
        </button>
      </section>
    </main>
  )
}
