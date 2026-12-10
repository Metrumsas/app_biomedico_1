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

      const { data: profile } = await adminClient
        .from('perfiles')
        .select('id, nombre_completo, correo, bloqueado, intentos_fallidos, perfil_completo')
        .eq('correo', correo)
        .maybeSingle()

      // Generar enlace directo con token_hash para que al hacer clic en el correo de bloqueo
      // el usuario entre directamente al formulario de "Definir nueva contraseña" sin pasos intermedios.
      const isPendingActivation = profile?.perfil_completo === false && correo !== SUPERADMIN_EMAIL
      const targetPath = isPendingActivation ? '/activar-cuenta' : '/restablecer-contrasena'
      const redirectUrl = `${appUrl}${targetPath}`

      const { data: linkData } = await adminClient.auth.admin.generateLink({
        type: 'recovery',
        email: correo,
        options: { redirectTo: redirectUrl },
      })

      const tokenHash = linkData?.properties?.hashed_token
      const recoveryUrl = tokenHash
        ? `${appUrl}${targetPath}?token_hash=${encodeURIComponent(tokenHash)}&type=recovery`
        : linkData?.properties?.action_link || `${appUrl}/recuperar-contrasena?correo=${encodeURIComponent(correo)}`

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
          <p>Haz clic en el siguiente botón para abrir directamente el formulario de restauración de contraseña y desbloquear tu cuenta de inmediato:</p>
        `,
        ctaLabel: 'DEFINIR NUEVA CONTRASEÑA Y DESBLOQUEAR CUENTA',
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

    // 0.1A ENVIAR ENLACE REAL DE RESTABLECIMIENTO DE CONTRASEÑA Y DESBLOQUEO VÍA SMTP CORPORATIVO
    if (action === 'request-password-recovery') {
      const correo = String(body.correo ?? body.email ?? '').trim().toLowerCase()
      if (!correo || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
        return jsonResponse({ error: 'Ingresa un correo electrónico institucional válido.' }, 400)
      }

      const { data: profile } = await adminClient
        .from('perfiles')
        .select('id, nombre_completo, correo, bloqueado, motivo_bloqueo, perfil_completo')
        .eq('correo', correo)
        .maybeSingle()

      if (!profile) {
        return jsonResponse({ error: 'No existe una cuenta registrada con ese correo electrónico.' }, 404)
      }

      if (profile.bloqueado && profile.motivo_bloqueo === 'administrador') {
        return jsonResponse(
          {
            error:
              'Tu cuenta se encuentra suspendida por el administrador del sistema (jonathan@metrumsas.com). Comunícate con la dirección de Ingeniería Biomédica para habilitarla.',
          },
          403,
        )
      }

      // Si el usuario aún no había completado su activación inicial, le generamos enlace de invitación/activación; si ya estaba activo, de recovery
      const isPendingActivation = profile.perfil_completo === false
      const redirectUrl = isPendingActivation ? `${appUrl}/activar-cuenta` : `${appUrl}/restablecer-contrasena`

      const { data: linkData, error: linkErr } = await adminClient.auth.admin.generateLink({
        type: isPendingActivation ? 'invite' : 'recovery',
        email: correo,
        options: { redirectTo: redirectUrl },
      })

      // Si 'invite' falla porque el usuario ya fue creado en Auth, usamos 'recovery' hacia /activar-cuenta o /restablecer-contrasena
      let finalLinkData = linkData
      let linkType: 'invite' | 'recovery' = isPendingActivation ? 'invite' : 'recovery'
      if (linkErr || !finalLinkData?.properties?.hashed_token) {
        const retry = await adminClient.auth.admin.generateLink({
          type: 'recovery',
          email: correo,
          options: { redirectTo: redirectUrl },
        })
        if (retry.error) throw retry.error
        finalLinkData = retry.data
        linkType = 'recovery'
      }

      const tokenHash = finalLinkData?.properties?.hashed_token
      const targetPath = isPendingActivation ? '/activar-cuenta' : '/restablecer-contrasena'
      const actionUrl = tokenHash
        ? `${appUrl}${targetPath}?token_hash=${encodeURIComponent(tokenHash)}&type=${linkType}`
        : finalLinkData?.properties?.action_link || redirectUrl

      const htmlRecovery = buildCorporateEmailShell({
        appUrl,
        badge: isPendingActivation
          ? 'ACTIVACIÓN DE CUENTA · INGENIERÍA BIOMÉDICA'
          : 'SEGURIDAD Y RESTAURACIÓN DE ACCESO',
        title: isPendingActivation
          ? 'Completa tu Registro y Activa tu Cuenta'
          : 'Restablecimiento de Contraseña Institucional',
        greeting: `Hola, ${profile.nombre_completo || correo}:`,
        bodyHtml: isPendingActivation
          ? `
            <p>Has solicitado un nuevo enlace para completar la activación de tu cuenta en la plataforma de <strong>Ingeniería Biomédica y Metrología</strong> de <strong>González Flórez · Radiología Especializada (Metrum SAS)</strong>.</p>
            <p>Haz clic en el siguiente botón para registrar tus datos profesionales, firma digital y definir tu contraseña:</p>
          `
          : `
            <p>Recibimos una solicitud para restablecer la contraseña de tu cuenta en la plataforma de <strong>Ingeniería Biomédica y Metrología</strong> de <strong>González Flórez · Radiología Especializada (Metrum SAS)</strong> (y desbloquear tu acceso en caso de intentos fallidos).</p>
            <p>Haz clic en el siguiente botón para definir tu nueva contraseña segura:</p>
          `,
        ctaLabel: isPendingActivation
          ? 'COMPLETAR MIS DATOS Y ACTIVAR CUENTA'
          : 'RESTABLECER CONTRASEÑA Y DESBLOQUEAR ACCESO',
        ctaUrl: actionUrl,
        footerNote:
          '<strong>Política de seguridad:</strong> Tu contraseña debe tener mínimo 10 caracteres, incluyendo al menos una letra mayúscula, una minúscula, un número y un símbolo especial. Al guardarla, tu cuenta quedará activa y desbloqueada de inmediato.',
      })

      const sent = await sendSmtpEmail(
        correo,
        isPendingActivation
          ? 'González Flórez · Ingeniería Biomédica — Enlace para activar tu cuenta'
          : 'González Flórez · Ingeniería Biomédica — Restablecer contraseña y desbloquear acceso',
        htmlRecovery,
      )

      if (!sent) {
        await adminClient.auth.resetPasswordForEmail(correo, { redirectTo: redirectUrl })
      }

      return jsonResponse({ ok: true, pending_activation: isPendingActivation })
    }

    // 0.1B RADICAR SOLICITUD DE MANTENIMIENTO (PÚBLICA O INTERNA) + NOTIFICACIONES POR CORREO
    if (action === 'submit-maintenance-request') {
      const sede = String(body.sede ?? 'Principal').trim() || 'Principal'
      const servicio = String(body.servicio ?? 'GENERAL').trim().toUpperCase() || 'GENERAL'
      const solicitanteNombre = String(body.solicitante_nombre ?? '').trim()
      const solicitanteCorreo = String(body.solicitante_correo ?? '').trim().toLowerCase()
      const solicitanteTelefono = String(body.solicitante_telefono ?? '').trim()
      const tipoSolicitud = String(body.tipo_solicitud ?? 'Correctivo').trim() || 'Correctivo'
      const prioridad = String(body.prioridad ?? 'Media').trim() || 'Media'
      const codigoInterno = String(body.codigo_interno ?? '').trim()
      const equipoNombre = String(body.equipo_nombre ?? '').trim().toUpperCase()
      const marca = String(body.marca ?? '').trim()
      const modelo = String(body.modelo ?? '').trim()
      const serie = String(body.serie ?? '').trim()
      const descripcionFalla = String(body.descripcion_falla ?? '').trim()

      if (solicitanteNombre.length < 3) {
        return jsonResponse({ error: 'Ingresa el nombre completo del solicitante.' }, 400)
      }
      if (!solicitanteCorreo || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(solicitanteCorreo)) {
        return jsonResponse({ error: 'Ingresa un correo electrónico válido del solicitante.' }, 400)
      }
      if (!equipoNombre) {
        return jsonResponse({ error: 'Ingresa el nombre del equipo biomédico.' }, 400)
      }
      if (descripcionFalla.length < 5) {
        return jsonResponse({ error: 'Describe la falla o requerimiento del equipo.' }, 400)
      }

      const datePart = new Date().toISOString().slice(0, 10).replaceAll('-', '')
      const randPart = crypto.randomUUID().replaceAll('-', '').slice(0, 5).toUpperCase()
      const radicado = `SOL-${datePart}-${randPart}`
      const fechaHoy = new Date().toISOString().slice(0, 10)

      let invId: string | null = null
      let codigoInv = ''
      if (codigoInterno) {
        const { data: eqFound } = await adminClient
          .from('inventario')
          .select('id, codigo_inventario')
          .or(`codigo_interno.ilike.${codigoInterno},codigo_inventario.ilike.${codigoInterno}`)
          .maybeSingle()
        if (eqFound) {
          invId = eqFound.id
          codigoInv = eqFound.codigo_inventario || ''
        }
      }

      const { data: inserted, error: insErr } = await adminClient
        .from('solicitudes')
        .insert({
          radicado,
          fecha: fechaHoy,
          institucion: 'Metrum SAS',
          sede,
          servicio,
          solicitante_nombre: solicitanteNombre,
          solicitante_correo: solicitanteCorreo,
          solicitante_telefono: solicitanteTelefono,
          tipo_solicitud: tipoSolicitud,
          prioridad,
          inventario_id: invId,
          codigo_interno: codigoInterno,
          codigo_inventario: codigoInv,
          equipo_nombre: equipoNombre,
          marca,
          modelo,
          serie,
          descripcion_falla: descripcionFalla,
          estado: 'Pendiente',
        })
        .select('*')
        .single()

      if (insErr) throw insErr

      // 1. Correo de confirmación al usuario solicitante
      const htmlSolicitante = buildCorporateEmailShell({
        appUrl,
        badge: 'CONFIRMACIÓN DE RADICADO · INGENIERÍA BIOMÉDICA',
        title: `Solicitud de Mantenimiento Radicada (${radicado})`,
        greeting: `Hola, ${solicitanteNombre}:`,
        bodyHtml: `
          <p>Hemos recibido y registrado tu solicitud de mantenimiento biomédico en <strong>González Flórez · Radiología Especializada (Metrum SAS)</strong>. Nuestro equipo técnico atenderá el requerimiento según la prioridad clínica reportada.</p>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:14px 0;background-color:#F8FAFC;border:1px solid #CBD5E1;border-radius:10px;padding:12px 16px;font-size:13px;color:#0A2540;">
            <tr><td style="padding:4px 0;"><strong>N.º de Radicado:</strong></td><td style="padding:4px 0;color:#007DFC;font-weight:800;">${escapeHtml(radicado)}</td></tr>
            <tr><td style="padding:4px 0;"><strong>Estado actual:</strong></td><td style="padding:4px 0;"><strong>Pendiente de atención</strong></td></tr>
            <tr><td style="padding:4px 0;"><strong>Equipo Biomédico:</strong></td><td style="padding:4px 0;">${escapeHtml(equipoNombre)} ${codigoInterno ? `(${escapeHtml(codigoInterno)})` : ''}</td></tr>
            <tr><td style="padding:4px 0;"><strong>Marca / Modelo / Serie:</strong></td><td style="padding:4px 0;">${escapeHtml([marca, modelo, serie].filter(Boolean).join(' · ') || 'No especificado')}</td></tr>
            <tr><td style="padding:4px 0;"><strong>Sede y Servicio:</strong></td><td style="padding:4px 0;">${escapeHtml(sede)} · ${escapeHtml(servicio)}</td></tr>
            <tr><td style="padding:4px 0;"><strong>Tipo y Prioridad:</strong></td><td style="padding:4px 0;">${escapeHtml(tipoSolicitud)} · Prioridad <strong>${escapeHtml(prioridad)}</strong></td></tr>
            <tr><td style="padding:4px 0;"><strong>Descripción reportada:</strong></td><td style="padding:4px 0;">${escapeHtml(descripcionFalla)}</td></tr>
          </table>
          <p>Te enviaremos una notificación automática a este mismo correo cuando el estado de tu solicitud cambie a <strong>En proceso</strong> o <strong>Completa</strong>.</p>
        `,
        ctaLabel: 'CONSULTAR PLATAFORMA BIOMÉDICA',
        ctaUrl: appUrl,
        footerNote: `Conserve el número de radicado <strong>${escapeHtml(radicado)}</strong> para cualquier seguimiento con el área de Ingeniería Biomédica.`,
      })

      await sendSmtpEmail(
        solicitanteCorreo,
        `González Flórez · Ingeniería Biomédica — Solicitud radicada ${radicado} (${equipoNombre})`,
        htmlSolicitante,
      )

      // 2. Correo de alerta al equipo de Ingeniería Biomédica y Calidad
      const { data: staffRows } = await adminClient
        .from('perfiles')
        .select('correo, rol, bloqueado')
        .eq('bloqueado', false)

      const internalRecipients = new Set<string>([SUPERADMIN_EMAIL, 'calidad@gonzalezflorez.com'])
      for (const st of staffRows ?? []) {
        const em = String(st.correo || '').trim().toLowerCase()
        if (em && (st.rol === 'ti' || st.rol === 'operativa')) {
          internalRecipients.add(em)
        }
      }

      const htmlInternal = buildCorporateEmailShell({
        appUrl,
        badge: `NUEVO TICKET DE MANTENIMIENTO · PRIORIDAD ${prioridad.toUpperCase()}`,
        title: `Nueva Solicitud ${radicado} · ${equipoNombre}`,
        greeting: 'Equipo de Ingeniería Biomédica y Calidad:',
        bodyHtml: `
          <p>Se ha radicado un nuevo reporte técnico en la bandeja de <strong>Solicitudes de Mantenimiento</strong>:</p>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:14px 0;background-color:#F8FAFC;border:1px solid #CBD5E1;border-radius:10px;padding:12px 16px;font-size:13px;color:#0A2540;">
            <tr><td style="padding:4px 0;"><strong>Radicado:</strong></td><td style="padding:4px 0;color:#007DFC;font-weight:800;">${escapeHtml(radicado)}</td></tr>
            <tr><td style="padding:4px 0;"><strong>Equipo:</strong></td><td style="padding:4px 0;"><strong>${escapeHtml(equipoNombre)}</strong> ${codigoInterno ? `(${escapeHtml(codigoInterno)})` : ''}</td></tr>
            <tr><td style="padding:4px 0;"><strong>Marca / Modelo / Serie:</strong></td><td style="padding:4px 0;">${escapeHtml([marca, modelo, serie].filter(Boolean).join(' · ') || 'No especificado')}</td></tr>
            <tr><td style="padding:4px 0;"><strong>Ubicación:</strong></td><td style="padding:4px 0;">${escapeHtml(sede)} · ${escapeHtml(servicio)}</td></tr>
            <tr><td style="padding:4px 0;"><strong>Tipo / Prioridad:</strong></td><td style="padding:4px 0;">${escapeHtml(tipoSolicitud)} · <strong>${escapeHtml(prioridad)}</strong></td></tr>
            <tr><td style="padding:4px 0;"><strong>Solicitante:</strong></td><td style="padding:4px 0;">${escapeHtml(solicitanteNombre)} (${escapeHtml(solicitanteCorreo)}${solicitanteTelefono ? ` · Tel: ${escapeHtml(solicitanteTelefono)}` : ''})</td></tr>
            <tr><td style="padding:4px 0;"><strong>Descripción de la falla:</strong></td><td style="padding:4px 0;">${escapeHtml(descripcionFalla)}</td></tr>
          </table>
        `,
        ctaLabel: 'ABRIR BANDEJA DE SOLICITUDES',
        ctaUrl: appUrl,
        footerNote: 'Ingresa al módulo de Solicitudes para cambiar el estado a En proceso o generar el Reporte de Servicio.',
      })

      for (const recipient of internalRecipients) {
        if (recipient !== solicitanteCorreo) {
          await sendSmtpEmail(
            recipient,
            `González Flórez · Ingeniería Biomédica — Nuevo ticket ${radicado} [${prioridad}] · ${equipoNombre}`,
            htmlInternal,
          )
        }
      }

      return jsonResponse({
        ok: true,
        id: inserted.id,
        radicado: inserted.radicado,
        fecha: inserted.fecha,
        solicitud: inserted,
      })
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

    // 0.3 NOTIFICAR AL SOLICITANTE CAMBIO DE ESTADO DE SU SOLICITUD (Pendiente -> En proceso / Completa)
    if (action === 'notify-request-status') {
      const solicitudId = String(body.solicitud_id ?? '').trim()
      const nuevoEstado = String(body.nuevo_estado ?? '').trim()
      const respuestaTecnica = String(body.respuesta_tecnica ?? '').trim()
      const atendidoPor = String(body.atendido_por ?? callerProfile?.correo ?? 'Ingeniería Biomédica').trim()

      if (!solicitudId || !nuevoEstado) {
        return jsonResponse({ error: 'Datos de solicitud incompletos.' }, 400)
      }

      const { data: sol, error: solErr } = await adminClient
        .from('solicitudes')
        .select('*')
        .eq('id', solicitudId)
        .maybeSingle()

      if (solErr || !sol) {
        return jsonResponse({ error: 'Solicitud no encontrada.' }, 404)
      }

      const solicitanteCorreo = String(sol.solicitante_correo || '').trim().toLowerCase()
      const solicitanteNombre = String(sol.solicitante_nombre || 'Colaborador(a)').trim()
      const radicado = String(sol.radicado || '')
      const equipoNombre = String(sol.equipo_nombre || 'Equipo Biomédico')
      const sede = String(sol.sede || 'Principal')
      const servicio = String(sol.servicio || 'General')

      if (solicitanteCorreo && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(solicitanteCorreo)) {
        const isCompleta = nuevoEstado === 'Completa'
        const statusColor = isCompleta ? '#15803D' : '#007DFC'
        const statusBg = isCompleta ? '#DCFCE7' : '#EBFEFF'

        const htmlStatus = buildCorporateEmailShell({
          appUrl,
          badge: `ACTUALIZACIÓN DE TICKET · ${radicado}`,
          title: isCompleta
            ? `Solicitud ${radicado} Finalizada / Completa`
            : `Actualización de Solicitud ${radicado}: ${nuevoEstado}`,
          greeting: `Hola, ${solicitanteNombre}:`,
          bodyHtml: `
            <p>Te informamos que el estado de tu solicitud de mantenimiento biomédico en <strong>González Flórez · Radiología Especializada (Metrum SAS)</strong> ha sido actualizado por el área de Ingeniería Biomédica:</p>
            <p style="margin:14px 0;"><span style="display:inline-block;padding:6px 14px;border-radius:9999px;background-color:${statusBg};border:1px solid ${statusColor};color:${statusColor};font-weight:800;font-size:13px;">Nuevo estado: ${escapeHtml(nuevoEstado)}</span></p>
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:14px 0;background-color:#F8FAFC;border:1px solid #CBD5E1;border-radius:10px;padding:12px 16px;font-size:13px;color:#0A2540;">
              <tr><td style="padding:4px 0;"><strong>N.º de Radicado:</strong></td><td style="padding:4px 0;color:#007DFC;font-weight:800;">${escapeHtml(radicado)}</td></tr>
              <tr><td style="padding:4px 0;"><strong>Equipo Biomédico:</strong></td><td style="padding:4px 0;"><strong>${escapeHtml(equipoNombre)}</strong> ${sol.codigo_interno ? `(${escapeHtml(String(sol.codigo_interno))})` : ''}</td></tr>
              <tr><td style="padding:4px 0;"><strong>Sede y Servicio:</strong></td><td style="padding:4px 0;">${escapeHtml(sede)} · ${escapeHtml(servicio)}</td></tr>
              <tr><td style="padding:4px 0;"><strong>Atendido por:</strong></td><td style="padding:4px 0;">${escapeHtml(atendidoPor)}</td></tr>
              ${
                respuestaTecnica
                  ? `<tr><td style="padding:4px 0;"><strong>Observación / Respuesta técnica:</strong></td><td style="padding:4px 0;">${escapeHtml(respuestaTecnica)}</td></tr>`
                  : ''
              }
            </table>
          `,
          ctaLabel: 'IR A LA PLATAFORMA BIOMÉDICA',
          ctaUrl: appUrl,
          footerNote: `Notificación automática generada para el radicado <strong>${escapeHtml(radicado)}</strong>.`,
        })

        await sendSmtpEmail(
          solicitanteCorreo,
          `González Flórez · Ingeniería Biomédica — Estado de solicitud ${radicado}: ${nuevoEstado}`,
          htmlStatus,
        )
      }

      return jsonResponse({ ok: true })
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

    // 3. REENVIAR INVITACIÓN (VÍA SMTP CORPORATIVO CON ENLACE FIRMADO FUNCIONAL)
    if (action === 'resend-invite') {
      const targetId = String(body.userId ?? '').trim()
      const { data: prof } = await adminClient
        .from('perfiles')
        .select('*')
        .eq('id', targetId)
        .single()
      if (!prof) return jsonResponse({ error: 'Usuario no encontrado.' }, 404)

      const email = String(prof.correo).trim().toLowerCase()
      const nombre = String(prof.nombre_completo || email)
      const rol = prof.rol === 'ti' ? 'ti' : 'operativa'
      const rolLabel = rol === 'ti' ? 'TI (Administrador)' : 'Operativa (Ingeniería Biomédica)'
      const redirectUrl = `${appUrl}/activar-cuenta`

      // Intentar generar link de invitación; si el usuario ya existe en Auth, generar link de recovery que lleve a /activar-cuenta
      let linkRes = await adminClient.auth.admin.generateLink({
        type: 'invite',
        email,
        options: {
          data: { nombre_completo: nombre, rol },
          redirectTo: redirectUrl,
        },
      })
      let tokenType: 'invite' | 'recovery' = 'invite'

      if (linkRes.error || !linkRes.data?.properties?.hashed_token) {
        linkRes = await adminClient.auth.admin.generateLink({
          type: 'recovery',
          email,
          options: { redirectTo: redirectUrl },
        })
        tokenType = 'recovery'
      }

      const tokenHash = linkRes.data?.properties?.hashed_token
      const activationUrl = tokenHash
        ? `${appUrl}/activar-cuenta?token_hash=${encodeURIComponent(tokenHash)}&type=${tokenType}`
        : linkRes.data?.properties?.action_link || redirectUrl

      const htmlInvite = buildCorporateEmailShell({
        appUrl,
        badge: 'INVITACIÓN OFICIAL · PLATAFORMA BIOMÉDICA',
        title: 'Activación de Cuenta · Ingeniería Biomédica',
        greeting: `Hola, ${nombre}:`,
        bodyHtml: `
          <p>El administrador de <strong>González Flórez · Radiología Especializada (Metrum SAS)</strong> te ha reenviado tu enlace de acceso con el rol de:</p>
          <p style="margin:14px 0;"><span style="display:inline-block;padding:6px 14px;border-radius:9999px;background-color:#EBFEFF;border:1px solid #13D3F7;color:#007DFC;font-weight:800;font-size:13px;">Rol asignado: ${escapeHtml(rolLabel)}</span></p>
          <p>Haz clic en el botón inferior para completar tus datos profesionales, tu firma digital y definir tu contraseña de acceso:</p>
        `,
        ctaLabel: 'COMPLETAR MIS DATOS Y ACTIVAR CUENTA',
        ctaUrl: activationUrl,
        footerNote:
          'Este enlace es personal y de un solo uso. Al completar el formulario tu cuenta quedará activa de inmediato.',
      })

      await sendSmtpEmail(
        email,
        'González Flórez · Ingeniería Biomédica — Invitación para activar tu cuenta',
        htmlInvite,
      )

      return jsonResponse({ ok: true, activation_url: activationUrl })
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
          intentos_fallidos: 0,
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

