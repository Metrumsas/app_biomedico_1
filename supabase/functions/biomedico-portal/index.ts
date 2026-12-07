// Edge Function de Seguridad, Invitaciones, Administración de Usuarios (Exclusivo jonathan@metrumsas.com)
// y Envío de Correos Corporativos · González Flórez Radiología Especializada (Metrum SAS)
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1'
import nodemailer from 'npm:nodemailer@6.9.16'

const SUPERADMIN_EMAIL = 'jonathan@metrumsas.com'
const DEFAULT_APP_URL = 'https://app-biomedico-1.vercel.app'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function escapeHtml(value: unknown): string {
  return toHtmlEntities(
    String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;'),
  )
}

function toHtmlEntities(str: string): string {
  return str.replace(/[\u00A0-\u9999]/g, ch => `&#${ch.charCodeAt(0)};`)
}

function buildCorporateEmailShell(params: {
  badge: string
  title: string
  greeting: string
  bodyHtml: string
  ctaLabel?: string
  ctaUrl?: string
  footerNote?: string
  appUrl: string
}): string {
  const logoUrl = `${params.appUrl}/gfr-logo-horizontal.png`
  return toHtmlEntities(`<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta http-equiv="Content-Type" content="text/html; charset=UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(params.title)}</title>
</head>
<body style="margin:0;padding:0;background-color:#F8F8F8;font-family:'Open Sans',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1C1B1F;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F8F8F8;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;background-color:#FFFFFF;border-radius:24px;overflow:hidden;border:1px solid #E2E8F0;box-shadow:0 12px 32px rgba(10,37,64,0.06);">
          <!-- Header Blanco con Logo Oficial -->
          <tr>
            <td style="padding:24px 32px;background-color:#FFFFFF;border-bottom:1px solid #E2E8F0;" align="left">
              <img src="${logoUrl}" alt="González Flórez Radiología Especializada" style="height:46px;width:auto;display:block;" />
            </td>
          </tr>
          <!-- Banner Gradiente Institucional -->
          <tr>
            <td style="padding:32px;background:linear-gradient(95deg,#007DFC 0%,#1089FE 55%,#13D3F7 100%);color:#FFFFFF;">
              <span style="display:inline-block;padding:5px 13px;border-radius:9999px;background:rgba(255,255,255,0.2);font-size:11px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;color:#FFFFFF;">
                ${escapeHtml(params.badge)}
              </span>
              <h1 style="margin:14px 0 0;font-size:24px;font-weight:800;line-height:1.25;color:#FFFFFF;">
                ${escapeHtml(params.title)}
              </h1>
            </td>
          </tr>
          <!-- Cuerpo del Mensaje -->
          <tr>
            <td style="padding:32px;">
              <p style="margin:0 0 16px;font-size:15px;font-weight:700;color:#0A2540;">
                ${escapeHtml(params.greeting)}
              </p>
              <div style="font-size:14px;line-height:1.7;color:#374151;">
                ${params.bodyHtml}
              </div>
              ${
                params.ctaLabel && params.ctaUrl
                  ? `<div style="margin:28px 0 24px;text-align:center;">
                      <a href="${params.ctaUrl}" style="display:inline-block;padding:14px 30px;border-radius:9999px;background-color:#1089FE;color:#FFFFFF;font-size:13.5px;font-weight:800;text-decoration:none;letter-spacing:0.03em;box-shadow:0 6px 18px rgba(16,137,254,0.28);">
                        ${escapeHtml(params.ctaLabel)}
                      </a>
                    </div>
                    <p style="margin:0;font-size:11.5px;color:#6B7280;word-break:break-all;">
                      Si el botón no abre directamente, copia y pega este enlace seguro en tu navegador:<br />
                      <a href="${params.ctaUrl}" style="color:#1089FE;text-decoration:underline;">${params.ctaUrl}</a>
                    </p>`
                  : ''
              }
              ${
                params.footerNote
                  ? `<div style="margin-top:24px;padding:14px 18px;border-radius:14px;background-color:#EBFEFF;border:1px solid #13D3F766;font-size:12.5px;color:#003333;line-height:1.6;">
                      ${params.footerNote}
                    </div>`
                  : ''
              }
            </td>
          </tr>
          <!-- Footer Institucional -->
          <tr>
            <td style="padding:20px 32px;background-color:#0A2540;color:#E2E8F0;font-size:11.5px;text-align:center;line-height:1.6;">
              <strong style="color:#13D3F7;">González Flórez · Radiología Especializada</strong> · Ingeniería Biomédica y Metrología (Metrum SAS)<br />
              Mensaje automático de seguridad. Por favor no respondas a este correo.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`)
}

async function sendSmtpEmail(to: string, subject: string, html: string): Promise<boolean> {
  const host = Deno.env.get('SMTP_HOST')
  const port = Number(Deno.env.get('SMTP_PORT') || 465)
  const user = Deno.env.get('SMTP_USER')
  const pass = Deno.env.get('SMTP_PASS')
  const from = {
    name: 'Gonz\u00E1lez Fl\u00F3rez \u00B7 Ingenier\u00EDa Biom\u00E9dica',
    address: user || 'jonathan@metrumsas.com',
  }

  if (!host || !user || !pass) return false

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  })
  await transporter.sendMail({
    from,
    to,
    subject,
    html,
    encoding: 'utf-8',
  })
  return true
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  function jsonResponse(payload: unknown, status = 200) {
    return new Response(JSON.stringify(payload), {
      status,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? ''
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? ''
    const appUrl = (Deno.env.get('PORTAL_APP_URL') || DEFAULT_APP_URL).replace(/\/+$/, '')

    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })

    const body = await req.json()
    const action = String(body.action ?? '')

    // ========================================================================
    // ACCIONES PÚBLICAS DE SEGURIDAD EN EL LOGIN (BLOQUEO TRAS 3 INTENTOS)
    // ========================================================================
    // 0. PREVISUALIZACIÓN DE CORREO DE INVITACIÓN (CON CODIFICACIÓN UTF-8 Y ASUNTO UNIFICADO)
    if (action === 'preview-invite') {
      const correo = String(body.correo ?? SUPERADMIN_EMAIL).trim().toLowerCase()
      const nombre = String(body.nombre_completo ?? 'Jonathan Martinez Bedoya').trim()
      const rolLabel = 'Operativa (Ingeniería Biomédica)'
      const activationUrl = `${appUrl}/activar-cuenta?type=invite`

      const htmlInvite = buildCorporateEmailShell({
        appUrl,
        badge: 'INVITACIÓN OFICIAL · PLATAFORMA BIOMÉDICA',
        title: 'Bienvenido(a) al Sistema de Ingeniería Biomédica',
        greeting: `Hola, ${nombre}:`,
        bodyHtml: `
          <p>El administrador de <strong>González Flórez · Radiología Especializada (Metrum SAS)</strong> ha creado una solicitud de acceso para ti con el rol de:</p>
          <p style="margin:14px 0;"><span style="display:inline-block;padding:6px 14px;border-radius:9999px;background-color:#EBFEFF;border:1px solid #13D3F7;color:#007DFC;font-weight:800;font-size:13px;">Rol asignado: ${escapeHtml(rolLabel)}</span></p>
          <p>Para activar tu cuenta y alimentar tu ficha en el módulo de <strong>Personal</strong>, haz clic en el botón inferior para:</p>
          <ol style="margin:10px 0 16px;padding-left:20px;">
            <li>Registrar tu <strong>Número de Identificación</strong>, <strong>Teléfono</strong>, <strong>Cargo</strong> y <strong>Registro Sanitario INVIMA (RH)</strong>.</li>
            <li>Registrar tu <strong>Firma Digital</strong> para reportes y certificados.</li>
            <li>Crear tu <strong>Contraseña Personal de Acceso</strong>.</li>
          </ol>
        `,
        ctaLabel: 'COMPLETAR MIS DATOS Y ACTIVAR CUENTA',
        ctaUrl: activationUrl,
        footerNote:
          'Este enlace de invitación es personal y de un solo uso. Si vence antes de que completes tu registro, solicita al administrador que lo reenvíe.',
      })

      await sendSmtpEmail(
        correo,
        'González Flórez · Ingeniería Biomédica — Invitación para activar tu cuenta',
        htmlInvite,
      )
      return jsonResponse({ ok: true })
    }

    // 0.1 PREVISUALIZACIÓN DE CORREO DE RESTAURACIÓN DE CONTRASEÑA
    if (action === 'preview-recovery') {
      const correo = String(body.correo ?? SUPERADMIN_EMAIL).trim().toLowerCase()
      const nombre = String(body.nombre_completo ?? correo).trim()
      const recoveryUrl = `${appUrl}/restablecer-contrasena?type=recovery`

      const htmlRecovery = buildCorporateEmailShell({
        appUrl,
        badge: 'SEGURIDAD Y RESTAURACIÓN DE ACCESO',
        title: 'Restablecimiento de Contraseña Institucional',
        greeting: `Hola, ${nombre}:`,
        bodyHtml: `
          <p>Recibimos una solicitud para restablecer la contraseña de tu cuenta en la plataforma de <strong>Ingeniería Biomédica y Metrología</strong> de <strong>González Flórez · Radiología Especializada (Metrum SAS)</strong> (o para desbloquear tu acceso tras 3 intentos fallidos).</p>
          <p>Haz clic en el siguiente botón para definir tu nueva contraseña segura:</p>
        `,
        ctaLabel: 'RESTABLECER CONTRASEÑA Y DESBLOQUEAR ACCESO',
        ctaUrl: recoveryUrl,
        footerNote:
          '<strong>Política de seguridad:</strong> Tu nueva contraseña debe tener mínimo 10 caracteres, incluyendo al menos una letra mayúscula, una minúscula, un número y un símbolo especial. Al guardarla, tu cuenta quedará desbloqueada de inmediato.<br />Si no realizaste esta solicitud, puedes ignorar este mensaje de forma segura.',
      })

      await sendSmtpEmail(
        correo,
        'González Flórez · Ingeniería Biomédica — Restablecer contraseña y desbloquear acceso',
        htmlRecovery,
      )
      return jsonResponse({ ok: true })
    }

    if (action === 'notify-lockout') {
      const correo = String(body.correo ?? '').trim().toLowerCase()
      const nombre = String(body.nombre_completo ?? correo).trim()
      if (!correo) return jsonResponse({ error: 'Correo requerido.' }, 400)

      // Sincronizar bloqueo en Supabase Auth y generar link de recuperación
      const { data: profile } = await adminClient
        .from('perfiles')
        .select('id, nombre_completo, correo, bloqueado, intentos_fallidos')
        .eq('correo', correo)
        .maybeSingle()

      const recoveryUrl = `${appUrl}/recuperar-contrasena?correo=${encodeURIComponent(correo)}`
      const fechaStr = new Date().toLocaleString('es-CO', {
        timeZone: 'America/Bogota',
        dateStyle: 'long',
        timeStyle: 'short',
      })

      const html = buildCorporateEmailShell({
        appUrl,
        badge: 'ALERTA DE SEGURIDAD · ACCESO BLOQUEADO',
        title: 'Cuenta bloqueada por intentos fallidos',
        greeting: `Hola, ${profile?.nombre_completo || nombre}:`,
        bodyHtml: `
          <p>Detectamos <strong>3 intentos fallidos consecutivos</strong> al ingresar la contraseña de tu cuenta (<strong>${escapeHtml(correo)}</strong>) el <strong>${escapeHtml(fechaStr)}</strong>.</p>
          <p>Por protocolo de seguridad de la plataforma de Ingeniería Biomédica de <strong>González Flórez · Radiología Especializada</strong>, el acceso ha sido <strong>bloqueado temporalmente</strong> para proteger tu información y tu firma digital.</p>
          <p>Para desbloquear tu cuenta e ingresar nuevamente, debes restablecer tu contraseña desde el siguiente botón:</p>
        `,
        ctaLabel: 'RESTABLECER CONTRASEÑA Y DESBLOQUEAR CUENTA',
        ctaUrl: recoveryUrl,
        footerNote:
          '<strong>Importante:</strong> Al definir tu nueva contraseña segura (mínimo 10 caracteres, mayúscula, minúscula, número y símbolo), tu cuenta quedará desbloqueada de inmediato.',
      })

      await sendSmtpEmail(
        correo,
        'González Flórez · Ingeniería Biomédica — Alerta de seguridad: Cuenta bloqueada por intentos fallidos',
        html,
      )

      return jsonResponse({ ok: true })
    }

    // ========================================================================
    // ACCIONES AUTENTICADAS (VERIFICACIÓN DE SESIÓN)
    // ========================================================================
    const authHeader = req.headers.get('Authorization') ?? ''
    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
      auth: { persistSession: false, autoRefreshToken: false },
    })
    const { data: userData, error: userErr } = await userClient.auth.getUser()
    if (userErr || !userData?.user) {
      return jsonResponse({ error: 'Sesión no válida o expirada. Inicia sesión nuevamente.' }, 401)
    }

    const callerEmail = (userData.user.email || '').trim().toLowerCase()
    const { data: callerProfile } = await adminClient
      .from('perfiles')
      .select('id, correo, rol, bloqueado')
      .eq('id', userData.user.id)
      .maybeSingle()

    const isAuthorizedUser =
      callerProfile &&
      !callerProfile.bloqueado &&
      (callerProfile.rol === 'ti' || callerProfile.rol === 'operativa')

    if (!isAuthorizedUser) {
      return jsonResponse(
        {
          error: 'Tu cuenta no cuenta con permisos activos para realizar esta acción.',
        },
        403,
      )
    }

    // 0.2 GENERAR GENERALIDADES DEL EQUIPO BIOMÉDICO CON IA (OPENAI gpt-4.1-mini + RESPALDO BIOMÉDICO)
    if (action === 'generate-generalidades') {
      const equipo = String(body.equipo ?? '').trim()
      const marca = String(body.marca ?? '').trim()
      const modelo = String(body.modelo ?? '').trim()
      const serie = String(body.serie ?? '').trim()
      const frecMant = String(body.frecMant ?? '').trim()
      const frecCal = String(body.frecCal ?? '').trim()
      const rutinaProtocolo = String(body.rutinaProtocolo ?? '').trim()

      if (!equipo) {
        return jsonResponse({ error: 'Ingresa al menos el Nombre del Equipo Biomédico para generar las generalidades.' }, 400)
      }

      const prompt = `
Eres un ingeniero biomédico y debes redactar una descripción clara, completa y profesional de un equipo médico para un inventario institucional.

Datos del equipo:
- Nombre del equipo: ${equipo}
- Marca: ${marca || 'No especificada'}
- Modelo: ${modelo || 'No especificado'}
- Número de serie: ${serie || 'No especificado'}
- Frecuencia de mantenimiento preventivo: ${frecMant || 'Según cronograma institucional'}
- Frecuencia de calibración: ${frecCal || 'Según aplique'}
${rutinaProtocolo ? `- Rutina institucional de referencia: ${rutinaProtocolo}` : ''}

Con esta información, escribe un texto estructurado en español con los siguientes apartados en este orden (usa los títulos tal cual):

1. FUNCIÓN DEL EQUIPO
   Explica para qué se utiliza el equipo, el tipo de pacientes y la importancia de este.

2. ACCESORIOS Y COMPONENTES PRINCIPALES
   Enumera los accesorios y componentes típicos que requiere el equipo para funcionar (cables, sensores, sondas, mangueras, módulos, filtros, etc.), adaptado al tipo de equipo.

3. CUIDADOS GENERALES DEL EQUIPO
   Indica recomendaciones para el uso seguro, transporte, conexión eléctrica, ubicación y protección física (evitar golpes, humedad, líquidos, variaciones eléctricas, etc.).

4. RUTINA DE LIMPIEZA Y DESINFECCIÓN
   Describe una rutina básica de limpieza y desinfección de superficies y partes en contacto con el paciente, sin mencionar marcas comerciales de desinfectantes.

5. RUTINA DE MANTENIMIENTO PREVENTIVO
   Resume las actividades generales de mantenimiento preventivo (inspección visual, revisión de cables y conectores, pruebas funcionales, verificación de alarmas y parámetros, calibraciones) e incluye la frecuencia de mantenimiento y calibración indicada en los datos.

6. ADVERTENCIAS Y RECOMENDACIONES
   Indica signos de falla o comportamientos anormales que deben reportarse al área de biomédica y aclara que esta descripción es una guía general que no reemplaza el manual del fabricante ni los protocolos institucionales.

No inventes modelos específicos ni datos numéricos que no aparezcan en la información; puedes usar términos generales cuando falte algún dato. Redacta en un tono formal pero comprensible para personal asistencial y de mantenimiento.
`.trim()

      const openAiKey = Deno.env.get('OPENAI_API_KEY') ?? ''
      const openAiModel = Deno.env.get('OPENAI_MODEL') ?? 'gpt-4.1-mini'

      if (openAiKey) {
        try {
          const aiResp = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${openAiKey}`,
            },
            body: JSON.stringify({
              model: openAiModel,
              messages: [
                {
                  role: 'system',
                  content: 'Eres un ingeniero biomédico experto en equipos médicos y redacción técnica en español.',
                },
                { role: 'user', content: prompt },
              ],
            }),
          })

          const aiJson = await aiResp.json()
          const content = aiJson?.choices?.[0]?.message?.content?.trim()
          if (content) {
            return jsonResponse({ ok: true, generalidades: content, source: 'openai' })
          }
        } catch (_err) {
          // Si OpenAI falla por red o cuota, continuamos con el respaldo biomédico estructurado
        }
      }

      const fallbackText = `1. FUNCIÓN DEL EQUIPO
El equipo ${equipo} (Marca: ${marca || 'Genérica'}, Modelo: ${modelo || 'Estándar'}) es un dispositivo biomédico empleado en la atención clínica para apoyar los procesos de diagnóstico, monitoreo o tratamiento seguro de los pacientes, garantizando precisión operativa y confiabilidad asistencial.

2. ACCESORIOS Y COMPONENTES PRINCIPALES
- Unidad principal del equipo ${equipo}.
- Cable de alimentación de grado hospitalario y/o sistema de baterías internas.
- Sensores, transductores, mangueras, conectores o aplicadores propios del modelo ${modelo || 'del equipo'}.
- Panel de control, indicadores visuales y chasis de protección.

3. CUIDADOS GENERALES DEL EQUIPO
- Conectar únicamente a tomas eléctricas reguladas con polo a tierra verificado.
- Ubicar sobre superficies firmes, niveladas y libres de humedad, calor excesivo o radiación directa.
- Evitar tirones, dobleces bruscos o aplastamiento de cables, mangueras y transductores.
- No colocar recipientes con líquidos sobre el chasis ni obstruir las rejillas de ventilación.

4. RUTINA DE LIMPIEZA Y DESINFECCIÓN
- Apagar y desconectar el equipo de la red eléctrica antes de iniciar la limpieza.
- Limpiar las superficies externas con un paño suave ligeramente humedecido con detergente enzimático neutro o desinfectante hospitalario de nivel intermedio, sin rociar líquidos directamente sobre el equipo.
- Desinfectar los accesorios o partes en contacto con el paciente tras cada atención siguiendo el protocolo institucional de bioseguridad y dejar secar completamente antes de su nuevo uso.

5. RUTINA DE MANTENIMIENTO PREVENTIVO
${rutinaProtocolo ? `Actividades del protocolo preventivo: ${rutinaProtocolo}` : 'Inspección física externa e interna, limpieza integral de componentes electrónicos y mecánicos, verificación de cable de poder, conectores, controles, alarmas e indicadores, ajuste de piezas y pruebas funcionales completas.'}
- Frecuencia de mantenimiento preventivo programada: ${frecMant || 'Según cronograma anual'}.
- Frecuencia de calibración / verificación metrológica: ${frecCal || 'No aplica'}.

6. ADVERTENCIAS Y RECOMENDACIONES
Reportar de inmediato al área de Ingeniería Biomédica cualquier mensaje de error, calentamiento anormal, ruido inusual, daño en cables/conectores o lecturas inconsistentes, absteniéndose de utilizar el equipo en pacientes hasta su revisión técnica. Esta descripción constituye una guía general institucional y no reemplaza el manual de usuario del fabricante.`

      return jsonResponse({ ok: true, generalidades: fallbackText, source: 'fallback' })
    }

    const isSuperAdmin =
      callerEmail === SUPERADMIN_EMAIL &&
      callerProfile &&
      !callerProfile.bloqueado &&
      callerProfile.rol === 'ti'

    if (!isSuperAdmin) {
      return jsonResponse(
        {
          error: `Acceso restringido. Únicamente el administrador principal (${SUPERADMIN_EMAIL}) está autorizado para gestionar usuarios y roles.`,
        },
        403,
      )
    }

    // 1. LISTAR USUARIOS Y ESTADO DE ACTIVACIÓN
    if (action === 'list-users') {
      const { data: profiles, error: profErr } = await adminClient
        .from('perfiles')
        .select('*')
        .order('creado_en', { ascending: false })
      if (profErr) throw profErr

      const authMap = new Map<
        string,
        { invited_at?: string; email_confirmed_at?: string; last_sign_in_at?: string }
      >()
      const { data: authUsers } = await adminClient.auth.admin.listUsers({ page: 1, perPage: 500 })
      if (authUsers?.users) {
        for (const u of authUsers.users) {
          authMap.set(u.id, u)
        }
      }

      const enriched = (profiles ?? []).map(p => {
        const au = authMap.get(p.id)
        const estado = p.bloqueado
          ? p.motivo_bloqueo === 'intentos_fallidos'
            ? 'bloqueado_intentos'
            : 'suspendido'
          : p.perfil_completo
            ? 'activo'
            : 'pendiente'
        return {
          ...p,
          invitado_en: au?.invited_at ?? p.creado_en,
          ultimo_acceso: au?.last_sign_in_at ?? null,
          estado,
        }
      })

      return jsonResponse({ users: enriched })
    }

    // 2. INVITAR NUEVO USUARIO (SOLO CORREO, NOMBRE Y ROL; EL USUARIO COMPLETA SUS DATOS POR CORREO)
    if (action === 'invite-user') {
      const email = String(body.correo ?? body.email ?? '').trim().toLowerCase()
      const nombre = String(body.nombre_completo ?? body.nombre ?? '').trim()
      const rol = body.rol === 'ti' ? 'ti' : 'operativa'
      const rolLabel = rol === 'ti' ? 'TI (Administrador)' : 'Operativa (Ingeniería Biomédica)'

      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return jsonResponse({ error: 'Ingresa un correo electrónico válido.' }, 400)
      }
      if (nombre.length < 3) {
        return jsonResponse({ error: 'Ingresa el nombre completo de la persona a invitar.' }, 400)
      }

      const { data: existing } = await adminClient
        .from('perfiles')
        .select('id, correo')
        .eq('correo', email)
        .maybeSingle()
      if (existing) {
        return jsonResponse(
          {
            error:
              'Ese correo ya se encuentra registrado. Puedes reenviarle la invitación o modificar su rol en la tabla.',
          },
          409,
        )
      }

      const redirectUrl = `${appUrl}/activar-cuenta`

      // Intentar envío por SMTP corporativo personalizado si está configurado; de lo contrario usar Supabase Auth Invite
      const { data: linkData, error: linkErr } = await adminClient.auth.admin.generateLink({
        type: 'invite',
        email,
        options: {
          data: { nombre_completo: nombre, rol },
          redirectTo: redirectUrl,
        },
      })

      let invitedUserId: string | undefined = linkData?.user?.id
      const tokenHash = linkData?.properties?.hashed_token
      const activationUrl = tokenHash
        ? `${appUrl}/activar-cuenta?token_hash=${encodeURIComponent(tokenHash)}&type=invite`
        : linkData?.properties?.action_link || redirectUrl

      const htmlInvite = buildCorporateEmailShell({
        appUrl,
        badge: 'INVITACIÓN OFICIAL · PLATAFORMA BIOMÉDICA',
        title: 'Bienvenido(a) al Sistema de Ingeniería Biomédica',
        greeting: `Hola, ${nombre}:`,
        bodyHtml: `
          <p>El administrador de <strong>González Flórez · Radiología Especializada (Metrum SAS)</strong> ha creado una solicitud de acceso para ti con el rol de:</p>
          <p style="margin:14px 0;"><span style="display:inline-block;padding:6px 14px;border-radius:9999px;background-color:#EBFEFF;border:1px solid #13D3F7;color:#007DFC;font-weight:800;font-size:13px;">Rol asignado: ${escapeHtml(rolLabel)}</span></p>
          <p>Para activar tu cuenta y alimentar tu ficha en el módulo de <strong>Personal y Roles</strong>, haz clic en el botón inferior para:</p>
          <ol style="margin:10px 0 16px;padding-left:20px;">
            <li>Registrar tu <strong>Número de Identificación</strong>, <strong>Teléfono</strong>, <strong>Cargo</strong> y <strong>Registro Sanitario INVIMA (RH)</strong>.</li>
            <li>Registrar tu <strong>Firma Digital</strong> para reportes y certificados.</li>
            <li>Crear tu <strong>Contraseña Personal de Acceso</strong>.</li>
          </ol>
        `,
        ctaLabel: 'COMPLETAR MIS DATOS Y ACTIVAR CUENTA',
        ctaUrl: activationUrl,
        footerNote:
          'Este enlace de invitación es personal y de un solo uso. Si vence antes de que completes tu registro, solicita al administrador que lo reenvíe.',
      })

      const sentBySmtp = await sendSmtpEmail(
        email,
        'González Flórez · Ingeniería Biomédica — Invitación para activar tu cuenta',
        htmlInvite,
      )

      if (!sentBySmtp) {
        if (linkErr && !invitedUserId) {
          const { data: invited, error: inviteErr } = await adminClient.auth.admin.inviteUserByEmail(
            email,
            {
              data: { nombre_completo: nombre, rol },
              redirectTo: redirectUrl,
            },
          )
          if (inviteErr) throw inviteErr
          invitedUserId = invited.user?.id
        } else {
          // Si generateLink ya creó el usuario pero no hay SMTP propio, enviamos el correo nativo de Supabase
          await adminClient.auth.admin.inviteUserByEmail(email, {
            data: { nombre_completo: nombre, rol },
            redirectTo: redirectUrl,
          })
        }
      }

      if (invitedUserId) {
        await adminClient.from('perfiles').upsert({
          id: invitedUserId,
          correo: email,
          nombre_completo: nombre,
          rol,
          cargo: rol === 'ti' ? 'TI' : 'Ingeniería Biomédica',
          registro_invima: 'Pendiente de registro',
          perfil_completo: false,
          bloqueado: false,
          intentos_fallidos: 0,
        })
      }

      return jsonResponse({ ok: true, user_id: invitedUserId, activation_url: activationUrl })
    }

    // 3. REENVIAR INVITACIÓN
    if (action === 'resend-invite') {
      const targetId = String(body.userId ?? '').trim()
      const { data: prof } = await adminClient
        .from('perfiles')
        .select('*')
        .eq('id', targetId)
        .single()
      if (!prof) return jsonResponse({ error: 'Usuario no encontrado.' }, 404)

      const redirectUrl = `${appUrl}/activar-cuenta`
      const { error: invErr } = await adminClient.auth.admin.inviteUserByEmail(prof.correo, {
        data: { nombre_completo: prof.nombre_completo, rol: prof.rol },
        redirectTo: redirectUrl,
      })
      if (invErr) throw invErr

      return jsonResponse({ ok: true })
    }

    // 4. CAMBIAR ROL (TI / OPERATIVA)
    if (action === 'change-role') {
      const targetId = String(body.userId ?? '').trim()
      const newRole = body.rol === 'ti' ? 'ti' : 'operativa'
      const { data: targetProf } = await adminClient
        .from('perfiles')
        .select('correo')
        .eq('id', targetId)
        .single()
      if (targetProf?.correo?.toLowerCase() === SUPERADMIN_EMAIL) {
        return jsonResponse({ error: 'La cuenta del administrador principal está protegida.' }, 400)
      }
      const { error } = await adminClient
        .from('perfiles')
        .update({ rol: newRole, actualizado_en: new Date().toISOString() })
        .eq('id', targetId)
      if (error) throw error
      return jsonResponse({ ok: true })
    }

    // 5. DESBLOQUEAR / SUSPENDER / HABILITAR ACCESO
    if (action === 'set-access') {
      const targetId = String(body.userId ?? '').trim()
      const blocked = Boolean(body.blocked)
      const { data: targetProf } = await adminClient
        .from('perfiles')
        .select('correo')
        .eq('id', targetId)
        .single()
      if (targetProf?.correo?.toLowerCase() === SUPERADMIN_EMAIL) {
        return jsonResponse({ error: 'La cuenta del administrador principal no puede bloquearse.' }, 400)
      }
      const { error } = await adminClient
        .from('perfiles')
        .update({
          bloqueado: blocked,
          motivo_bloqueo: blocked ? 'administrador' : null,
          intentos_fallidos: blocked ? 3 : 0,
          bloqueado_en: blocked ? new Date().toISOString() : null,
          actualizado_en: new Date().toISOString(),
        })
        .eq('id', targetId)
      if (error) throw error
      return jsonResponse({ ok: true })
    }

    // 6. ELIMINAR USUARIO
    if (action === 'delete-user') {
      const targetId = String(body.userId ?? '').trim()
      const { data: targetProf } = await adminClient
        .from('perfiles')
        .select('correo')
        .eq('id', targetId)
        .single()
      if (targetProf?.correo?.toLowerCase() === SUPERADMIN_EMAIL) {
        return jsonResponse({ error: 'No se puede eliminar la cuenta del administrador principal.' }, 400)
      }
      await adminClient.from('perfiles').delete().eq('id', targetId)
      await adminClient.auth.admin.deleteUser(targetId)
      return jsonResponse({ ok: true })
    }

    return jsonResponse({ error: 'Acción no reconocida.' }, 400)
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Error interno del servidor' }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      },
    )
  }
})

