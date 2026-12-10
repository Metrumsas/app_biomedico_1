import { useCallback, useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  Eye,
  EyeOff,
  Lock,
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
import { errorMessage, portalRequest, validateStrongPassword } from './lib/portal-api'
import type { Profile } from './lib/portal-api'
import { isUserRole } from './lib/roles'
import SignaturePad from './SignaturePad'

const otpVerifiedTokens = new Set<string>()
const invitationExpired =
  'El enlace de invitación venció o ya fue usado. Solicita al administrador principal (jonathan@metrumsas.com) que reenvíe la invitación.'
const recoveryExpired =
  'El enlace de recuperación venció o ya fue usado. Solicita un nuevo enlace para restablecer tu contraseña.'
const INACTIVITY_TIMEOUT_MS = 30 * 60 * 1000 // 30 minutos de inactividad
const LOCAL_LOCKOUT_KEY = 'biomedico_gfr_lockout_v1_'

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
  const hasAccessToken = Boolean(hash.get('access_token') || params.get('code'))
  const isInvitePath = pathname === '/activar-cuenta' || urlType === 'invite'
  const isRecoveryPath =
    pathname === '/restablecer-contrasena' ||
    urlType === 'recovery' ||
    (hasAccessToken && !isInvitePath)

  if (!isRecoveryPath && !isInvitePath) return {}

  const targetPath = isInvitePath ? '/activar-cuenta' : '/restablecer-contrasena'
  if (
    params.get('error_description') ||
    hash.get('error_description') ||
    params.get('error_code') ||
    hash.get('error_code')
  ) {
    window.history.replaceState({}, '', targetPath)
    return {
      kind: isInvitePath ? 'invite' : 'recovery',
      error: isInvitePath ? invitationExpired : recoveryExpired,
      isRecoveryUrl: isRecoveryPath,
    }
  }

  const token = params.get('token_hash') || hash.get('token_hash')
  const effectiveKind: 'invite' | 'recovery' = isInvitePath ? 'invite' : 'recovery'

  if (token && !otpVerifiedTokens.has(token)) {
    return {
      kind: effectiveKind,
      token,
      info:
        effectiveKind === 'invite'
          ? 'Validando tu invitación oficial…'
          : 'Validando tu enlace de restauración de contraseña…',
      isRecoveryUrl: effectiveKind === 'recovery',
    }
  }

  return {
    kind: effectiveKind,
    info:
      effectiveKind === 'invite'
        ? 'Completa tus datos profesionales, firma digital y contraseña para activar tu cuenta.'
        : 'Enlace verificado. Define tu nueva contraseña segura para desbloquear y recuperar tu cuenta.',
    isRecoveryUrl: effectiveKind === 'recovery',
  }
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
  const [profile, setProfile] = useState<Profile | null>(null)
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
    const sbClient = supabase
    if (!sbClient || !tokenHash || !kind || otpVerifiedTokens.has(tokenHash)) return
    otpVerifiedTokens.add(tokenHash)
    const cleanPath = kind === 'invite' ? '/activar-cuenta' : '/restablecer-contrasena'
    window.history.replaceState({}, '', cleanPath)
    void sbClient.auth.verifyOtp({ type: kind, token_hash: tokenHash }).then(({ data, error }) => {
      if (error) {
        // Si se envió type='recovery' hacia /activar-cuenta, reintentar con type='recovery'
        if (kind === 'invite') {
          void sbClient.auth.verifyOtp({ type: 'recovery', token_hash: tokenHash }).then(retry => {
            if (retry.error) {
              setUrlOtp({
                kind,
                error: invitationExpired,
                isRecoveryUrl: false,
              })
              return
            }
            if (retry.data?.session) setSession(retry.data.session)
            setPath('/activar-cuenta')
            setUrlOtp({
              kind: 'invite',
              info: 'Invitación verificada. Completa tus datos profesionales, firma digital y contraseña para activar tu cuenta.',
              isRecoveryUrl: false,
            })
          })
          return
        }
        setUrlOtp({
          kind,
          error: recoveryExpired,
          isRecoveryUrl: kind === 'recovery',
        })
        return
      }
      if (data?.session) setSession(data.session)
      if (kind === 'recovery') {
        setRecovery(true)
        setPath('/restablecer-contrasena')
      } else {
        setPath('/activar-cuenta')
      }
      setUrlOtp({
        kind,
        info:
          kind === 'invite'
            ? 'Invitación verificada. Completa tus datos profesionales, firma digital y contraseña para activar tu cuenta.'
            : 'Enlace verificado. Define tu nueva contraseña segura para desbloquear y recuperar tu cuenta.',
        isRecoveryUrl: kind === 'recovery',
      })
    })
  }, [urlOtp.kind, urlOtp.token])

  const loadProfile = useCallback(async (activeSession: Session | null, silent = false) => {
    if (!supabase || !activeSession) {
      setProfile(null)
      setLoading(false)
      return
    }
    if (!silent) {
      setLoading(true)
    }
    const { data, error } = await supabase
      .from('perfiles')
      .select(
        'id, identificacion, nombre_completo, correo, telefono, registro_invima, cargo, rol, foto_url, firma_data_url, bloqueado, motivo_bloqueo, intentos_fallidos, perfil_completo',
      )
      .eq('id', activeSession.user.id)
      .maybeSingle()

    if (error) {
      if (!silent) {
        setAuthError(error.message)
        setProfile(null)
      }
    } else if (!data || !isUserRole(data.rol)) {
      setAuthError('Tu cuenta no tiene un rol autorizado (TI u Operativa). Contacta al administrador.')
      setProfile(null)
    } else if (data.bloqueado) {
      setAuthError(
        data.motivo_bloqueo === 'intentos_fallidos'
          ? 'Tu cuenta fue bloqueada por seguridad tras 3 intentos fallidos. Debes restablecer tu contraseña para desbloquear el acceso.'
          : 'Tu cuenta se encuentra suspendida por el administrador.',
      )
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
        bloqueado: data.bloqueado,
        motivo_bloqueo: data.motivo_bloqueo,
        intentos_fallidos: data.intentos_fallidos,
        perfil_completo: data.perfil_completo,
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
      void loadProfile(data.session, false)
    })

    const { data: listener } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (event === 'PASSWORD_RECOVERY') {
        setRecovery(true)
        window.history.replaceState({}, '', '/restablecer-contrasena')
        setPath('/restablecer-contrasena')
      }
      setSession(nextSession)
      // Actualizar en modo silencioso para no desmontar el Dashboard ni cerrar modales abiertos al cambiar de pestaña/ventana
      void loadProfile(nextSession, true)
    })

    return () => {
      window.removeEventListener('popstate', onPopState)
      listener.subscription.unsubscribe()
    }
  }, [loadProfile])

  const signOut = useCallback(async (): Promise<boolean> => {
    if (!supabase) {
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
  }, [navigate])

  // Cierre automático de sesión por inactividad (30 minutos)
  useEffect(() => {
    if (!profile) return
    let timer: ReturnType<typeof setTimeout>
    const resetTimer = () => {
      clearTimeout(timer)
      timer = setTimeout(() => {
        void signOut().then(() => {
          setAuthInfo('Por seguridad, tu sesión se cerró automáticamente tras 30 minutos de inactividad.')
          navigate('/iniciar-sesion')
        })
      }, INACTIVITY_TIMEOUT_MS)
    }
    const events = ['mousemove', 'mousedown', 'keydown', 'touchstart', 'scroll']
    events.forEach(ev => window.addEventListener(ev, resetTimer, { passive: true }))
    resetTimer()
    return () => {
      clearTimeout(timer)
      events.forEach(ev => window.removeEventListener(ev, resetTimer))
    }
  }, [profile, signOut, navigate])

  const privateRoute = path.startsWith('/dashboard')
  if (loading && !profile && privateRoute) {
    return <div className="portal-loading">Verificando credenciales de seguridad · González Flórez…</div>
  }

  // Si el usuario autenticado fue invitado pero aún no ha completado sus datos profesionales, llevarlo a /activar-cuenta
  if (privateRoute && profile && !recovery && path !== '/activar-cuenta') {
    if (profile.perfil_completo === false && profile.correo.toLowerCase() !== 'jonathan@metrumsas.com') {
      return (
        <div className="portal-shell">
          <AuthForm
            key="/activar-cuenta"
            path="/activar-cuenta"
            session={session}
            profile={profile}
            authError={authError}
            authInfo="Completa tus datos profesionales y firma digital para finalizar la activación de tu cuenta."
            navigate={navigate}
            onSignOut={signOut}
            onProfileCompleted={updated => {
              setRecovery(false)
              setUrlOtp({})
              setProfile(updated)
              navigate('/dashboard')
            }}
            onPasswordChanged={() => {
              setRecovery(false)
              setUrlOtp({})
            }}
          />
        </div>
      )
    }
    return <Dashboard user={profile} onSignOut={signOut} />
  }

  const authView =
    privateRoute ||
    recovery ||
    urlOtp.kind === 'invite' ||
    urlOtp.kind === 'recovery' ||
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

      {authView ? (
        <AuthForm
          key={
            urlOtp.kind === 'invite'
              ? '/activar-cuenta'
              : recovery || urlOtp.kind === 'recovery'
                ? '/restablecer-contrasena'
                : path
          }
          path={
            urlOtp.kind === 'invite'
              ? '/activar-cuenta'
              : recovery || urlOtp.kind === 'recovery'
                ? '/restablecer-contrasena'
                : privateRoute
                  ? '/iniciar-sesion'
                  : path
          }
          session={session}
          profile={profile}
          authError={((path === '/activar-cuenta' || path === '/restablecer-contrasena') && urlOtp.error) || authError}
          authInfo={((path === '/activar-cuenta' || path === '/restablecer-contrasena') && urlOtp.info) || authInfo}
          navigate={navigate}
          onSignOut={signOut}
          onProfileCompleted={updated => {
            setRecovery(false)
            setUrlOtp({})
            setProfile(updated)
            navigate('/dashboard')
          }}
          onPasswordChanged={() => {
            setRecovery(false)
            setUrlOtp({})
            setAuthInfo('Contraseña actualizada y cuenta desbloqueada. Inicia sesión con tu nueva contraseña.')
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
  onProfileCompleted,
  onPasswordChanged,
}: {
  path: string
  session: Session | null
  profile: Profile | null
  authError: string
  authInfo: string
  navigate: (path: string) => void
  onSignOut: () => Promise<boolean>
  onProfileCompleted: (profile: Profile) => void
  onPasswordChanged: () => void
}) {
  const params = new URLSearchParams(window.location.search)
  const prefilledEmail = params.get('correo') || ''

  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [lockedAccountEmail, setLockedAccountEmail] = useState('')
  const [passwordDraft, setPasswordDraft] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [firmaActivacion, setFirmaActivacion] = useState('')

  const forgot = path === '/recuperar-contrasena'
  const reset = path === '/restablecer-contrasena' || path === '/activar-cuenta'
  const activation = path === '/activar-cuenta'

  function setLocalFailedAttempts(email: string, count: number) {
    try {
      if (count <= 0) localStorage.removeItem(`${LOCAL_LOCKOUT_KEY}${email}`)
      else localStorage.setItem(`${LOCAL_LOCKOUT_KEY}${email}`, String(count))
    } catch {
      // ignore
    }
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    setBusy(true)
    setError('')
    setMessage('')
    try {
      const email = String(fields.get('email') ?? prefilledEmail ?? '').trim().toLowerCase()
      const password = String(fields.get('password') ?? '')
      const client = requireSupabase()

      if (forgot) {
        if (!email) throw new Error('Ingresa tu correo electrónico institucional.')
        // Enviar enlace firmado de recuperación o activación directamente por nuestro SMTP corporativo
        await portalRequest({
          action: 'request-password-recovery',
          correo: email,
        })
        setLocalFailedAttempts(email, 0)
        setMessage(
          'Hemos enviado un enlace oficial a tu correo electrónico para restablecer tu contraseña y desbloquear tu cuenta.',
        )
        return
      }

      if (reset) {
        if (!session) {
          throw new Error(
            activation
              ? 'Abre el enlace de invitación enviado a tu correo electrónico. Si venció, solicita al administrador principal (jonathan@metrumsas.com) que lo reenvíe.'
              : 'Abre el enlace de restauración enviado a tu correo electrónico. Si venció, solicita uno nuevo.',
          )
        }
        const pwdPolicyError = validateStrongPassword(password)
        if (pwdPolicyError) throw new Error(pwdPolicyError)
        if (password !== fields.get('confirmation')) {
          throw new Error('Las contraseñas no coinciden.')
        }

        if (activation) {
          const identificacion = String(fields.get('identificacion') ?? '').trim()
          const nombreCompleto = String(fields.get('nombre_completo') ?? '').trim()
          const telefono = String(fields.get('telefono') ?? '').trim()
          const cargo = String(fields.get('cargo') ?? '').trim()
          const registroInvima = String(fields.get('registro_invima') ?? 'No aplica').trim()

          if (identificacion.length < 4) {
            throw new Error('Ingresa tu número de documento de identificación.')
          }
          if (nombreCompleto.length < 3) {
            throw new Error('Ingresa tu nombre y apellidos completos.')
          }
          if (!firmaActivacion) {
            throw new Error('Por favor traza tu firma digital para los reportes y certificados biomédicos.')
          }

          const { error: updatePwdErr } = await client.auth.updateUser({ password })
          if (updatePwdErr) throw updatePwdErr

          const { data: updatedProf, error: rpcErr } = await client.rpc('completar_activacion_perfil', {
            p_identificacion: identificacion,
            p_nombre_completo: nombreCompleto,
            p_telefono: telefono,
            p_cargo: cargo || 'Ingeniería Biomédica',
            p_registro_invima: registroInvima || 'No aplica',
            p_firma_data_url: firmaActivacion,
          })
          if (rpcErr) throw rpcErr

          const userEmail = (session.user.email || '').toLowerCase()
          setLocalFailedAttempts(userEmail, 0)

          if (updatedProf && typeof updatedProf === 'object') {
            onProfileCompleted(updatedProf as Profile)
          } else {
            navigate('/dashboard')
          }
          return
        }

        // Flujo de Restaurar Contraseña (/restablecer-contrasena): actualiza clave y desbloquea cuenta
        const { error: updateErr } = await client.auth.updateUser({ password })
        if (updateErr) throw updateErr

        await client.rpc('restablecer_acceso_tras_cambio_clave')
        if (session.user.email) {
          setLocalFailedAttempts(session.user.email.toLowerCase(), 0)
        }

        if (!(await onSignOut())) {
          throw new Error('La contraseña se actualizó, pero no se pudo cerrar la sesión temporal.')
        }
        onPasswordChanged()
        return
      }

      // Flujo de Inicio de Sesión Estricto: La base de datos es la única fuente de verdad para bloqueos y suspensiones
      const { data: preCheck } = await client.rpc('verificar_estado_acceso', { p_correo: email })
      const checkObj = preCheck && typeof preCheck === 'object' ? (preCheck as Record<string, unknown>) : null
      const dbBlocked = Boolean(checkObj?.bloqueado)
      const dbMotivo = String(checkObj?.motivo_bloqueo ?? '').trim()
      const dbPerfilCompleto = checkObj && 'perfil_completo' in checkObj ? Boolean(checkObj.perfil_completo) : true

      // Si en la base de datos NO está bloqueado, limpiamos cualquier bloqueo antiguo guardado en localStorage
      if (!dbBlocked) {
        setLocalFailedAttempts(email, Number(checkObj?.intentos_fallidos ?? 0))
      }

      // 1. Verificar si la cuenta fue SUSPENDIDA por el Administrador
      if (dbBlocked && dbMotivo === 'administrador') {
        setLockedAccountEmail('')
        throw new Error(
          'CUENTA SUSPENDIDA POR EL ADMINISTRADOR: Tu acceso a la plataforma fue suspendido por el administrador del sistema (jonathan@metrumsas.com). Comunícate con la dirección de Ingeniería Biomédica para habilitar nuevamente tu cuenta.',
        )
      }

      // 2. Verificar si la cuenta está BLOQUEADA por 3 intentos fallidos de contraseña
      if (dbBlocked) {
        setLockedAccountEmail(email)
        throw new Error(
          'ACCESO BLOQUEADO POR SEGURIDAD: Se superó el límite de 3 intentos fallidos de contraseña. Haz clic en "Restaurar contraseña ahora para desbloquear cuenta" para recibir un enlace de desbloqueo en tu correo.',
        )
      }

      // 3. Verificar si es un usuario invitado que aún no ha activado su cuenta ni creado contraseña
      if (checkObj?.existe && !dbPerfilCompleto && email !== 'jonathan@metrumsas.com') {
        setLockedAccountEmail(email)
        throw new Error(
          'CUENTA PENDIENTE DE ACTIVACIÓN: Aún no has completado tu registro inicial ni definido tu contraseña. Abre el correo de invitación enviado a tu bandeja o haz clic abajo para recibir un nuevo enlace de activación.',
        )
      }

      const { error: signInErr } = await client.auth.signInWithPassword({ email, password })
      if (signInErr) {
        const { data: strikeData } = await client.rpc('registrar_intento_fallido', { p_correo: email })
        const strikeObj = strikeData && typeof strikeData === 'object' ? (strikeData as Record<string, unknown>) : null
        const strikeBlocked = Boolean(strikeObj?.bloqueado)
        const strikeMotivo = String(strikeObj?.motivo_bloqueo ?? '').trim()
        const effectiveAttempts = Number(strikeObj?.intentos_fallidos ?? 1)

        setLocalFailedAttempts(email, effectiveAttempts)

        if (strikeBlocked && strikeMotivo === 'administrador') {
          setLockedAccountEmail('')
          throw new Error(
            'CUENTA SUSPENDIDA POR EL ADMINISTRADOR: Tu acceso a la plataforma fue suspendido por el administrador del sistema (jonathan@metrumsas.com). Comunícate con la dirección de Ingeniería Biomédica para habilitar nuevamente tu cuenta.',
          )
        }

        if (strikeBlocked || effectiveAttempts >= 3) {
          setLockedAccountEmail(email)
          void portalRequest({ action: 'notify-lockout', correo: email }).catch(() => {})
          throw new Error(
            'Tu cuenta ha sido BLOQUEADA por seguridad tras 3 intentos fallidos de contraseña. Haz clic en "Restaurar contraseña ahora para desbloquear cuenta" para recibir un enlace en tu correo.',
          )
        }

        const restantes = Math.max(0, 3 - effectiveAttempts)
        throw new Error(
          `Contraseña incorrecta. Intento ${effectiveAttempts} de 3 (${restantes} ${
            restantes === 1 ? 'intento restante' : 'intentos restantes'
          } antes del bloqueo de seguridad). Usa el ícono del ojo para verificar la clave escrita.`,
        )
      }

      // Si las credenciales fueron válidas, verificar una vez más el estado de la cuenta
      const { data: postCheck } = await client.rpc('verificar_estado_acceso', { p_correo: email })
      const postObj = postCheck && typeof postCheck === 'object' ? (postCheck as Record<string, unknown>) : null
      if (Boolean(postObj?.bloqueado)) {
        await client.auth.signOut()
        if (String(postObj?.motivo_bloqueo ?? '') === 'administrador') {
          setLockedAccountEmail('')
          throw new Error(
            'CUENTA SUSPENDIDA POR EL ADMINISTRADOR: Tu acceso a la plataforma se encuentra suspendido por el administrador.',
          )
        }
        setLockedAccountEmail(email)
        throw new Error(
          'Esta cuenta se encuentra bloqueada por seguridad. Debes restablecer tu contraseña para desbloquear el acceso.',
        )
      }

      await client.rpc('restablecer_acceso_tras_cambio_clave')
      setLocalFailedAttempts(email, 0)
      setLockedAccountEmail('')
      navigate('/dashboard')
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const pwdChecks = [
    { label: 'Mínimo 10 caracteres', ok: passwordDraft.length >= 10 },
    { label: 'Al menos 1 letra mayúscula (A-Z)', ok: /[A-Z]/.test(passwordDraft) },
    { label: 'Al menos 1 letra minúscula (a-z)', ok: /[a-z]/.test(passwordDraft) },
    { label: 'Al menos 1 número (0-9)', ok: /[0-9]/.test(passwordDraft) },
    { label: 'Al menos 1 símbolo especial (* # @ $ !)', ok: /[^A-Za-z0-9]/.test(passwordDraft) },
  ]

  return (
    <main className="auth-layout" style={activation ? { gridTemplateColumns: '1fr 560px', maxWidth: 1140 } : undefined}>
      <div className="auth-intro">
        <img className="auth-intro-logo" src="/gfr-logo-stacked.png" alt="González Flórez Radiología Especializada" />
        <h1>
          Gestión Biomédica y Metrología,
          <br />
          en un solo lugar.
        </h1>
        <p>
          Acceso protegido para el equipo de Ingeniería Biomédica y Tecnología de{' '}
          <strong>González Flórez · Radiología Especializada</strong> y <strong>Metrum SAS</strong>.
        </p>
        <div className="intake-note" style={{ marginTop: 22 }}>
          <Lock size={19} />
          <div>
            <strong>Protocolo de Seguridad Activo</strong>
            <br />
            El acceso está protegido mediante verificación de credenciales, bloqueo automático tras 3 intentos fallidos
            y cierre de sesión por inactividad (30 min).
          </div>
        </div>
      </div>

      <section className="auth-card">
        <button className="portal-link" onClick={() => navigate('/')}>
          <ChevronLeft size={15} /> Volver al portal público
        </button>
        <h2>
          {forgot
            ? 'Restaurar contraseña'
            : activation
              ? 'Completa tu Registro y Activa tu Cuenta'
              : reset
                ? 'Definir nueva contraseña'
                : 'Iniciar sesión'}
        </h2>
        <p>
          {forgot
            ? 'Ingresa tu correo institucional para recibir el enlace de restauración y desbloqueo de cuenta.'
            : activation
              ? 'Estos datos alimentarán automáticamente tu ficha profesional en el módulo de Personal.'
              : reset
                ? 'Define tu nueva contraseña cumpliendo los criterios de seguridad.'
                : 'Ingresa exclusivamente con tu correo institucional y contraseña.'}
        </p>

        {session && !reset ? (
          <div className="auth-existing">
            <p>{profile ? `Sesión activa: ${profile.correo}` : 'Sesión pendiente de autorización.'}</p>
            {profile && (
              <button className="button button-primary" onClick={() => navigate('/dashboard')}>
                Ir al panel biomédico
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
                <span>Correo electrónico institucional *</span>
                <input
                  name="email"
                  type="email"
                  defaultValue={prefilledEmail}
                  placeholder="nombre@metrumsas.com"
                  autoComplete="email"
                  required
                />
              </label>
            )}

            {activation && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
                <label className="form-field" style={{ gridColumn: 'span 2', marginBottom: 0 }}>
                  <span>Nombre y Apellidos Completos *</span>
                  <input
                    name="nombre_completo"
                    defaultValue={profile?.nombre_completo || (session?.user?.user_metadata?.nombre_completo as string) || ''}
                    placeholder="Ej. Luisa Fernanda Tarazona"
                    required
                  />
                </label>
                <label className="form-field" style={{ marginBottom: 0 }}>
                  <span>N.º de Identificación (Cédula) *</span>
                  <input name="identificacion" placeholder="Ej. 1098724281" required />
                </label>
                <label className="form-field" style={{ marginBottom: 0 }}>
                  <span>Teléfono Celular *</span>
                  <input name="telefono" placeholder="Ej. 3180000000" required />
                </label>
                <label className="form-field" style={{ marginBottom: 0 }}>
                  <span>Cargo / Especialidad *</span>
                  <input name="cargo" defaultValue="Ingeniería Biomédica" required />
                </label>
                <label className="form-field" style={{ marginBottom: 0 }}>
                  <span>Registro Sanitario INVIMA (RH) *</span>
                  <input name="registro_invima" placeholder="Ej. RH-201907-372 o No aplica" required />
                </label>
                <div style={{ gridColumn: 'span 2', marginTop: 4 }}>
                  <SignaturePad
                    label="Tu Firma Digital Oficial (Para Reportes y Certificados PDF) *"
                    value={firmaActivacion}
                    onChange={setFirmaActivacion}
                  />
                </div>
              </div>
            )}

            {!forgot && (
              <div className="form-field">
                <span>{reset ? 'Nueva contraseña segura *' : 'Contraseña *'}</span>
                <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                  <input
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    value={reset ? passwordDraft : undefined}
                    onChange={reset ? e => setPasswordDraft(e.target.value) : undefined}
                    placeholder={reset ? 'Mínimo 10 caracteres con mayúscula, número y símbolo' : 'Ingresa tu contraseña'}
                    autoComplete={reset ? 'new-password' : 'current-password'}
                    required
                    style={{ width: '100%', paddingRight: 44 }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(prev => !prev)}
                    title={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
                    aria-label={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
                    style={{
                      position: 'absolute',
                      right: 8,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'transparent',
                      border: 0,
                      padding: '4px 6px',
                      cursor: 'pointer',
                      color: '#64748B',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>
            )}

            {reset && (
              <>
                <div className="form-field">
                  <span>Confirmar nueva contraseña *</span>
                  <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                    <input
                      name="confirmation"
                      type={showConfirmPassword ? 'text' : 'password'}
                      placeholder="Repite la contraseña"
                      autoComplete="new-password"
                      required
                      style={{ width: '100%', paddingRight: 44 }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(prev => !prev)}
                      title={showConfirmPassword ? 'Ocultar confirmación' : 'Ver confirmación'}
                      aria-label={showConfirmPassword ? 'Ocultar confirmación' : 'Ver confirmación'}
                      style={{
                        position: 'absolute',
                        right: 8,
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'transparent',
                        border: 0,
                        padding: '4px 6px',
                        cursor: 'pointer',
                        color: '#64748B',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>
                <div
                  style={{
                    padding: '12px 14px',
                    borderRadius: 12,
                    background: '#EBFEFF',
                    border: '1px solid #13D3F766',
                    marginBottom: 16,
                    fontSize: 12,
                  }}
                >
                  <strong style={{ display: 'block', marginBottom: 6, color: '#0A2540' }}>
                    Requisitos de seguridad de la contraseña:
                  </strong>
                  {pwdChecks.map(c => (
                    <div
                      key={c.label}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        color: c.ok ? '#059669' : '#64748b',
                        fontWeight: c.ok ? 700 : 500,
                        marginBottom: 2,
                      }}
                    >
                      <CheckCircle2 size={13} /> {c.label}
                    </div>
                  ))}
                </div>
              </>
            )}

            <button className="button button-primary auth-submit" disabled={busy} type="submit">
              {busy
                ? 'Verificando seguridad…'
                : forgot
                  ? 'Enviar enlace de restauración'
                  : activation
                    ? 'Guardar mis datos y activar cuenta'
                    : reset
                      ? 'Guardar nueva contraseña'
                      : 'Ingresar'}
            </button>
          </form>
        )}

        {(error || authError) && (
          <div className="portal-error" role="alert">
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
              <AlertTriangle size={17} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{error || authError}</span>
            </div>
            {lockedAccountEmail && !forgot && (
              <div style={{ marginTop: 10 }}>
                <button
                  type="button"
                  className="button button-primary"
                  style={{ width: '100%', minHeight: 36, fontSize: 12 }}
                  onClick={() =>
                    navigate(`/recuperar-contrasena?correo=${encodeURIComponent(lockedAccountEmail)}`)
                  }
                >
                  Restaurar contraseña ahora para desbloquear cuenta
                </button>
              </div>
            )}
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
          {forgot || reset ? 'Volver a iniciar sesión' : '¿Olvidaste tu contraseña o tu cuenta fue bloqueada?'}
        </button>
      </section>
    </main>
  )
}
