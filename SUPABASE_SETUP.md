# Configuración de Ingeniería Biomédica · Metrum SAS (Supabase + Vercel)

Esta aplicación sigue exactamente la arquitectura de **APPSarlatf** (React 18 + Vite + TypeScript + Tailwind CSS v4 + Supabase + jsPDF + Vercel).

## 1. Configurar la Base de Datos en Supabase

1. Crea un proyecto en [Supabase](https://supabase.com/) (o abre el que vayas a utilizar para Ingeniería Biomédica).
2. Ve a **SQL Editor** → **New query**.
3. Abre el archivo [`supabase/setup_biomedico.sql`](./supabase/setup_biomedico.sql), copia todo su contenido y ejecútalo con **Run**.
   - Esto creará todas las tablas (`perfiles`, `perfiles_anexos`, `sedes`, `variables_metrologicas`, `protocolos_preventivos`, `trazabilidades`, `trazabilidades_certificados`, `inventario`, `inventario_anexos`, `reportes_mantenimiento`, `calibraciones`, `repuestos_cotizar`, `solicitudes`, `plan_actividades`, `documentos_biomedicos`).
   - Creará los RPCs públicos (`consultar_equipo_qr` y `radicar_solicitud_publica`) para que el escaneo de QR y las solicitudes de mantenimiento funcionen sin requerir inicio de sesión.
   - Creará el bucket de Storage `biomedico-archivos`.
   - Cargará automáticamente los **catálogos base limpios**:
     - Las **9 Sedes** (`Principal`, `Sede A`, `Sede B`, `Especialistas`, `Terapias`, `Bucaramanga`, `Mesa Mall`, `Prado`, `Vitro`).
     - Las **27 Variables Metrológicas** con sus rangos de medición, rangos de calibración, error máximo permitido (`MEP`), división de escala y puntos nominales de calibración.
     - Los **149 Protocolos Preventivos** por tipo de equipo biomédico.

## 2. Crear tu usuario Superadministrador Principal (`jonathan@metrumsas.com`)

1. En Supabase, ve a **Authentication** → **Users** → **Add user** → **Create new user**.
2. Ingresa tu correo **`jonathan@metrumsas.com`** y tu contraseña segura, marcando **Auto Confirm User**.
3. En **SQL Editor**, asigna tus datos profesionales ejecutando:

```sql
update public.perfiles
set
  rol = 'ti',
  nombre_completo = 'Jonathan Martinez Bedoya',
  identificacion = '1098724281',
  registro_invima = 'RH-11209-505',
  cargo = 'TI / Dirección Ingeniería Biomédica',
  telefono = '3182353603',
  perfil_completo = true,
  bloqueado = false,
  intentos_fallidos = 0
where lower(correo) = 'jonathan@metrumsas.com';
```

> **Exclusividad de Administración de Usuarios:** Solo la cuenta **`jonathan@metrumsas.com`** puede ver el módulo **Usuarios y roles**, enviar invitaciones por correo y asignar los roles `TI` u `Operativa`. Cuando un usuario invitado abre su correo en `/activar-cuenta`, completa su identificación, teléfono, cargo, registro INVIMA, firma digital y contraseña, alimentando automáticamente el módulo de **Personal**.

### Roles del Sistema

| Rol (`perfiles.rol`) | Nombre visible | Permisos |
| --- | --- | --- |
| `ti` | **TI (Administrador)** | Acceso total a todos los módulos, configuración de catálogos, gestión de personal/usuarios, inventario, mantenimiento, calibración y eliminación de registros. |
| `operativa` | **Operativa (Ingeniería Biomédica)** | Gestión operativa completa de inventario, hojas de vida, ejecución de mantenimientos con firma digital, calibraciones metrológicas punto a punto, trazabilidades, atención de solicitudes, repuestos, cronograma y plan de actividades. |

## 3. Variables de Entorno Locales (`.env.local`)

Crea un archivo `.env.local` en la raíz del proyecto (`C:\App_jota\Biomedico_1\.env.local`) con las credenciales de tu proyecto de Supabase:

```dotenv
VITE_SUPABASE_URL=https://TU_PROYECTO.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=eyJ...o_sb_publishable_...
```

> **Nota:** Si aún no has configurado `.env.local`, la aplicación incluye un **Modo Demostración / Local Persistente (LocalStorage)** con todos los catálogos precargados para que puedas probar de inmediato todos los módulos, crear equipos, generar Hojas de Vida PDF, Reportes de Mantenimiento PDF con firma y Certificados de Calibración con cálculo metrológico punto a punto.

## 4. Despliegue en Vercel

```powershell
npx vercel login
npx vercel link
npx vercel env add VITE_SUPABASE_URL production
npx vercel env add VITE_SUPABASE_PUBLISHABLE_KEY production
npx vercel --prod
```

En Supabase → **Authentication** → **URL Configuration**, configura el dominio de Vercel como `Site URL` y agrega:
- `https://tu-dominio.vercel.app/activar-cuenta`
- `https://tu-dominio.vercel.app/restablecer-contrasena`
