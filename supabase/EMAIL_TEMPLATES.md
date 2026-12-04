# Plantillas de Correo Corporativo · González Flórez Radiología Especializada (Supabase Auth)

En tu nuevo proyecto de **Supabase**, ve a **Authentication → Email Templates** y configura estas plantillas con la imagen corporativa de **González Flórez · Radiología Especializada** (`#1089FE`, `#007DFC`, `#0A2540`, `#13D3F7`, `#EBFEFF`).

> Además, la Edge Function [`supabase/functions/biomedico-portal/index.ts`](./functions/biomedico-portal/index.ts) ya incluye el diseño corporativo para **Invitación de Usuario** y **Alerta de Bloqueo por 3 Intentos Fallidos**.

---

## 1. Plantilla: Invite user (Invitación y Registro de Datos en Personal)

- **Subject (Asunto):**
  `[González Flórez · Biomédica] Invitación para completar tu registro y activar tu cuenta`
- **Body (Source HTML):**

```html
<div style="background-color:#F8F8F8;padding:32px 16px;font-family:'Open Sans',Arial,sans-serif;color:#1C1B1F;">
  <div style="max-width:600px;margin:0 auto;background:#FFFFFF;border-radius:24px;overflow:hidden;border:1px solid #E2E8F0;">
    <div style="padding:22px 32px;border-bottom:1px solid #E2E8F0;">
      <img src="https://app-biomedico-1.vercel.app/gfr-logo-horizontal.png" alt="González Flórez Radiología Especializada" style="height:44px;width:auto;display:block;" />
    </div>
    <div style="padding:30px 32px;background:linear-gradient(95deg,#007DFC 0%,#1089FE 55%,#13D3F7 100%);color:#FFFFFF;">
      <span style="display:inline-block;padding:4px 12px;border-radius:9999px;background:rgba(255,255,255,0.2);font-size:11px;font-weight:800;letter-spacing:0.08em;">
        INVITACIÓN OFICIAL · INGENIERÍA BIOMÉDICA
      </span>
      <h1 style="margin:12px 0 0;font-size:23px;font-weight:800;color:#FFFFFF;">
        Activa tu cuenta y registra tus datos profesionales
      </h1>
    </div>
    <div style="padding:32px;font-size:14px;line-height:1.7;color:#374151;">
      <p style="margin:0 0 14px;font-size:15px;font-weight:700;color:#0A2540;">
        ¡Bienvenido(a) al sistema de Ingeniería Biomédica y Metrología!
      </p>
      <p>
        Se ha generado una solicitud de acceso para tu correo <strong>{{ .Email }}</strong> en la plataforma de <strong>González Flórez · Radiología Especializada (Metrum SAS)</strong>.
      </p>
      <p>
        Al abrir el enlace inferior deberás completar tu información profesional (<strong>Identificación, Teléfono, Cargo, Registro INVIMA y Firma Digital</strong>), la cual alimentará automáticamente el módulo de <strong>Personal</strong>, y definir tu contraseña segura:
      </p>
      <div style="margin:28px 0;text-align:center;">
        <a href="{{ .SiteURL }}/activar-cuenta?token_hash={{ .TokenHash }}&type=invite" style="display:inline-block;padding:14px 30px;border-radius:9999px;background-color:#1089FE;color:#FFFFFF;font-size:13.5px;font-weight:800;text-decoration:none;">
          COMPLETAR MIS DATOS Y ACTIVAR CUENTA
        </a>
      </div>
      <div style="padding:14px 18px;border-radius:14px;background-color:#EBFEFF;border:1px solid #13D3F7;font-size:12.5px;color:#003333;">
        <strong>Seguridad:</strong> Este enlace es personal y de un solo uso.
      </div>
    </div>
    <div style="padding:18px 32px;background-color:#0A2540;color:#E2E8F0;font-size:11.5px;text-align:center;">
      <strong style="color:#13D3F7;">González Flórez · Radiología Especializada</strong> · Ingeniería Biomédica (Metrum SAS)
    </div>
  </div>
</div>
```

---

## 2. Plantilla: Reset Password (Restaurar Contraseña y Desbloqueo de Seguridad)

- **Subject (Asunto):**
  `[González Flórez · Biomédica] Solicitud para restablecer tu contraseña y desbloquear acceso`
- **Body (Source HTML):**

```html
<div style="background-color:#F8F8F8;padding:32px 16px;font-family:'Open Sans',Arial,sans-serif;color:#1C1B1F;">
  <div style="max-width:600px;margin:0 auto;background:#FFFFFF;border-radius:24px;overflow:hidden;border:1px solid #E2E8F0;">
    <div style="padding:22px 32px;border-bottom:1px solid #E2E8F0;">
      <img src="https://app-biomedico-1.vercel.app/gfr-logo-horizontal.png" alt="González Flórez Radiología Especializada" style="height:44px;width:auto;display:block;" />
    </div>
    <div style="padding:30px 32px;background:linear-gradient(95deg,#007DFC 0%,#1089FE 55%,#13D3F7 100%);color:#FFFFFF;">
      <span style="display:inline-block;padding:4px 12px;border-radius:9999px;background:rgba(255,255,255,0.2);font-size:11px;font-weight:800;letter-spacing:0.08em;">
        SEGURIDAD Y RESTAURACIÓN DE ACCESO
      </span>
      <h1 style="margin:12px 0 0;font-size:23px;font-weight:800;color:#FFFFFF;">
        Restablecer tu contraseña
      </h1>
    </div>
    <div style="padding:32px;font-size:14px;line-height:1.7;color:#374151;">
      <p style="margin:0 0 14px;font-size:15px;font-weight:700;color:#0A2540;">
        Hola, {{ .Email }}:
      </p>
      <p>
        Recibimos una solicitud para restablecer la contraseña de tu cuenta en la plataforma de Ingeniería Biomédica de <strong>González Flórez · Radiología Especializada</strong> (o para desbloquear tu cuenta tras 3 intentos fallidos).
      </p>
      <div style="margin:28px 0;text-align:center;">
        <a href="{{ .SiteURL }}/restablecer-contrasena?token_hash={{ .TokenHash }}&type=recovery" style="display:inline-block;padding:14px 30px;border-radius:9999px;background-color:#1089FE;color:#FFFFFF;font-size:13.5px;font-weight:800;text-decoration:none;">
          CREAR NUEVA CONTRASEÑA SEGURA
        </a>
      </div>
      <div style="padding:14px 18px;border-radius:14px;background-color:#EBFEFF;border:1px solid #13D3F7;font-size:12.5px;color:#003333;">
        <strong>Política de seguridad:</strong> Tu nueva contraseña debe tener mínimo 10 caracteres, incluyendo mayúscula, minúscula, número y símbolo especial. Al guardarla, cualquier bloqueo por intentos fallidos se levantará automáticamente.
      </div>
    </div>
    <div style="padding:18px 32px;background-color:#0A2540;color:#E2E8F0;font-size:11.5px;text-align:center;">
      <strong style="color:#13D3F7;">González Flórez · Radiología Especializada</strong> · Ingeniería Biomédica (Metrum SAS)
    </div>
  </div>
</div>
```
