-- ============================================================================
-- INGENIER?A BIOM?DICA ? METRUM SAS
-- Esquema completo de Base de Datos en Supabase (PostgreSQL + RLS + Storage)
-- ============================================================================

begin;

create extension if not exists pgcrypto;

-- 1. Tipos de Roles (TI y Operativa, seg?n estructura validada)
do $$
begin
  if not exists (select 1 from pg_type where typname = 'rol_usuario_biomedico') then
    create type public.rol_usuario_biomedico as enum ('ti', 'operativa');
  end if;
end $$;

-- 2. Tabla de Perfiles (Personal Biomédico y TI)
create table if not exists public.perfiles (
  id uuid primary key references auth.users(id) on delete cascade,
  identificacion text,
  nombre_completo text,
  correo text not null,
  telefono text,
  registro_invima text default 'No aplica',
  cargo text default 'Ingeniería Biomédica',
  rol public.rol_usuario_biomedico,
  foto_url text,
  firma_data_url text,
  bloqueado boolean not null default false,
  motivo_bloqueo text,
  intentos_fallidos integer not null default 0,
  bloqueado_en timestamptz,
  perfil_completo boolean not null default false,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);

alter table public.perfiles add column if not exists motivo_bloqueo text;
alter table public.perfiles add column if not exists intentos_fallidos integer not null default 0;
alter table public.perfiles add column if not exists bloqueado_en timestamptz;
alter table public.perfiles add column if not exists perfil_completo boolean not null default false;

create table if not exists public.perfiles_anexos (
  id uuid primary key default gen_random_uuid(),
  perfil_id uuid references public.perfiles(id) on delete cascade,
  identificacion text,
  nombre_profesional text,
  titulo text not null,
  soporte_url text not null,
  fecha_emision date not null default current_date,
  fecha_vencimiento date,
  creado_en timestamptz not null default now()
);

alter table public.perfiles_anexos add column if not exists fecha_emision date not null default current_date;
alter table public.perfiles_anexos add column if not exists fecha_vencimiento date;

-- 3. Cat?logo de Sedes
create table if not exists public.sedes (
  id uuid primary key default gen_random_uuid(),
  nombre text not null unique,
  ciudad text,
  direccion text,
  activa boolean not null default true,
  creado_en timestamptz not null default now()
);

-- 4. Cat?logo de Variables Metrol?gicas (Rangos, MEP, Divisi?n de escala y Puntos)
create table if not exists public.variables_metrologicas (
  id uuid primary key default gen_random_uuid(),
  variable text not null unique,
  unidad text not null default '',
  rango_medicion text not null,
  rango_calibracion text not null,
  mep numeric(10, 2) not null default 1.00,
  division_escala numeric(10, 4) not null default 0.10,
  puntos_calibracion jsonb not null default '[]'::jsonb,
  creado_en timestamptz not null default now()
);

-- 5. Cat?logo de Protocolos / Rutinas de Mantenimiento Preventivo
create table if not exists public.protocolos_preventivos (
  id uuid primary key default gen_random_uuid(),
  equipo_tipo text not null,
  rutina text not null,
  texto_completo text not null unique,
  creado_en timestamptz not null default now()
);

-- 6. Trazabilidades (Equipos Patr?n e Instrumentos de Medici?n)
create table if not exists public.trazabilidades (
  id uuid primary key default gen_random_uuid(),
  codigo_patron text,
  patron text not null,
  variable text not null,
  marca text,
  modelo text,
  serie text,
  inventario text default 'No registra',
  status text not null default 'Green', -- 'Green' (Vigente) | 'Red' (Vencido)
  fecha_calibracion date,
  proxima_calibracion date,
  numero_certificado text,
  imagen_url text,
  certificado_url text,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);

create table if not exists public.trazabilidades_certificados (
  id uuid primary key default gen_random_uuid(),
  trazabilidad_id uuid references public.trazabilidades(id) on delete cascade,
  patron text not null,
  variable text,
  marca text,
  modelo text,
  serie text,
  fecha_calibracion date,
  proxima_calibracion date,
  numero_certificado text not null,
  certificado_url text,
  creado_en timestamptz not null default now()
);

-- 7. Inventario de Equipos Biom?dicos
create table if not exists public.inventario (
  id uuid primary key default gen_random_uuid(),
  codigo_interno text not null unique,
  nombre text not null,
  marca text not null default 'No registra',
  modelo text not null default 'No registra',
  serie text not null default 'No registra',
  codigo_inventario text not null default 'EB-001',
  nivel_riesgo text not null default 'I', -- I, IIA, IIB, III
  registro_invima text not null default 'No aplica',
  sede text not null default 'Principal',
  servicio text not null default 'CONSULTORIO 1',
  localizacion text default '',
  accesorios text default '',
  generalidades text default '',
  frecuencia_mantenimiento text not null default 'Cuatrimestral',
  meses_mantenimiento text not null default 'Enero, Mayo, Septiembre',
  frecuencia_calibracion text not null default 'No aplica',
  meses_calibracion text not null default 'No aplica',
  parametro_medir text not null default 'No aplica',
  estado text not null default 'Activo', -- 'Activo' | 'Inactivo'
  vida_util integer default 5,
  fecha_instalacion date,
  tipo_adquisicion text not null default 'Compra',
  qr_code text,
  ultimo_mantenimiento date,
  proximo_mantenimiento date,
  status_inventario text not null default 'Green', -- 'Green' | 'Red'
  estado_funcionamiento text not null default 'Normal funcionamiento',
  imagen_url text,
  hoja_vida_pdf_url text,
  creado_por_correo text,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);

create index if not exists idx_inventario_sede on public.inventario(sede);
create index if not exists idx_inventario_estado on public.inventario(estado);
create index if not exists idx_inventario_codigo on public.inventario(codigo_interno);

-- 8. Anexos de Equipos (Manuales, Registro INVIMA, Certificados, Gu?as r?pidas)
create table if not exists public.inventario_anexos (
  id uuid primary key default gen_random_uuid(),
  inventario_id uuid references public.inventario(id) on delete cascade,
  codigo_interno text,
  equipo_nombre text,
  tipo_anexo text not null, -- 'INVIMA', 'MANUAL - FICHA TECNICA', 'Certificado de calibracion', 'Guia rapida', etc.
  soporte_url text not null,
  usuario_correo text,
  creado_en timestamptz not null default now()
);

-- 9. Reportes de Mantenimiento (Preventivo, Correctivo, Instalaci?n, Diagn?stico)
create table if not exists public.reportes_mantenimiento (
  id uuid primary key default gen_random_uuid(),
  numero_reporte text not null unique,
  fecha_ejecucion date not null default current_date,
  tipo_mantenimiento text not null default 'Preventivo',
  inventario_id uuid references public.inventario(id) on delete set null,
  codigo_interno text not null,
  equipo_nombre text not null,
  marca text,
  modelo text,
  serie text,
  codigo_inventario text,
  sede text not null,
  servicio text not null,
  localizacion text,
  diagnostico_fallas text default 'No registra',
  rutina_mantenimiento text not null,
  otras_actividades text default '',
  instalacion_repuestos text default 'No',
  repuestos_suministrados text default '',
  observaciones text default '',
  estado_final_equipo text not null default 'Normal funcionamiento',
  proximo_mantenimiento date,
  frecuencia text default 'Cuatrimestral',
  cronograma_mantenimiento text default '',
  capacitacion_usuario text default 'No',
  recibe_conforme_nombre text,
  recibe_conforme_cargo text,
  firma_recibe_data_url text,
  ejecutado_por_nombre text,
  ejecutado_por_correo text,
  firma_ejecuta_data_url text,
  registro_fotografico_urls jsonb default '[]'::jsonb,
  pdf_url text,
  creado_en timestamptz not null default now()
);

create index if not exists idx_reportes_inventario on public.reportes_mantenimiento(inventario_id);
create index if not exists idx_reportes_fecha on public.reportes_mantenimiento(fecha_ejecucion desc);

-- 10. Certificados de Calibraci?n y Medici?n Metrol?gica Punto a Punto
create table if not exists public.calibraciones (
  id uuid primary key default gen_random_uuid(),
  numero_certificado text not null unique,
  fecha date not null default current_date,
  proxima_calibracion date,
  inventario_id uuid references public.inventario(id) on delete set null,
  codigo_interno text not null,
  equipo_nombre text not null,
  marca text,
  modelo text,
  serie text,
  codigo_inventario text,
  sede text not null,
  servicio text not null,
  lugar_calibracion text not null default 'Instalaciones del cliente',
  temperatura_c numeric(5, 2) default 22.0,
  humedad_relativa numeric(5, 2) default 45.0,
  variable_metrologica text not null,
  rango_medicion text,
  rango_calibracion text,
  mep numeric(10, 2) not null default 1.00,
  division_escala numeric(10, 4) not null default 0.10,
  trazabilidad_id uuid references public.trazabilidades(id) on delete set null,
  patron_nombre text,
  patron_marca text,
  patron_serie text,
  patron_certificado text,
  patron_fecha_calibracion date,
  mediciones jsonb not null default '[]'::jsonb, -- Array de { nominal, toma1, toma2, toma3, suma, promedio, error, desviacion, incertidumbre, mep, aprobado }
  status text not null default 'Aprobado', -- 'Aprobado' | 'Rechazado'
  observaciones text default '',
  ejecutado_por_nombre text,
  ejecutado_por_correo text,
  firma_ejecuta_data_url text,
  pdf_url text,
  creado_en timestamptz not null default now()
);

-- 11. Repuestos Requeridos / Por Cotizar
create table if not exists public.repuestos_cotizar (
  id uuid primary key default gen_random_uuid(),
  fecha_solicitud date not null default current_date,
  inventario_id uuid references public.inventario(id) on delete set null,
  codigo_interno text,
  equipo_nombre text not null,
  marca text,
  modelo text,
  serie text,
  codigo_inventario text,
  sede text not null,
  servicio text not null,
  localizacion text,
  descripcion text not null,
  referencia text not null,
  cantidad integer not null default 1,
  estado text not null default 'Pendiente', -- 'Pendiente' | 'Cotizado' | 'Aprobado' | 'Entregado'
  foto_url text,
  solicitado_por text,
  creado_en timestamptz not null default now()
);

-- 12. Solicitudes / Tickets de Mantenimiento (P?blicos e Internos)
create table if not exists public.solicitudes (
  id uuid primary key default gen_random_uuid(),
  radicado text not null unique,
  fecha date not null default current_date,
  institucion text not null default 'Metrum SAS',
  sede text not null default 'Principal',
  servicio text not null,
  solicitante_nombre text not null,
  solicitante_correo text not null,
  solicitante_telefono text,
  tipo_solicitud text not null default 'Correctivo', -- 'Correctivo' | 'Diagnostico' | 'Preventivo' | 'Instalacion'
  prioridad text not null default 'Media', -- 'Baja' | 'Media' | 'Alta' | 'Cr?tica'
  inventario_id uuid references public.inventario(id) on delete set null,
  codigo_interno text,
  equipo_nombre text not null,
  marca text,
  modelo text,
  serie text,
  codigo_inventario text,
  descripcion_falla text not null,
  foto_url text,
  estado text not null default 'Pendiente', -- 'Pendiente' | 'En proceso' | 'Completa'
  respuesta_tecnica text,
  reporte_asociado_id uuid references public.reportes_mantenimiento(id) on delete set null,
  atendido_por text,
  cerrado_en timestamptz,
  creado_en timestamptz not null default now()
);

-- 13. Plan de Actividades y Seguimiento Biom?dico
create table if not exists public.plan_actividades (
  id uuid primary key default gen_random_uuid(),
  sede text not null default 'Principal',
  vigencia integer not null default extract(year from current_date)::integer,
  programa text not null default 'Tecnovigilancia y Mantenimiento',
  actividad text not null,
  objetivo text,
  responsable text,
  recursos text,
  fecha_programada date not null,
  estado text not null default 'Programada', -- 'Programada' | 'En ejecuci?n' | 'Cumplida' | 'Reprogramada'
  seguimiento_notas text,
  soporte_url text,
  creado_en timestamptz not null default now()
);

-- 14. Información Documentada y Control de Versiones (Políticas, Manuales, Formatos, Guías)
create table if not exists public.documentos_biomedicos (
  id uuid primary key default gen_random_uuid(),
  tipo_documento text not null default 'Manual',
  codigo text not null unique,
  titulo text not null,
  version text not null default '1',
  revision integer not null default 1,
  vigente boolean not null default true,
  fecha_aprobacion date not null default current_date,
  url_recuperacion text not null,
  archivo_nombre text,
  notas_cambio text,
  autor_nombre text,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);

create table if not exists public.documentos_biomedicos_versiones (
  id uuid primary key default gen_random_uuid(),
  documento_id uuid not null references public.documentos_biomedicos(id) on delete cascade,
  revision integer not null,
  numero_version text not null,
  codigo text not null,
  titulo text not null,
  tipo_documento text not null,
  fecha_aprobacion date not null,
  notas_cambio text not null,
  archivo_nombre text,
  url_recuperacion text not null,
  autor_nombre text,
  autor_correo text,
  creado_en timestamptz not null default now()
);

-- ============================================================================
-- FUNCIONES DE AUTORIZACI?N Y TRIGGERS DE PERFILES
-- ============================================================================

create or replace function public.es_usuario_autorizado()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.perfiles
    where id = auth.uid()
      and bloqueado = false
      and rol in ('ti', 'operativa')
  );
$$;

create or replace function public.es_rol_ti()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.perfiles
    where id = auth.uid()
      and bloqueado = false
      and rol = 'ti'
  );
$$;

-- Exclusivo para jonathan@metrumsas.com (Administrador único de Usuarios y Roles)
create or replace function public.es_superadmin_usuarios()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.perfiles
    where id = auth.uid()
      and bloqueado = false
      and rol = 'ti'
      and lower(trim(correo)) = 'jonathan@metrumsas.com'
  );
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text := lower(trim(coalesce(new.email, '')));
begin
  insert into public.perfiles (id, correo, nombre_completo, rol, perfil_completo)
  values (
    new.id,
    v_email,
    coalesce(new.raw_user_meta_data ->> 'nombre_completo', split_part(v_email, '@', 1)),
    case
      when v_email = 'jonathan@metrumsas.com' then 'ti'::public.rol_usuario_biomedico
      when (new.raw_user_meta_data ->> 'rol') in ('ti', 'operativa')
        then (new.raw_user_meta_data ->> 'rol')::public.rol_usuario_biomedico
      else null
    end,
    case when v_email = 'jonathan@metrumsas.com' then true else false end
  )
  on conflict (id) do update
    set correo = excluded.correo,
        actualizado_en = now();
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================================
-- SEGURIDAD DE ACCESO: BLOQUEO POR 3 INTENTOS FALLIDOS Y ACTIVACIÓN DE PERFIL
-- ============================================================================

-- 1. Verifica antes o durante el login si el correo está bloqueado
create or replace function public.verificar_estado_acceso(p_correo text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_perfil record;
begin
  select id, correo, bloqueado, motivo_bloqueo, intentos_fallidos, perfil_completo
    into v_perfil
    from public.perfiles
   where lower(trim(correo)) = lower(trim(coalesce(p_correo, '')))
   limit 1;

  if not found then
    return jsonb_build_object(
      'existe', false,
      'bloqueado', false,
      'motivo_bloqueo', '',
      'intentos_fallidos', 0,
      'perfil_completo', true
    );
  end if;

  return jsonb_build_object(
    'existe', true,
    'bloqueado', coalesce(v_perfil.bloqueado, false),
    'motivo_bloqueo', coalesce(v_perfil.motivo_bloqueo, ''),
    'intentos_fallidos', coalesce(v_perfil.intentos_fallidos, 0),
    'perfil_completo', coalesce(v_perfil.perfil_completo, false)
  );
end;
$$;

grant execute on function public.verificar_estado_acceso(text) to anon, authenticated;

-- 2. Registra un intento fallido de contraseña y bloquea al llegar a 3
create or replace function public.registrar_intento_fallido(p_correo text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_perfil record;
  v_nuevos_intentos integer;
  v_bloqueado boolean;
begin
  select *
    into v_perfil
    from public.perfiles
   where lower(trim(correo)) = lower(trim(coalesce(p_correo, '')))
   for update;

  if not found then
    return jsonb_build_object('bloqueado', false, 'intentos_fallidos', 0, 'restantes', 3);
  end if;

  if v_perfil.bloqueado then
    return jsonb_build_object(
      'bloqueado', true,
      'motivo_bloqueo', coalesce(v_perfil.motivo_bloqueo, 'intentos_fallidos'),
      'intentos_fallidos', v_perfil.intentos_fallidos,
      'restantes', 0
    );
  end if;

  v_nuevos_intentos := coalesce(v_perfil.intentos_fallidos, 0) + 1;
  v_bloqueado := v_nuevos_intentos >= 3;

  update public.perfiles
     set intentos_fallidos = v_nuevos_intentos,
         bloqueado = case when v_bloqueado then true else bloqueado end,
         motivo_bloqueo = case when v_bloqueado then 'intentos_fallidos' else motivo_bloqueo end,
         bloqueado_en = case when v_bloqueado then now() else bloqueado_en end,
         actualizado_en = now()
   where id = v_perfil.id;

  return jsonb_build_object(
    'bloqueado', v_bloqueado,
    'recien_bloqueado', v_bloqueado,
    'nombre_completo', v_perfil.nombre_completo,
    'correo', v_perfil.correo,
    'intentos_fallidos', v_nuevos_intentos,
    'restantes', greatest(0, 3 - v_nuevos_intentos)
  );
end;
$$;

grant execute on function public.registrar_intento_fallido(text) to anon, authenticated;

-- 3. Reinicia el contador de intentos tras login exitoso o restablecimiento de contraseña
create or replace function public.restablecer_acceso_tras_cambio_clave()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Sesión no válida.';
  end if;

  update public.perfiles
     set intentos_fallidos = 0,
         bloqueado = case when coalesce(motivo_bloqueo, 'intentos_fallidos') = 'intentos_fallidos' then false else bloqueado end,
         motivo_bloqueo = case when coalesce(motivo_bloqueo, 'intentos_fallidos') = 'intentos_fallidos' then null else motivo_bloqueo end,
         bloqueado_en = null,
         actualizado_en = now()
   where id = auth.uid();

  return jsonb_build_object('ok', true);
end;
$$;

grant execute on function public.restablecer_acceso_tras_cambio_clave() to authenticated;

-- 4. Completa los datos profesionales y firma del usuario invitado al activar su cuenta
create or replace function public.completar_activacion_perfil(
  p_identificacion text,
  p_nombre_completo text,
  p_telefono text,
  p_cargo text,
  p_registro_invima text,
  p_firma_data_url text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_perfil public.perfiles;
begin
  if auth.uid() is null then
    raise exception 'Debes abrir el enlace de activación enviado a tu correo.';
  end if;

  if length(trim(coalesce(p_identificacion, ''))) < 4 then
    raise exception 'Ingresa tu número de documento de identificación.';
  end if;
  if length(trim(coalesce(p_nombre_completo, ''))) < 3 then
    raise exception 'Ingresa tu nombre completo.';
  end if;

  update public.perfiles
     set identificacion = trim(p_identificacion),
         nombre_completo = trim(p_nombre_completo),
         telefono = trim(coalesce(p_telefono, '')),
         cargo = coalesce(nullif(trim(p_cargo), ''), 'Ingeniería Biomédica'),
         registro_invima = coalesce(nullif(trim(p_registro_invima), ''), 'No aplica'),
         firma_data_url = nullif(trim(coalesce(p_firma_data_url, '')), ''),
         perfil_completo = true,
         intentos_fallidos = 0,
         bloqueado = false,
         motivo_bloqueo = null,
         actualizado_en = now()
   where id = auth.uid()
   returning * into v_perfil;

  return to_jsonb(v_perfil);
end;
$$;

grant execute on function public.completar_activacion_perfil(text, text, text, text, text, text) to authenticated;

-- ============================================================================
-- RPCs P?BLICOS (CONSULTA QR DE EQUIPO Y RADICACI?N DE SOLICITUDES SIN LOGIN)
-- ============================================================================

create or replace function public.consultar_equipo_qr(p_codigo text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_equipo record;
  v_ultimos_reportes jsonb;
  v_ultimas_calibraciones jsonb;
  v_anexos jsonb;
begin
  select *
    into v_equipo
    from public.inventario
   where lower(codigo_interno) = lower(trim(p_codigo))
      or lower(codigo_inventario) = lower(trim(p_codigo))
      or id::text = trim(p_codigo)
   limit 1;

  if not found then
    return null;
  end if;

  select coalesce(jsonb_agg(r), '[]'::jsonb)
    into v_ultimos_reportes
    from (
      select numero_reporte, fecha_ejecucion, tipo_mantenimiento, estado_final_equipo,
             proximo_mantenimiento, rutina_mantenimiento, observaciones, ejecutado_por_nombre
        from public.reportes_mantenimiento
       where inventario_id = v_equipo.id or lower(codigo_interno) = lower(v_equipo.codigo_interno)
       order by fecha_ejecucion desc, creado_en desc
       limit 5
    ) r;

  select coalesce(jsonb_agg(c), '[]'::jsonb)
    into v_ultimas_calibraciones
    from (
      select numero_certificado, fecha, proxima_calibracion, variable_metrologica, status, temperatura_c, humedad_relativa
        from public.calibraciones
       where inventario_id = v_equipo.id or lower(codigo_interno) = lower(v_equipo.codigo_interno)
       order by fecha desc, creado_en desc
       limit 3
    ) c;

  select coalesce(jsonb_agg(a), '[]'::jsonb)
    into v_anexos
    from (
      select tipo_anexo, soporte_url, creado_en
        from public.inventario_anexos
       where inventario_id = v_equipo.id or lower(codigo_interno) = lower(v_equipo.codigo_interno)
       order by creado_en desc
    ) a;

  return jsonb_build_object(
    'equipo', to_jsonb(v_equipo),
    'reportes', v_ultimos_reportes,
    'calibraciones', v_ultimas_calibraciones,
    'anexos', v_anexos
  );
end;
$$;

grant execute on function public.consultar_equipo_qr(text) to anon, authenticated;

create or replace function public.radicar_solicitud_publica(
  p_sede text,
  p_servicio text,
  p_solicitante_nombre text,
  p_solicitante_correo text,
  p_solicitante_telefono text,
  p_tipo_solicitud text,
  p_prioridad text,
  p_codigo_interno text,
  p_equipo_nombre text,
  p_marca text,
  p_modelo text,
  p_serie text,
  p_descripcion_falla text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_radicado text;
  v_inv_id uuid;
  v_id uuid;
begin
  if length(trim(coalesce(p_solicitante_nombre, ''))) < 3 then
    raise exception 'Ingresa el nombre completo del solicitante.';
  end if;
  if length(trim(coalesce(p_descripcion_falla, ''))) < 5 then
    raise exception 'Describe la falla o requerimiento del equipo.';
  end if;

  v_radicado := 'SOL-' || to_char(now(), 'YYYYMMDD') || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 5));

  if trim(coalesce(p_codigo_interno, '')) <> '' then
    select id into v_inv_id
      from public.inventario
     where lower(codigo_interno) = lower(trim(p_codigo_interno))
        or lower(codigo_inventario) = lower(trim(p_codigo_interno))
     limit 1;
  end if;

  insert into public.solicitudes (
    radicado, fecha, institucion, sede, servicio,
    solicitante_nombre, solicitante_correo, solicitante_telefono,
    tipo_solicitud, prioridad, inventario_id, codigo_interno,
    equipo_nombre, marca, modelo, serie, descripcion_falla, estado
  ) values (
    v_radicado, current_date, 'Metrum SAS', coalesce(nullif(trim(p_sede), ''), 'Principal'),
    coalesce(nullif(trim(p_servicio), ''), 'General'),
    trim(p_solicitante_nombre), trim(p_solicitante_correo), trim(coalesce(p_solicitante_telefono, '')),
    coalesce(nullif(trim(p_tipo_solicitud), ''), 'Correctivo'),
    coalesce(nullif(trim(p_prioridad), ''), 'Media'),
    v_inv_id, trim(coalesce(p_codigo_interno, '')),
    trim(p_equipo_nombre), trim(coalesce(p_marca, '')), trim(coalesce(p_modelo, '')),
    trim(coalesce(p_serie, '')), trim(p_descripcion_falla), 'Pendiente'
  ) returning id into v_id;

  return jsonb_build_object(
    'id', v_id,
    'radicado', v_radicado,
    'fecha', current_date
  );
end;
$$;

grant execute on function public.radicar_solicitud_publica(text, text, text, text, text, text, text, text, text, text, text, text, text) to anon, authenticated;

-- ============================================================================
-- POL?TICAS DE SEGURIDAD (ROW LEVEL SECURITY)
-- ============================================================================

alter table public.perfiles enable row level security;
alter table public.perfiles_anexos enable row level security;
alter table public.sedes enable row level security;
alter table public.variables_metrologicas enable row level security;
alter table public.protocolos_preventivos enable row level security;
alter table public.trazabilidades enable row level security;
alter table public.trazabilidades_certificados enable row level security;
alter table public.inventario enable row level security;
alter table public.inventario_anexos enable row level security;
alter table public.reportes_mantenimiento enable row level security;
alter table public.calibraciones enable row level security;
alter table public.repuestos_cotizar enable row level security;
alter table public.solicitudes enable row level security;
alter table public.plan_actividades enable row level security;
alter table public.documentos_biomedicos enable row level security;

-- Lectura de sedes p?blica para el formulario de solicitudes
drop policy if exists sedes_select_public on public.sedes;
create policy sedes_select_public on public.sedes for select to anon, authenticated using (true);

drop policy if exists sedes_write_auth on public.sedes;
create policy sedes_write_auth on public.sedes for all to authenticated using (public.es_usuario_autorizado()) with check (public.es_usuario_autorizado());

-- Perfiles (Solo el usuario sobre sus propios datos básicos o el superadministrador jonathan@metrumsas.com)
drop policy if exists perfiles_select_auth on public.perfiles;
create policy perfiles_select_auth on public.perfiles for select to authenticated using (id = auth.uid() or public.es_usuario_autorizado());

drop policy if exists perfiles_update_self_or_ti on public.perfiles;
create policy perfiles_update_self_or_ti on public.perfiles for update to authenticated
  using (id = auth.uid() or public.es_superadmin_usuarios())
  with check (id = auth.uid() or public.es_superadmin_usuarios());

drop policy if exists perfiles_insert_ti on public.perfiles;
create policy perfiles_insert_ti on public.perfiles for insert to authenticated
  with check (id = auth.uid() or public.es_superadmin_usuarios());

drop policy if exists perfiles_delete_superadmin on public.perfiles;
create policy perfiles_delete_superadmin on public.perfiles for delete to authenticated
  using (public.es_superadmin_usuarios() and lower(trim(correo)) <> 'jonathan@metrumsas.com');

-- Tablas operativas: acceso completo para usuarios autenticados con rol TI u Operativa
do $$
declare
  t text;
begin
  foreach t in array array[
    'perfiles_anexos',
    'variables_metrologicas',
    'protocolos_preventivos',
    'trazabilidades',
    'trazabilidades_certificados',
    'inventario',
    'inventario_anexos',
    'reportes_mantenimiento',
    'calibraciones',
    'repuestos_cotizar',
    'solicitudes',
    'plan_actividades',
    'documentos_biomedicos'
  ] loop
    execute format('drop policy if exists %I_all_auth on public.%I', t, t);
    execute format(
      'create policy %I_all_auth on public.%I for all to authenticated using (public.es_usuario_autorizado()) with check (public.es_usuario_autorizado())',
      t, t
    );
  end loop;
end $$;

-- ============================================================================
-- STORAGE BUCKET PARA ANEXOS, HOJAS DE VIDA, FIRMAS Y CERTIFICADOS
-- ============================================================================

insert into storage.buckets (id, name, public, file_size_limit)
values ('biomedico-archivos', 'biomedico-archivos', true, 20971520)
on conflict (id) do nothing;

drop policy if exists biomedico_storage_select on storage.objects;
create policy biomedico_storage_select on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'biomedico-archivos');

drop policy if exists biomedico_storage_write on storage.objects;
create policy biomedico_storage_write on storage.objects
  for all to authenticated
  using (bucket_id = 'biomedico-archivos' and public.es_usuario_autorizado())
  with check (bucket_id = 'biomedico-archivos' and public.es_usuario_autorizado());

-- ============================================================================
-- SEMILLA DE CATÁLOGOS BASE (VARIABLES METROLÓGICAS Y PROTOCOLOS)
-- ============================================================================

insert into public.variables_metrologicas (variable, unidad, rango_medicion, rango_calibracion, mep, division_escala, puntos_calibracion)
values
  ('Balanza pediatrica', 'Kg', '0 a 20', '5 a 20', 0.5, 0.01, '[5, 10, 15]'::jsonb),
  ('Bascula digital Kg', 'Kg', '0 a 180', '20 a 150', 2.0, 0.1, '[60, 100, 150]'::jsonb),
  ('Bascula Kg', 'Kg', '0 a 180', '20 a 150', 2.0, 0.5, '[60, 100, 150]'::jsonb),
  ('Bascula mecanica', 'Kg', '0 a 160', '0 a 160', 2.0, 1.0, '[60, 100, 160]'::jsonb),
  ('Bombas de infusion ml', 'ml', '0.1 a 9999', '500 a 2000', 5.0, 0.1, '[500, 1000, 2000]'::jsonb),
  ('Bombas de infusion ml/h', 'ml/h', '0.10 a 1200', '100 a 1000', 5.0, 0.1, '[100, 500, 900]'::jsonb),
  ('Bombas de nutricion ml', 'ml', '1 a 3000', '100 a 900', 5.0, 1.0, '[100, 500, 900]'::jsonb),
  ('Bombas de nutricion ml/h', 'ml/h', '10 a 400', '100 a 400', 5.0, 1.0, '[100, 200, 400]'::jsonb),
  ('Doppler bpm', 'BPM', '50 a 240', '60 a 200', 2.0, 1.0, '[60, 140, 200]'::jsonb),
  ('Electrocardiografo BPM', 'BPM', '10 a 180', '60 a 180', 3.0, 1.0, '[60, 120, 180]'::jsonb),
  ('Monitor signos vitales BPM', 'BPM', '30 a 240', '55 a 180', 3.0, 1.0, '[55, 130, 180]'::jsonb),
  ('Monitor signos vitales mmHg', 'mmHg', '0 a 260', '120 a 200', 5.0, 1.0, '[120, 160, 200]'::jsonb),
  ('Monitor signos vitales NIBP', 'mmHg', '20 a 180', '60 a 100', 5.0, 1.0, '[60, 80, 100]'::jsonb),
  ('Monitor signos vitales SPO2: %', '%', '50 a 99', '85 a 98', 3.0, 1.0, '[85, 90, 98]'::jsonb),
  ('Oximetro BPM', 'BPM', '30 a 240', '55 a 180', 3.0, 1.0, '[55, 130, 180]'::jsonb),
  ('Oximetro SPO2', '%', '70 a 99', '85 a 98', 3.0, 1.0, '[85, 90, 98]'::jsonb),
  ('Tensiometro mmHg', 'mmHg', '0 a 300', '100 a 300', 3.0, 2.0, '[100, 200, 300]'::jsonb),
  ('Tensiometros digitales mmHg DIA', 'mmHg', '0 a 260', '60 a 100', 5.0, 1.0, '[60, 80, 100]'::jsonb),
  ('Tensiometros digitales mmHg SYS', 'mmHg', '0 a 260', '120 a 200', 5.0, 1.0, '[120, 160, 200]'::jsonb),
  ('Termohigrometro % hr', '% HR', '10 a 99', '40 a 60', 1.0, 1.0, '[40, 50, 60]'::jsonb),
  ('Termohigrometro ?C', '?C', '-50 a 70', '5 a 25', 1.0, 0.1, '[5, 15, 25]'::jsonb),
  ('Termometro ?C', '?C', '-10 a 50', '5 a 25', 1.0, 0.1, '[5, 15, 25]'::jsonb),
  ('Ventilador mecanico cmH2O (Bajo)', 'cmH2O', '0 a 30', '5 a 15', 2.0, 1.0, '[5, 10, 15]'::jsonb),
  ('Ventilador mecanico cmH2O (Alto)', 'cmH2O', '50 a 60', '15 a 30', 2.0, 1.0, '[15, 20, 30]'::jsonb),
  ('Ventilador mecanico I:E', 'I:E', '1:99 a 3:1', '1:1 a 1:2', 1.0, 0.1, '[1.1, 1.2]'::jsonb),
  ('Ventilador mecanico mL', 'mL', '50 a 2200', '400 a 600', 30.0, 1.0, '[400, 500, 600]'::jsonb),
  ('Ventilador mecanico RPM', 'RPM', '1 a 99', '10 a 20', 3.0, 1.0, '[10, 15, 20]'::jsonb)
on conflict (variable) do update set
  unidad = excluded.unidad,
  rango_medicion = excluded.rango_medicion,
  rango_calibracion = excluded.rango_calibracion,
  mep = excluded.mep,
  division_escala = excluded.division_escala,
  puntos_calibracion = excluded.puntos_calibracion;

insert into public.protocolos_preventivos (equipo_tipo, rutina, texto_completo)
values
  ('GENERAL', 'Prueba de funcionamiento, limpieza integral, revision de accesorios, ajuste de componentes.', 'GENERAL: Prueba de funcionamiento, limpieza integral, revision de accesorios, ajuste de componentes.'),
  ('EQUIPO EN GARANTIA', 'Equipo se encuentra garantia de proveedor, se realiza verificacion funcionamiento general.', 'EQUIPO EN GARANTIA: Equipo se encuentra garantia de proveedor, se realiza verificacion funcionamiento general.'),
  ('VISITA FALLIDA', 'Visita fallida', 'VISITA FALLIDA: Visita fallida'),
  ('AGITADOR DE MAZZINI', 'Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de tarjetas, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Revisión de Switches, Revisión y ajuste  de tornillos, Revisión estado de Motor, Verificación de RPMS, Revisión de correas o poleas, Inspección de engranajes, Lubricación partes móviles, Verificación de chasis, Lubricación y limpieza partes mecánicas.', 'AGITADOR DE MAZZINI: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de tarjetas, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Revisión de Switches, Revisión y ajuste  de tornillos, Revisión estado de Motor, Verificación de RPMS, Revisión de correas o poleas, Inspección de engranajes, Lubricación partes móviles, Verificación de chasis, Lubricación y limpieza partes mecánicas.'),
  ('AMALGAMADOR', 'Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revision de accesorios, Prueba de funcionamiento general, Verificacion de bases, Inspeccion de Display, Revision de panel de control, Verificacion de cable poder, Revision de conector, Revision de Switches, Revision y ajuste de tornillos, Revision estado de Motor.', 'AMALGAMADOR: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revision de accesorios, Prueba de funcionamiento general, Verificacion de bases, Inspeccion de Display, Revision de panel de control, Verificacion de cable poder, Revision de conector, Revision de Switches, Revision y ajuste de tornillos, Revision estado de Motor.'),
  ('ASPIRADOR', 'Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revision de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Revision de conector, Revision de Switches, Verificacion de presiones, Revision de conectores y acoples, Verificacion de manometros, Revision de filtros, Revision de estado de mangueras, Revision estado de Motor, Lubricacion partes moviles, Verificacion de rodamientos.', 'ASPIRADOR: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revision de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Revision de conector, Revision de Switches, Verificacion de presiones, Revision de conectores y acoples, Verificacion de manometros, Revision de filtros, Revision de estado de mangueras, Revision estado de Motor, Lubricacion partes moviles, Verificacion de rodamientos.'),
  ('ASPIRADOR PORTATIL', 'Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de cable poder, Revisión de Switches, Verificación de presiones, Verificación de manómetros, Revisión de filtros, Revisión de estado de mangueras, Limpieza de compresor.', 'ASPIRADOR PORTATIL: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de cable poder, Revisión de Switches, Verificación de presiones, Verificación de manómetros, Revisión de filtros, Revisión de estado de mangueras, Limpieza de compresor.'),
  ('AUDIÓMETRO', 'Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de Display, Revisión de panel de control, Verificación de cable poder, Revisión de Switches, Verificación de diadema aérea y osea, Inspección de conexiones con la cabina; Verificación de intensidades en DB.', 'AUDIÓMETRO: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de Display, Revisión de panel de control, Verificación de cable poder, Revisión de Switches, Verificación de diadema aérea y osea, Inspección de conexiones con la cabina; Verificación de intensidades en DB.'),
  ('AUTOCLAVE', 'Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Prueba de funcionamiento general, Inspeccion de componentes, Inspeccion de Display, Revision de panel de control, Verificacion de cable poder, Revision de Switches, Se realiza lavado de tuberoa interna, limpieza de recamara y limpieza de calderin.', 'AUTOCLAVE: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Prueba de funcionamiento general, Inspeccion de componentes, Inspeccion de Display, Revision de panel de control, Verificacion de cable poder, Revision de Switches, Se realiza lavado de tuberoa interna, limpieza de recamara y limpieza de calderin.'),
  ('BALANZA DIGITAL PEDICATRICA', 'Prueba funcionamiento inicial, Limpieza integral externa, Prueba de funcionamiento general, Verificacion de bases, Inspeccion de tarjetas, Inspeccion de Display, Revision de panel de control, Verificacion de bateria, Revision de Switches, Verificacion y ajustes de soportes.', 'BALANZA DIGITAL PEDICATRICA: Prueba funcionamiento inicial, Limpieza integral externa, Prueba de funcionamiento general, Verificacion de bases, Inspeccion de tarjetas, Inspeccion de Display, Revision de panel de control, Verificacion de bateria, Revision de Switches, Verificacion y ajustes de soportes.'),
  ('BALANZA MECANICA PEDIATRICA', 'Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revision de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Revision y ajuste  de tornillos, Lubricacion partes moviles, Verificacion de resortes, Verificacion y ajustes de soportes, Verificacion de chasis, Lubricacion y limpieza partes mecanicas.', 'BALANZA MECANICA PEDIATRICA: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revision de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Revision y ajuste  de tornillos, Lubricacion partes moviles, Verificacion de resortes, Verificacion y ajustes de soportes, Verificacion de chasis, Lubricacion y limpieza partes mecanicas.'),
  ('BALANZA PESAJE DE RESIDUOS', 'Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Verificación de resortes.', 'BALANZA PESAJE DE RESIDUOS: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Verificación de resortes.'),
  ('BAÑO SEROLOGICO', 'Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de tarjetas, Inspección de Display, Revisión de panel de control, Verificación de resistencia, Revisión y ajuste de tornillos.', 'BAÑO SEROLOGICO: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de tarjetas, Inspección de Display, Revisión de panel de control, Verificación de resistencia, Revisión y ajuste de tornillos.'),
  ('BARRAS PARALELAS', 'Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación y ajustes de soportes, Lubricación y limpieza partes mecánicas.', 'BARRAS PARALELAS: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación y ajustes de soportes, Lubricación y limpieza partes mecánicas.'),
  ('BASCULA DIGITAL', 'Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revision de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificacion de bases de caucho, Revision y ajuste  de tornillos.', 'BASCULA DIGITAL: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revision de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificacion de bases de caucho, Revision y ajuste  de tornillos.'),
  ('BASCULA MECANICA', 'Prueba funcionamiento inicial, Limpieza integral externa, Ajuste de componentes generales, Prueba de funcionamiento general, Inspeccion de componentes.', 'BASCULA MECANICA: Prueba funcionamiento inicial, Limpieza integral externa, Ajuste de componentes generales, Prueba de funcionamiento general, Inspeccion de componentes.'),
  ('BASCULA CON IMPEDANCIOMETRO', 'Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de tarjetas, Inspección de Display, Revisión de panel de control, Verificación  de batería, Verificación y ajustes de soportes.', 'BASCULA CON IMPEDANCIOMETRO: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de tarjetas, Inspección de Display, Revisión de panel de control, Verificación  de batería, Verificación y ajustes de soportes.'),
  ('BASCULA CON TALLIMETRO', 'Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Revisión y ajuste de tornillos, Lubricación partes móviles, Verificación de resortes.', 'BASCULA CON TALLIMETRO: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Revisión y ajuste de tornillos, Lubricación partes móviles, Verificación de resortes.'),
  ('BICICLETA ESTÁTICA', 'Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Revisión y ajuste  de tornillos, Revisión de correas o poleas, Lubricación partes móviles, Verificación de rodamientos.', 'BICICLETA ESTÁTICA: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Revisión y ajuste  de tornillos, Revisión de correas o poleas, Lubricación partes móviles, Verificación de rodamientos.'),
  ('BIOMETRO', 'Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de tarjetas, Inspección de Display, Revisión de panel de control, Verificación de cable poder, Verificación y ajustes de soportes, Verificación de chasis, Verificación y limpieza de impresora, limpieza y verificación de sonda y de footswitch, verificación de touch, calibración de touch.', 'BIOMETRO: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de tarjetas, Inspección de Display, Revisión de panel de control, Verificación de cable poder, Verificación y ajustes de soportes, Verificación de chasis, Verificación y limpieza de impresora, limpieza y verificación de sonda y de footswitch, verificación de touch, calibración de touch.'),
  ('BIPESTADOR', 'Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Revisión y ajuste de tornillos, Lubricación partes móviles, Verificación y ajustes de soportes, Verificación de chasis.', 'BIPESTADOR: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Revisión y ajuste de tornillos, Lubricación partes móviles, Verificación y ajustes de soportes, Verificación de chasis.'),
  ('BOMBA DE INFUSION', 'Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revision de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspeccion de componentes, Inspeccion de tarjetas, Inspeccion de Display, Revision de panel de control, Verificacion de bateria, Verificacion de cable poder, Revision de conector, Revision de estado de mangueras.', 'BOMBA DE INFUSION: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revision de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspeccion de componentes, Inspeccion de tarjetas, Inspeccion de Display, Revision de panel de control, Verificacion de bateria, Verificacion de cable poder, Revision de conector, Revision de estado de mangueras.'),
  ('BOMBA DE NUTRICION', 'Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de tarjetas, Inspección de Display, Revisión de panel de control, Verificación de batería, Verificación de cable poder, Revisión de conector, Revisión de estado de mangueras.', 'BOMBA DE NUTRICION: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de tarjetas, Inspección de Display, Revisión de panel de control, Verificación de batería, Verificación de cable poder, Revisión de conector, Revisión de estado de mangueras.'),
  ('CABINA DE AUDIOMETRIA', 'Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Verificación y ajustes de soportes, Verificación de chasis.', 'CABINA DE AUDIOMETRIA: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Verificación y ajustes de soportes, Verificación de chasis.'),
  ('CABINA DE BIOSEGURIDAD', 'Prueba funcionamiento inicial, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Revisión de filtros, Revisión y ajuste de tornillos, Verificación y ajustes de soportes, Verificación de chasis, Limpieza y verificación de filtros.', 'CABINA DE BIOSEGURIDAD: Prueba funcionamiento inicial, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Revisión de filtros, Revisión y ajuste de tornillos, Verificación y ajustes de soportes, Verificación de chasis, Limpieza y verificación de filtros.'),
  ('CABINA DE FLUJO LAMINAR', 'Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Revisión de Switches, Revisión de Fusibles, Verificación de lámpara, Verificación de bombillos, Verificación de presiones, Revisión de conectores y acoples, Verificación de manómetros, Revisión de filtros, Revisión de estado de mangueras, Revisión y ajuste  de tornillos, Revisión estado de Motor, Revisión de correas o poleas, Lubricación partes móviles, Verificación y ajustes de soportes, Verificación de chasis, Limpieza y verificación de filtros.', 'CABINA DE FLUJO LAMINAR: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Revisión de Switches, Revisión de Fusibles, Verificación de lámpara, Verificación de bombillos, Verificación de presiones, Revisión de conectores y acoples, Verificación de manómetros, Revisión de filtros, Revisión de estado de mangueras, Revisión y ajuste  de tornillos, Revisión estado de Motor, Revisión de correas o poleas, Lubricación partes móviles, Verificación y ajustes de soportes, Verificación de chasis, Limpieza y verificación de filtros.'),
  ('CAMA ELECTRICA', 'Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revision de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificacion de cable poder, Lubricacion partes moviles, Verificacion de rodamientos.', 'CAMA ELECTRICA: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revision de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificacion de cable poder, Lubricacion partes moviles, Verificacion de rodamientos.'),
  ('CAMA HOSPITALARIA', 'Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Revisión y ajuste  de tornillos, Inspección de engranajes, Lubricación partes móviles, Verificación de rodamientos, Verificación de resortes, Verificación y ajustes de soportes.', 'CAMA HOSPITALARIA: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Revisión y ajuste  de tornillos, Inspección de engranajes, Lubricación partes móviles, Verificación de rodamientos, Verificación de resortes, Verificación y ajustes de soportes.'),
  ('CAMILLA', 'Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Verificación y ajustes de soportes.', 'CAMILLA: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Verificación y ajustes de soportes.'),
  ('CAMILLA DE TRANSPORTE', 'Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Prueba de funcionamiento general, Revisión y ajuste de tornillos, Lubricación partes móviles, Verificación de rodamientos, Verificación de chasis, Lubricación y limpieza partes mecánicas.', 'CAMILLA DE TRANSPORTE: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Prueba de funcionamiento general, Revisión y ajuste de tornillos, Lubricación partes móviles, Verificación de rodamientos, Verificación de chasis, Lubricación y limpieza partes mecánicas.'),
  ('CAMINADORA', 'Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de Display, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Revisión de Switches, Lubricación partes móviles, Revisión y ajuste  de tornillos, Lubricación partes móviles, Verificación y ajustes de soportes, Verificación de chasis.', 'CAMINADORA: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de Display, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Revisión de Switches, Lubricación partes móviles, Revisión y ajuste  de tornillos, Lubricación partes móviles, Verificación y ajustes de soportes, Verificación de chasis.'),
  ('CAVITRON', 'Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Prueba de funcionamiento general, Verificación de mangos, Inspección de tarjetas, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Revisión de Switches, Inspección de válvulas, Revisión de conectores y acoples, Verificación de presiones, Inspección de válvulas.', 'CAVITRON: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Prueba de funcionamiento general, Verificación de mangos, Inspección de tarjetas, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Revisión de Switches, Inspección de válvulas, Revisión de conectores y acoples, Verificación de presiones, Inspección de válvulas.'),
  ('CENTRIFUGA', 'Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Verificación  de bases de caucho, Inspección de componentes, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Revisión de Switches, Verificación escobillas, Revisión y ajuste  de tornillos, Revisión estado de Motor, Verificación de RPMS, Verificación y ajustes de soportes.', 'CENTRIFUGA: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Verificación  de bases de caucho, Inspección de componentes, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Revisión de Switches, Verificación escobillas, Revisión y ajuste  de tornillos, Revisión estado de Motor, Verificación de RPMS, Verificación y ajustes de soportes.'),
  ('COLPOSCOPIO', 'Prueba funcionamiento inicial, Revisión de accesorios, Prueba de funcionamiento general, Inspección de componentes, Verificación de cable poder, Verificación de lámpara, Revisión y ajuste de tornillos, Verificación de rodamientos.', 'COLPOSCOPIO: Prueba funcionamiento inicial, Revisión de accesorios, Prueba de funcionamiento general, Inspección de componentes, Verificación de cable poder, Verificación de lámpara, Revisión y ajuste de tornillos, Verificación de rodamientos.'),
  ('COMPRESOR', 'Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de bases de caucho, Inspección de componentes, Verificación de cable poder, Revisión de conector, Revisión de Switches, Verificación de manómetros, Revisión de filtros, Revisión de estado de mangueras, Limpieza de compresor.', 'COMPRESOR: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de bases de caucho, Inspección de componentes, Verificación de cable poder, Revisión de conector, Revisión de Switches, Verificación de manómetros, Revisión de filtros, Revisión de estado de mangueras, Limpieza de compresor.'),
  ('COMPRESOR ODONTOLOGICO', 'Prueba funcionamiento inicial, Revision de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificacion de bases de caucho, Inspeccion de componentes, Verificacion de cable poder, Revision de Switches, Verificacion de presiones, Revision de conectores y acoples, Verificacion de manometros, Revision de filtros, Revision de estado de mangueras, Limpieza de compresor, Revision y ajuste  de tornillos, Inspeccion de engranajes, Lubricacion partes moviles, Verificacion de rodamientos, Verificacion presostato, Verificacion y ajustes de soportes, Verificacion de chasis.', 'COMPRESOR ODONTOLOGICO: Prueba funcionamiento inicial, Revision de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificacion de bases de caucho, Inspeccion de componentes, Verificacion de cable poder, Revision de Switches, Verificacion de presiones, Revision de conectores y acoples, Verificacion de manometros, Revision de filtros, Revision de estado de mangueras, Limpieza de compresor, Revision y ajuste  de tornillos, Inspeccion de engranajes, Lubricacion partes moviles, Verificacion de rodamientos, Verificacion presostato, Verificacion y ajustes de soportes, Verificacion de chasis.'),
  ('CONCENTRADOR DE OXIGENO', 'Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revision de accesorios, Prueba de funcionamiento general, Inspeccion de componentes, Revision de panel de control, Verificacion de cable poder, Revision de conector, Revision de Switches, Limpieza de cooler, Revision y ajuste de tornillos, Revision estado de Motor, Verificacion y ajustes de soportes, Verificacion de chasis.', 'CONCENTRADOR DE OXIGENO: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revision de accesorios, Prueba de funcionamiento general, Inspeccion de componentes, Revision de panel de control, Verificacion de cable poder, Revision de conector, Revision de Switches, Limpieza de cooler, Revision y ajuste de tornillos, Revision estado de Motor, Verificacion y ajustes de soportes, Verificacion de chasis.'),
  ('CONTADOR DE CÉLULAS', 'Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación  de bases de caucho, Inspección de Display, Revisión de panel de control, Verificación de cable poder, Revisión de Switches, Revisión y ajuste  de tornillos, Verificación y ajustes de soportes, Verificación de chasis.', 'CONTADOR DE CÉLULAS: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación  de bases de caucho, Inspección de Display, Revisión de panel de control, Verificación de cable poder, Revisión de Switches, Revisión y ajuste  de tornillos, Verificación y ajustes de soportes, Verificación de chasis.'),
  ('CONTRAANGULO', 'Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Verificación de presiones, Verificación de piezas de mano, Revisión de estado de mangueras, Lubricación y limpieza partes mecánicas.', 'CONTRAANGULO: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Verificación de presiones, Verificación de piezas de mano, Revisión de estado de mangueras, Lubricación y limpieza partes mecánicas.'),
  ('DEA', 'Prueba funcionamiento inicial, Revision de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspeccion de Display, Revision de panel de control, Verificacion  de bateria, Revision de conector, Verificacion de electrodos de descarga, Inspeccion de componentes, Inspeccion de Display, Verificacion  de bateria, Revision de conector, Revision de Switches, Verificacion de palas de descarga.', 'DEA: Prueba funcionamiento inicial, Revision de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspeccion de Display, Revision de panel de control, Verificacion  de bateria, Revision de conector, Verificacion de electrodos de descarga, Inspeccion de componentes, Inspeccion de Display, Verificacion  de bateria, Revision de conector, Revision de Switches, Verificacion de palas de descarga.'),
  ('DESFIBRILADOR', 'Prueba funcionamiento inicial, Limpieza integral externa, Revision de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspeccion de componentes, Inspeccion de Display, Revision de panel de control, Verificacion de bateria, Revision de conector, Revision de Switches, Inspeccion de Display, Revision de panel de control, Verificacion de bateria, Verificacion de cable poder, Verificacion cable ecg, Verificacion de palas de descarga.', 'DESFIBRILADOR: Prueba funcionamiento inicial, Limpieza integral externa, Revision de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspeccion de componentes, Inspeccion de Display, Revision de panel de control, Verificacion de bateria, Revision de conector, Revision de Switches, Inspeccion de Display, Revision de panel de control, Verificacion de bateria, Verificacion de cable poder, Verificacion cable ecg, Verificacion de palas de descarga.'),
  ('DESTILADOR DE AGUA', 'Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de Display, Revisión de panel de control, Verificación de cable poder, Revisión de Switches, Verificación de presiones, Revisión de conectores y acoples, Revisión de filtros  de agua, Revisión de estado de mangueras.', 'DESTILADOR DE AGUA: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de Display, Revisión de panel de control, Verificación de cable poder, Revisión de Switches, Verificación de presiones, Revisión de conectores y acoples, Revisión de filtros  de agua, Revisión de estado de mangueras.'),
  ('DINAMOMETRO', 'Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general; Inspección de componentes, Inspección de tarjetas, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Revisión de Switches, Verificación e inspección de cables y conectores.', 'DINAMOMETRO: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general; Inspección de componentes, Inspección de tarjetas, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Revisión de Switches, Verificación e inspección de cables y conectores.'),
  ('DOPPLER FETAL', 'Prueba funcionamiento inicial, Limpieza integral externa, Revision de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificacion de bateria, Revision de Switches, Verificacion transductores, Inspeccion de componentes, Inspeccion de tarjetas, Revision de panel de control, Inspeccion de cable.', 'DOPPLER FETAL: Prueba funcionamiento inicial, Limpieza integral externa, Revision de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificacion de bateria, Revision de Switches, Verificacion transductores, Inspeccion de componentes, Inspeccion de tarjetas, Revision de panel de control, Inspeccion de cable.'),
  ('ECG', ': Inspección de componentes, Inspección de tarjetas, Revisión de panel de control, Verificación  de batería, Verificación de cable poder, Revisión de conector, Revisión de Switches, Verificación de configuraciones.', 'ECG:: Inspección de componentes, Inspección de tarjetas, Revisión de panel de control, Verificación  de batería, Verificación de cable poder, Revisión de conector, Revisión de Switches, Verificación de configuraciones.'),
  ('ELECTRO ESTIMULADOR', 'Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación con equipo patrón, Revisión de panel de control, Verificación  de batería, Revisión de conector.', 'ELECTRO ESTIMULADOR: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación con equipo patrón, Revisión de panel de control, Verificación  de batería, Revisión de conector.'),
  ('ELECTROCARDIOGRAFO', 'Prueba funcionamiento inicial, Limpieza integral externa, Ajuste de componentes  generales, Prueba de funcionamiento general, Verificación con equipo patrón, Inspección de tarjetas, Verificación  de batería, Verificación de cable poder, Verificación y ajustes de soportes, Revisión y ajuste  de tornillos', 'ELECTROCARDIOGRAFO: Prueba funcionamiento inicial, Limpieza integral externa, Ajuste de componentes  generales, Prueba de funcionamiento general, Verificación con equipo patrón, Inspección de tarjetas, Verificación  de batería, Verificación de cable poder, Verificación y ajustes de soportes, Revisión y ajuste  de tornillos'),
  ('ELECTRO ESTIMULADOR', 'Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Revisión de panel de control, Verificación  de batería, Revisión de conector.', 'ELECTRO ESTIMULADOR: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Revisión de panel de control, Verificación  de batería, Revisión de conector.'),
  ('ELECTROBISTURI', 'Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Prueba de funcionamiento general, Verificación de mangos, Inspección de componentes, Inspección de tarjetas, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Revisión de Switches, Verificación y ajustes de soportes, Verificación de chasis, Verificación e inspección de cables y conectores.', 'ELECTROBISTURI: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Prueba de funcionamiento general, Verificación de mangos, Inspección de componentes, Inspección de tarjetas, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Revisión de Switches, Verificación y ajustes de soportes, Verificación de chasis, Verificación e inspección de cables y conectores.'),
  ('ELECTROCAUTERIO', 'Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Verificación  de bases de caucho, Inspección de componentes, Inspección de tarjetas, Inspección de Display, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Revisión de Switches.', 'ELECTROCAUTERIO: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Verificación  de bases de caucho, Inspección de componentes, Inspección de tarjetas, Inspección de Display, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Revisión de Switches.'),
  ('ELIPTICA', 'Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de tarjetas, Inspección de Display, Revisión de panel de control, Verificación  de batería, Revisión de correas o poleas, Lubricación partes móviles, Verificación de rodamientos, Verificación y ajustes de soportes, Lubricación y limpieza partes mecánicas', 'ELIPTICA: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de tarjetas, Inspección de Display, Revisión de panel de control, Verificación  de batería, Revisión de correas o poleas, Lubricación partes móviles, Verificación de rodamientos, Verificación y ajustes de soportes, Lubricación y limpieza partes mecánicas'),
  ('EQUIPO DE ORGANOS', 'Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Verificacion de mangos, Verificacion de bateria, Revision de sistema optico, Verificacion de bombillos, Inspeccion y limpieza de bombillo, Limpieza optica y lentes.', 'EQUIPO DE ORGANOS: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Verificacion de mangos, Verificacion de bateria, Revision de sistema optico, Verificacion de bombillos, Inspeccion y limpieza de bombillo, Limpieza optica y lentes.'),
  ('EQUIPO DE ORGANOS DE PARED', 'Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Verificación de mangos, Revisión de sistema óptico, Verificación de bombillos, Limpieza óptica y lentes, Inspección de componentes, Inspección de tarjetas, Verificación de cable poder, Revisión de Switche, Revisión de Fusibles, Revisión de fotoceldas.', 'EQUIPO DE ORGANOS DE PARED: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Verificación de mangos, Revisión de sistema óptico, Verificación de bombillos, Limpieza óptica y lentes, Inspección de componentes, Inspección de tarjetas, Verificación de cable poder, Revisión de Switche, Revisión de Fusibles, Revisión de fotoceldas.'),
  ('ESCALER', 'Prueba funcionamiento inicial, Limpieza integral externa, Revision de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspeccion de engranajes, Verificacion de rodamientos, Lubricacion y limpieza partes mecanicas.', 'ESCALER: Prueba funcionamiento inicial, Limpieza integral externa, Revision de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspeccion de engranajes, Verificacion de rodamientos, Lubricacion y limpieza partes mecanicas.'),
  ('ESPIRÓMETRO', 'Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de Display, Revisión de panel de control, Verificación de batería, Revisión de conector, Verificación de turbina.', 'ESPIRÓMETRO: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de Display, Revisión de panel de control, Verificación de batería, Revisión de conector, Verificación de turbina.'),
  ('FLUJÓMETRO', 'Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Revisión de conectores y acoples, Inspección de perilla reguladora; Verificación de flujo.', 'FLUJÓMETRO: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Revisión de conectores y acoples, Inspección de perilla reguladora; Verificación de flujo.'),
  ('FONENDOSCOPIO', 'Prueba funcionamiento inicial, Limpieza integral externa, Revision de accesorios, Verificacion de anillos, Verificacion de membranas, Limpieza de olivas.', 'FONENDOSCOPIO: Prueba funcionamiento inicial, Limpieza integral externa, Revision de accesorios, Verificacion de anillos, Verificacion de membranas, Limpieza de olivas.'),
  ('GLUCOMETRO', 'Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de Display, Revisión de panel de control, Verificación  de batería.', 'GLUCOMETRO: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de Display, Revisión de panel de control, Verificación  de batería.'),
  ('HIDROCOLECTOR', 'Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Verificación e inspección de cables y conectores, Verificación de chasis, Verificación de resistencia, Verificación de termostato, Verificación sensor de temperatura.', 'HIDROCOLECTOR: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Verificación e inspección de cables y conectores, Verificación de chasis, Verificación de resistencia, Verificación de termostato, Verificación sensor de temperatura.'),
  ('HORNO ESTERILIZADOR', 'Prueba funcionamiento inicial, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de cable poder, Revisión de Switches, Verificación sensor de temperatura, Verificación de resistencia, Verificación y ajustes de soportes, Verificación de chasis.', 'HORNO ESTERILIZADOR: Prueba funcionamiento inicial, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de cable poder, Revisión de Switches, Verificación sensor de temperatura, Verificación de resistencia, Verificación y ajustes de soportes, Verificación de chasis.'),
  ('IMPEDANCIOMETRO', 'Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Revisión de panel de control, Verificación de batería, Revision de bases, Instalación de base de caucho.', 'IMPEDANCIOMETRO: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Revisión de panel de control, Verificación de batería, Revision de bases, Instalación de base de caucho.'),
  ('INCUBADORA', 'Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Revisión de panel de control, Verificación de cable poder, Revisión de Switches, Verificación y ajustes de soportes, Verificación de chasis.', 'INCUBADORA: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Revisión de panel de control, Verificación de cable poder, Revisión de Switches, Verificación y ajustes de soportes, Verificación de chasis.'),
  ('INFANTOMETRO', 'Prueba funcionamiento inicial, Prueba de funcionamiento general, Limpieza integral externa.', 'INFANTOMETRO: Prueba funcionamiento inicial, Prueba de funcionamiento general, Limpieza integral externa.'),
  ('INFUSOR', 'Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general.', 'INFUSOR: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general.'),
  ('LAMPARA CIELITICA', 'Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Inspección de componentes, Verificación de cable poder, Revisión de Switches, Verificación de lámpara, Verificación de bombillos, Lubricación y limpieza partes mecánicas.', 'LAMPARA CIELITICA: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Inspección de componentes, Verificación de cable poder, Revisión de Switches, Verificación de lámpara, Verificación de bombillos, Lubricación y limpieza partes mecánicas.'),
  ('LAMPARA CUELLO DE CISNE', 'Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Ajuste de componentes  generales, Prueba de funcionamiento general, Verificación de cable poder, Revisión de conector, Revisión de Switches, Verificación de lámpara, Verificación de bombillos, Revisión y ajuste  de tornillos.', 'LAMPARA CUELLO DE CISNE: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Ajuste de componentes  generales, Prueba de funcionamiento general, Verificación de cable poder, Revisión de conector, Revisión de Switches, Verificación de lámpara, Verificación de bombillos, Revisión y ajuste  de tornillos.'),
  ('LAMPARA DE FOTOCURADO', 'Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revision de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Revision de panel de control, Verificacion de bateria, Revision de conector, Verificacion de bombillos, Verificacion y ajustes de soportes, Verificacion de chasis.', 'LAMPARA DE FOTOCURADO: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revision de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Revision de panel de control, Verificacion de bateria, Revision de conector, Verificacion de bombillos, Verificacion y ajustes de soportes, Verificacion de chasis.'),
  ('LAMPARA DE FOTOTERAPIA', 'Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de cable poder, Revisión de Switches, Verificación de lámpara, Verificación de bombillos, Revisión y ajuste de tornillos, Verificación y ajustes de soportes, Verificación de chasis, Lubricación y limpieza partes mecánicas', 'LAMPARA DE FOTOTERAPIA: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de cable poder, Revisión de Switches, Verificación de lámpara, Verificación de bombillos, Revisión y ajuste de tornillos, Verificación y ajustes de soportes, Verificación de chasis, Lubricación y limpieza partes mecánicas'),
  ('LAMPARA DE HENDIDURA', 'Prueba de funcionamiento inicial, limpieza integral externa, revisión de accesorios, ajuste de componentes generales, prueba de funcionamiento general, verificación de cable de poder, revisión de conector, revisión de switche, revisión de fusibles, chequeo de sistema optico, chequeo de oculares, limpieza de lentes, verificación de lampara, verificación de chasis, limpieza y verificación de filtros, verificación de perilla de endidura, verificación de mesa, control de ascención y desención y freno, lubricación y limpieza de partes mecanicas, verificación de joystick, verificación fuente de poder.', 'LAMPARA DE HENDIDURA: Prueba de funcionamiento inicial, limpieza integral externa, revisión de accesorios, ajuste de componentes generales, prueba de funcionamiento general, verificación de cable de poder, revisión de conector, revisión de switche, revisión de fusibles, chequeo de sistema optico, chequeo de oculares, limpieza de lentes, verificación de lampara, verificación de chasis, limpieza y verificación de filtros, verificación de perilla de endidura, verificación de mesa, control de ascención y desención y freno, lubricación y limpieza de partes mecanicas, verificación de joystick, verificación fuente de poder.'),
  ('LAMPARA PIELÍTICA', 'Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Verificación de cable poder, Revisión de Switches, Verificación de lámpara, Revisión y ajuste  de tornillos.', 'LAMPARA PIELÍTICA: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Verificación de cable poder, Revisión de Switches, Verificación de lámpara, Revisión y ajuste  de tornillos.'),
  ('LARINGOSCOPIO', 'Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de mangos, Verificación de valvas, Verificación fibra óptica, Verificación de batería, Revisión de Switches, Verificación de bombillos.', 'LARINGOSCOPIO: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de mangos, Verificación de valvas, Verificación fibra óptica, Verificación de batería, Revisión de Switches, Verificación de bombillos.'),
  ('MANOMETRO', 'Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Ajuste de componentes generales, Prueba de funcionamiento general, Inspeccion de componentes, Verificacion de presiones, Verificacion de manometros, Inspeccion de aguja.', 'MANOMETRO: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Ajuste de componentes generales, Prueba de funcionamiento general, Inspeccion de componentes, Verificacion de presiones, Verificacion de manometros, Inspeccion de aguja.'),
  ('MAQUINA DE ANESTESIA', 'Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de tarjetas, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Revisión de Switches, Verificación de celdas de oxigeno, Verificación de sensor de flujo, Verificación de presiones, Inspección de válvulas, Revisión de conectores y acoples, Verificación de manómetros, Revisión de filtros, Revisión de estado de mangueras, Revisión y ajuste  de tornillos, Lubricación partes móviles, Verificación de rodamientos, Verificación y ajustes de soportes, Verificación e inspección de cables y conectores.', 'MAQUINA DE ANESTESIA: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de tarjetas, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Revisión de Switches, Verificación de celdas de oxigeno, Verificación de sensor de flujo, Verificación de presiones, Inspección de válvulas, Revisión de conectores y acoples, Verificación de manómetros, Revisión de filtros, Revisión de estado de mangueras, Revisión y ajuste  de tornillos, Lubricación partes móviles, Verificación de rodamientos, Verificación y ajustes de soportes, Verificación e inspección de cables y conectores.'),
  ('MASAJEADOR', 'Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revision de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Inspeccion de componentes, Verificacion de cable poder, Revision de conector, Revision de Switches, Revision y ajuste  de tornillos, Revision y ajuste  de tornillos, Revision estado de Motor.', 'MASAJEADOR: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revision de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Inspeccion de componentes, Verificacion de cable poder, Revision de conector, Revision de Switches, Revision y ajuste  de tornillos, Revision y ajuste  de tornillos, Revision estado de Motor.'),
  ('MESA DE CIRUGIA', 'Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de bases de caucho, Inspección de componentes, Lubricación partes móviles, Verificación y ajustes de soportes,, Verificación de chasis, Verificación de mesa, control, ascensión y descensión y freno, Lubricación y limpieza partes mecánicas.', 'MESA DE CIRUGIA: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de bases de caucho, Inspección de componentes, Lubricación partes móviles, Verificación y ajustes de soportes,, Verificación de chasis, Verificación de mesa, control, ascensión y descensión y freno, Lubricación y limpieza partes mecánicas.'),
  ('MICROCENTRIFUGA', 'Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de cable poder, Revisión de conector, Revisión de Switches, Verificación escobillas, Verificación de timer, Revisión y ajuste de tornillos, Revisión estado de Motor, Verificación de RPMS, Lubricación partes móviles.', 'MICROCENTRIFUGA: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de cable poder, Revisión de conector, Revisión de Switches, Verificación escobillas, Verificación de timer, Revisión y ajuste de tornillos, Revisión estado de Motor, Verificación de RPMS, Lubricación partes móviles.'),
  ('MICROPIPETA', 'Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Ajuste de componentes  generales, Prueba de funcionamiento general, Lubricación partes móviles, Lubricación y limpieza partes mecánicas.', 'MICROPIPETA: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Ajuste de componentes  generales, Prueba de funcionamiento general, Lubricación partes móviles, Lubricación y limpieza partes mecánicas.'),
  ('MICROSCOPIO', 'Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Inspección de componentes, Verificación de cable poder, Revisión de Switches, Revisión de sistema óptico, Chequeo de oculares, Revisión objetivos, Limpieza de lentes, Verificación del   prisma, Verificación de lámpara, Verificación y ajustes de soportes, Limpieza óptica y lentes, Verificación de chasis, Limpieza y verificación de filtros, Verificación e inspección de cables y conectores, Lubricación y limpieza partes mecánicas.', 'MICROSCOPIO: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Inspección de componentes, Verificación de cable poder, Revisión de Switches, Revisión de sistema óptico, Chequeo de oculares, Revisión objetivos, Limpieza de lentes, Verificación del   prisma, Verificación de lámpara, Verificación y ajustes de soportes, Limpieza óptica y lentes, Verificación de chasis, Limpieza y verificación de filtros, Verificación e inspección de cables y conectores, Lubricación y limpieza partes mecánicas.'),
  ('MONITOR DE PRESIÓN ARTERIAL', 'Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Prueba de funcionamiento general, Inspección de Display, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Verificación de manómetros, Verificación  de brazalete, Revisión de estado de mangueras.', 'MONITOR DE PRESIÓN ARTERIAL: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Prueba de funcionamiento general, Inspección de Display, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Verificación de manómetros, Verificación  de brazalete, Revisión de estado de mangueras.'),
  ('MONITOR DE SIGNOS DE VITALES', 'Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de Display, Revisión de panel de control, Verificación  de batería, Verificación de cable poder, Revisión de Switches, Verificación cable ecg, Verificación de brazalete, Revisión de estado de mangueras, Verificación sensor de temperatura, Verificación e inspección de cables y conectores.', 'MONITOR DE SIGNOS DE VITALES: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de Display, Revisión de panel de control, Verificación  de batería, Verificación de cable poder, Revisión de Switches, Verificación cable ecg, Verificación de brazalete, Revisión de estado de mangueras, Verificación sensor de temperatura, Verificación e inspección de cables y conectores.'),
  ('MONITOR FETAL', 'Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Verificación de membranas, Inspección de componentes, Inspección de Display, Revisión de panel de control, Verificación  de batería, Verificación de cable poder, Revisión de conector, Revisión de Switches, Verificación transductores.', 'MONITOR FETAL: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Verificación de membranas, Inspección de componentes, Inspección de Display, Revisión de panel de control, Verificación  de batería, Verificación de cable poder, Revisión de conector, Revisión de Switches, Verificación transductores.'),
  ('NEBULIZADOR', 'Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revision de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Inspeccion de componentes, Verificacion de cable poder, Revision de conector, Revision de Switches, Revision y ajuste de tornillos, Lubricacion partes moviles, Verificacion de presiones, Inspeccion de componentes, Verificacion de cable poder, Revision de conector, Revision de Switches.', 'NEBULIZADOR: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revision de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Inspeccion de componentes, Verificacion de cable poder, Revision de conector, Revision de Switches, Revision y ajuste de tornillos, Lubricacion partes moviles, Verificacion de presiones, Inspeccion de componentes, Verificacion de cable poder, Revision de conector, Revision de Switches.'),
  ('NEGATOSCOPIO', 'Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Ajuste de componentes  generales, Prueba de funcionamiento general, Inspeccion de componentes, Verificacion de cable poder, Revision de Switches, Inspeccion y limpieza de bombillo, Verificacion e inspeccion de cables y conectores.', 'NEGATOSCOPIO: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Ajuste de componentes  generales, Prueba de funcionamiento general, Inspeccion de componentes, Verificacion de cable poder, Revision de Switches, Inspeccion y limpieza de bombillo, Verificacion e inspeccion de cables y conectores.'),
  ('NEVERA', 'Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revision de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificacion  de bases de caucho, Verificacion de cable poder, Revision de conector, Revision de Switches, Verificacion de turbina, Verificacion de resistencia, Limpieza de compresor, Limpieza de cooler, Verificacion y ajustes de soportes, Lubricacion y limpieza partes mecanicas.', 'NEVERA: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revision de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificacion  de bases de caucho, Verificacion de cable poder, Revision de conector, Revision de Switches, Verificacion de turbina, Verificacion de resistencia, Limpieza de compresor, Limpieza de cooler, Verificacion y ajustes de soportes, Lubricacion y limpieza partes mecanicas.'),
  ('OFTALMOSCOPIO', 'Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Prueba de funcionamiento general, Verificacion de mangos, Verificacion  de bateria, Limpieza de lentes, Verificacion de lampara, Verificacion de bombillos.', 'OFTALMOSCOPIO: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Prueba de funcionamiento general, Verificacion de mangos, Verificacion  de bateria, Limpieza de lentes, Verificacion de lampara, Verificacion de bombillos.'),
  ('OTOSCOPIO', 'Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Prueba de funcionamiento general, Verificacion de mangos, Verificacion  de bateria, Limpieza de lentes, Verificacion de lampara, Verificacion de bombillos.', 'OTOSCOPIO: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Prueba de funcionamiento general, Verificacion de mangos, Verificacion  de bateria, Limpieza de lentes, Verificacion de lampara, Verificacion de bombillos.'),
  ('OXIMETRO', 'Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Ajuste de componentes generales, Prueba de funcionamiento general, Inspeccion de componentes, Inspeccion de tarjetas, Inspeccion de Display, Revision de panel de control, Verificacion de bateria, Verificacion sensor  spo2.', 'OXIMETRO: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Ajuste de componentes generales, Prueba de funcionamiento general, Inspeccion de componentes, Inspeccion de tarjetas, Inspeccion de Display, Revision de panel de control, Verificacion de bateria, Verificacion sensor  spo2.'),
  ('QUERATOMETRO', 'Prueba de funcionamiento inicial, limpieza integral externa, limpieza integral interna, revisión de accesorios, ajuste de componentes generales, prueba de funcionamiento general, verificación de cable de poder, revisión de sistema optico, chequeo de oculares, limpieza de lentes, verificación de bombillos, verificación y ajuste de soportes, verificación de joystick de ascencisión y desención, verificación de ejes, verificación de chapolas.', 'QUERATOMETRO: Prueba de funcionamiento inicial, limpieza integral externa, limpieza integral interna, revisión de accesorios, ajuste de componentes generales, prueba de funcionamiento general, verificación de cable de poder, revisión de sistema optico, chequeo de oculares, limpieza de lentes, verificación de bombillos, verificación y ajuste de soportes, verificación de joystick de ascencisión y desención, verificación de ejes, verificación de chapolas.'),
  ('REGULADOR DE OXIGENO', 'Prueba funcionamiento inicial, Limpieza integral externa, Ajuste de componentes  generales, Prueba de funcionamiento general, Verificación de manómetros, Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general.', 'REGULADOR DE OXIGENO: Prueba funcionamiento inicial, Limpieza integral externa, Ajuste de componentes  generales, Prueba de funcionamiento general, Verificación de manómetros, Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general.'),
  ('RAYOS X PERIAPICAL', 'Prueba funcionamiento inicial, Revisión de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Inspección de componentes, Revisión de panel de control, Verificación de cable poder, Revisión de Switches, Verificación de cable poder, Revisión de conector, Verificación de lámpara, Verificación de tubos.', 'RAYOS X PERIAPICAL: Prueba funcionamiento inicial, Revisión de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Inspección de componentes, Revisión de panel de control, Verificación de cable poder, Revisión de Switches, Verificación de cable poder, Revisión de conector, Verificación de lámpara, Verificación de tubos.'),
  ('RAYOS X PORTÁTIL', 'Prueba funcionamiento inicial, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de membranas, Verificación de mangos, Inspección de componentes, Verificación de cable poder, Revisión de conector.', 'RAYOS X PORTÁTIL: Prueba funcionamiento inicial, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de membranas, Verificación de mangos, Inspección de componentes, Verificación de cable poder, Revisión de conector.'),
  ('REGULADOR DE YUGO', 'Prueba funcionamiento inicial, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Inspección de componentes, Verificación de presiones, Inspección de válvulas, Verificación de manómetros, Verificación de empaque.', 'REGULADOR DE YUGO: Prueba funcionamiento inicial, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Inspección de componentes, Verificación de presiones, Inspección de válvulas, Verificación de manómetros, Verificación de empaque.'),
  ('SILLA DE RUEDAS', 'Limpieza integral externa, Revisión de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Revisión y ajuste  de tornillos, Revisión de correas o poleas, Inspección de engranajes, Verificación de rodamientos, Verificación y ajustes de soportes, Verificación de chasis, Lubricación y limpieza partes mecánicas.', 'SILLA DE RUEDAS: Limpieza integral externa, Revisión de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Revisión y ajuste  de tornillos, Revisión de correas o poleas, Inspección de engranajes, Verificación de rodamientos, Verificación y ajustes de soportes, Verificación de chasis, Lubricación y limpieza partes mecánicas.'),
  ('SUCCIONADOR', 'Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de cable poder, Revisión de conector, Revisión de Switches, Verificación de presiones, Verificación de manómetros, Revisión de filtros, Revisión de estado de mangueras, Revisión estado de Motor, Lubricación partes móviles, Verificación de rodamientos.', 'SUCCIONADOR:  Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de cable poder, Revisión de conector, Revisión de Switches, Verificación de presiones, Verificación de manómetros, Revisión de filtros, Revisión de estado de mangueras, Revisión estado de Motor, Lubricación partes móviles, Verificación de rodamientos.'),
  ('TANQUE DE PARAFINA', 'Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Ajuste de componentes  generales, Prueba de funcionamiento general, Verificación  de bases de caucho, Inspección de componentes, Verificación de cable poder, Revisión de Switches, Verificación de resistencia, Lubricación partes móviles, Verificación sensor de temperatura, Verificación de resistencia.', 'TANQUE DE PARAFINA: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Ajuste de componentes  generales, Prueba de funcionamiento general, Verificación  de bases de caucho, Inspección de componentes, Verificación de cable poder, Revisión de Switches, Verificación de resistencia, Lubricación partes móviles, Verificación sensor de temperatura, Verificación de resistencia.'),
  ('TANQUE HIDROCOLLECTOR', 'Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Inspección de componentes, Verificación de cable poder, Revisión de Switches, Revisión de Fusibles, Verificación de resistencia, Revisión y ajuste  de tornillos, Verificación de chasis.', 'TANQUE HIDROCOLLECTOR: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Inspección de componentes, Verificación de cable poder, Revisión de Switches, Revisión de Fusibles, Verificación de resistencia, Revisión y ajuste  de tornillos, Verificación de chasis.'),
  ('TENS', 'Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revision de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Inspeccion de componentes, Revision de panel de control, Verificacion  de bateria, Verificacion de cable poder, Revision de conector, Revision de Switches, Verificacion electrodos de descarga.', 'TENS: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revision de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Inspeccion de componentes, Revision de panel de control, Verificacion  de bateria, Verificacion de cable poder, Revision de conector, Revision de Switches, Verificacion electrodos de descarga.'),
  ('TENSIOMETRO', 'Prueba funcionamiento inicial, Limpieza integral externa, Revision de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Verificacion de presiones, Verificacion de manometros, Verificacion  de brazalete, Verificacion pera, Revision de estado de mangueras.', 'TENSIOMETRO: Prueba funcionamiento inicial, Limpieza integral externa, Revision de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Verificacion de presiones, Verificacion de manometros, Verificacion  de brazalete, Verificacion pera, Revision de estado de mangueras.'),
  ('TENSIOMETRO DIGITAL', 'Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Ajuste de componentes  generales, Prueba de funcionamiento general, Verificacion  de bases de caucho, Inspeccion de componentes, Inspeccion de tarjetas, Inspeccion de Display, Revision de panel de control, Verificacion  de bateria, Verificacion de presiones, Verificacion de brazalete, Revision de estado de mangueras.', 'TENSIOMETRO DIGITAL: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Ajuste de componentes  generales, Prueba de funcionamiento general, Verificacion  de bases de caucho, Inspeccion de componentes, Inspeccion de tarjetas, Inspeccion de Display, Revision de panel de control, Verificacion  de bateria, Verificacion de presiones, Verificacion de brazalete, Revision de estado de mangueras.'),
  ('TERMOHIGROMETRO', 'Prueba funcionamiento inicial, Limpieza integral externa, Revision de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspeccion de Display, Revision de panel de control, Verificacion  de bateria, Verificacion sensor de temperatura, Verificacion de sensor de humedad, Verificacion e inspeccion de cables y conectores.', 'TERMOHIGROMETRO: Prueba funcionamiento inicial, Limpieza integral externa, Revision de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspeccion de Display, Revision de panel de control, Verificacion  de bateria, Verificacion sensor de temperatura, Verificacion de sensor de humedad, Verificacion e inspeccion de cables y conectores.'),
  ('TERMOMETRO', 'Prueba funcionamiento inicial, Limpieza integral externa, Revision de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspeccion de tarjetas, Inspeccion de Display, Revision de panel de control, Verificacion de bateria.', 'TERMOMETRO: Prueba funcionamiento inicial, Limpieza integral externa, Revision de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspeccion de tarjetas, Inspeccion de Display, Revision de panel de control, Verificacion de bateria.'),
  ('TERMOMETRO CORPORAL', 'Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Prueba de funcionamiento general, Inspección de tarjetas, Inspección de Display, Revisión de panel de control, Verificación de batería, Verificación sensor de temperatura.', 'TERMOMETRO CORPORAL: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Prueba de funcionamiento general, Inspección de tarjetas, Inspección de Display, Revisión de panel de control, Verificación de batería, Verificación sensor de temperatura.'),
  ('TERMOMETRO DIGITAL', 'Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de tarjetas, Inspección de Display, Revisión de panel de control, Verificación de batería, Verificación sensor de temperatura.', 'TERMOMETRO DIGITAL: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de tarjetas, Inspección de Display, Revisión de panel de control, Verificación de batería, Verificación sensor de temperatura.'),
  ('ULTRASONIDO', 'Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Prueba de funcionamiento general, Inspección de componentes, Revisión de Switches, Inspección adaptador de voltaje.', 'ULTRASONIDO: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Prueba de funcionamiento general, Inspección de componentes, Revisión de Switches, Inspección adaptador de voltaje.'),
  ('UNIDAD ODONTOLOGICA', 'Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revision de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Inspeccion de componentes, Verificacion de cable poder, Revision de Switches, Verificacion de lampara, Verificacion de bombillos, Verificacion de presiones, Inspeccion de valvulas, Revision de conectores y acoples, Verificacion de eyector, Verificacion de jeringa triple, Verificacion escupidera, Verificacion de reguladores de presion, Verificacion de valvulas reguladoras, Verificacion de valvulas on/off, Verificacion de valvulas cambia vias, Verificacion de manometros, Revision de filtros, Revision de estado de mangueras, Revision y ajuste  de tornillos, Lubricacion partes moviles.', 'UNIDAD ODONTOLOGICA: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revision de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Inspeccion de componentes, Verificacion de cable poder, Revision de Switches, Verificacion de lampara, Verificacion de bombillos, Verificacion de presiones, Inspeccion de valvulas, Revision de conectores y acoples, Verificacion de eyector, Verificacion de jeringa triple, Verificacion escupidera, Verificacion de reguladores de presion, Verificacion de valvulas reguladoras, Verificacion de valvulas on/off, Verificacion de valvulas cambia vias, Verificacion de manometros, Revision de filtros, Revision de estado de mangueras, Revision y ajuste  de tornillos, Lubricacion partes moviles.'),
  ('VENTILADOR MECANICO', 'Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revision de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspeccion de componentes, Inspeccion de tarjetas, Inspeccion de Display, Revision de panel de control, Verificacion  de bateria, Verificacion de cable poder, Revision de conector, Revision de Switches, Verificacion de presiones, Revision de conectores y acoples, Revision de estado de mangueras.', 'VENTILADOR MECANICO: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revision de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspeccion de componentes, Inspeccion de tarjetas, Inspeccion de Display, Revision de panel de control, Verificacion  de bateria, Verificacion de cable poder, Revision de conector, Revision de Switches, Verificacion de presiones, Revision de conectores y acoples, Revision de estado de mangueras.'),
  ('VISIÓMETRO', 'Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de tarjetas, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Revisión de Switches, Revisión de sistema óptico, Limpieza de lentes, Verificación de lámpara, Verificación y ajustes de soportes, Limpieza óptica y lentes, Verificación de chasis, Lubricación y limpieza partes mecánicas', 'VISIÓMETRO: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de tarjetas, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Revisión de Switches, Revisión de sistema óptico, Limpieza de lentes, Verificación de lámpara, Verificación y ajustes de soportes, Limpieza óptica y lentes, Verificación de chasis, Lubricación y limpieza partes mecánicas'),
  ('FOROPTER', 'Prueba de funcionamiento inicial, limpieza integral externa, revisión de accesorios, ajuste de componentes generales, prueba de funcionamiento general, revisión de sistem optico, limpieza de lentes, verificación y ajuste de soportes, verificación del prisma, verificación de eje, verificación de mando de bloqueo de inclinación, verificación del tambor de poder, ajuste de inclinación , verificación eje del cilindro, revisión y ajuste de tornillos, verificación y ajuste de soportes, limpieza optica y lentes.', 'FOROPTER: Prueba de funcionamiento inicial, limpieza integral externa, revisión de accesorios, ajuste de componentes generales, prueba de funcionamiento general, revisión de sistem optico, limpieza de lentes, verificación y ajuste de soportes, verificación del prisma, verificación de eje, verificación de mando de bloqueo de inclinación, verificación del tambor de poder, ajuste de inclinación , verificación eje del cilindro, revisión y ajuste de tornillos, verificación y ajuste de soportes, limpieza optica y lentes.'),
  ('TONOMETRO', 'Prueba de funcionamiento inicial, limpieza integral externa, ajuste de componentes generales, prueba de funcionamiento general, verificación con equipo patrón, chequeo de prisma, lubricación de partes moviles, verificación del cono, verificación del eje de prisma.', 'TONOMETRO: Prueba de funcionamiento inicial, limpieza integral externa, ajuste de componentes generales, prueba de funcionamiento general, verificación con equipo patrón, chequeo de prisma, lubricación de partes moviles, verificación del cono, verificación del eje de prisma.'),
  ('OFTALMOSCOPIO INDIRECTO', 'Prueba de funcionamiento inicial, limpieza integral externa, limieza integral interna, revisión de accesorios, ajuste de componentes generales, prueba de funcionamiento general, verificación de cable de poder o bateria recargable, revisión de conector, revisión de swithce, revisión de sistema optico, limpieza de lentes, verificación de bombillos, verificaición y ajuste de soportes, verificiación e inspección de clabes y conectores, verificaicón de filtros, verificación de bombillo.', 'OFTALMOSCOPIO INDIRECTO: Prueba de funcionamiento inicial, limpieza integral externa, limieza integral interna, revisión de accesorios, ajuste de componentes generales, prueba de funcionamiento general, verificación de cable de poder o bateria recargable, revisión de conector, revisión de swithce, revisión de sistema optico, limpieza de lentes, verificación de bombillos, verificaición y ajuste de soportes, verificiación e inspección de clabes y conectores, verificaicón de filtros, verificación de bombillo.'),
  ('LENSOMETRO', 'Prueba de funcionamiento inicial, limpieza integral externa, limieza integral interna, revisión de accesorios, ajuste de componentes generales, prueba de funcionamiento general, chequeo de oculares, limpieza de lentes, verificación de optica y lentes, revisión de cable de poder, revisión de awitches, verficaci´no de marcadores de ejes e inspección de mira, verificación de bombillo.', 'LENSOMETRO: Prueba de funcionamiento inicial, limpieza integral externa, limieza integral interna, revisión de accesorios, ajuste de componentes generales, prueba de funcionamiento general, chequeo de oculares, limpieza de lentes, verificación de optica y lentes, revisión de cable de poder, revisión de awitches, verficaci´no de marcadores de ejes e inspección de mira, verificación de bombillo.'),
  ('BIOMETRO PAQUIMETRO', 'Prueba de funcionamiento inicial, limpieza integral externa, limieza integral interna, revisión de accesorios, ajuste de componentes generales, prueba de funcionamiento general, inspección de componentes, inspección de tarjetas, inspección de display, revisión de panel de control, verificación de cable de poder, revisión de conector, revisión de switches, verificiación y ajuste de soportes, verificaición de chasis, verificación y ajuste de impresora, limpieza y verificación de sonda y footswitch, verificaición del touch, calibración de touch según protocolo del equipo.', 'BIOMETRO PAQUIMETRO: Prueba de funcionamiento inicial, limpieza integral externa, limieza integral interna, revisión de accesorios, ajuste de componentes generales, prueba de funcionamiento general, inspección de componentes, inspección de tarjetas, inspección de display, revisión de panel de control, verificación de cable de poder, revisión de conector, revisión de switches, verificiación y ajuste de soportes, verificaición de chasis, verificación y ajuste de impresora, limpieza y verificación de sonda y footswitch, verificaición del touch, calibración de touch según protocolo del equipo.'),
  ('LENSOMETRO DIGITAL', 'Prueba de funcionamiento inicial, limpieza integral externa, limpieza integral interna, revisión de accesorios, ajuste de componentes generales, prueba de funcionamiento general, inspección de tarjetas, inspección de display, revisión de panel de control, verificaición del touch.', 'LENSOMETRO DIGITAL: Prueba de funcionamiento inicial, limpieza integral externa, limpieza integral interna, revisión de accesorios, ajuste de componentes generales, prueba de funcionamiento general, inspección de tarjetas, inspección de display, revisión de panel de control, verificaición del touch.'),
  ('PROYECTOR DE OPTOTIPOS', 'Prueba de funcionamiento inicial, limpieza integral externa, limpieza integral interna, revisión de accesorios, ajuste de componentes generales, prueba de funcionamiento general,, inspección de display, revisión de panel de control, verificación de bombillo, verificación de filtros optotipos, verificación de couler.', 'PROYECTOR DE OPTOTIPOS: Prueba de funcionamiento inicial, limpieza integral externa, limpieza integral interna, revisión de accesorios, ajuste de componentes generales, prueba de funcionamiento general,, inspección de display, revisión de panel de control, verificación de bombillo, verificación de filtros optotipos, verificación de couler.'),
  ('FOTOSFORO', 'Prueba de funcionamiento inicial, limpieza integral externa, limieza integral interna, revisión de accesorios, ajuste de componentes generales, prueba de funcionamiento general, verificación de bateria recargable, revisión de conector, revisión de swithce, verificación de bombillo, verificaición y ajuste de soportes, verificiación e inspección de clabes y conectores.', 'FOTOSFORO: Prueba de funcionamiento inicial, limpieza integral externa, limieza integral interna, revisión de accesorios, ajuste de componentes generales, prueba de funcionamiento general, verificación de bateria recargable, revisión de conector, revisión de swithce, verificación de bombillo, verificaición y ajuste de soportes, verificiación e inspección de clabes y conectores.'),
  ('GRUA MARCHA', 'Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Verificación de cable poder, Revisión de Switches, Revisión de conectores y acoples, Revisión de estado de mangueras, Revisión y ajuste de tornillos, Revisión estado de Motor, Revisión de correas o poleas, Inspección de engranajes, Lubricación partes móviles.', 'GRUA MARCHA: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Verificación de cable poder, Revisión de Switches, Revisión de conectores y acoples, Revisión de estado de mangueras, Revisión y ajuste de tornillos, Revisión estado de Motor, Revisión de correas o poleas, Inspección de engranajes, Lubricación partes móviles.'),
  ('CAMINADORA PLEGABLE', 'Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación y ajuste de soportes, lubricación y limpieza de partes mecánicas.', 'CAMINADORA PLEGABLE: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación y ajuste de soportes, lubricación y limpieza de partes mecánicas.'),
  ('CAMINADORA PEGABLE ANTEBRAZOS', 'Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Revisión y ajuste de tornillos, Lubricación partes móviles, Verificación y ajustes de soportes, Verificación de chasis.', 'CAMINADORA PEGABLE ANTEBRAZOS: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Revisión y ajuste de tornillos, Lubricación partes móviles, Verificación y ajustes de soportes, Verificación de chasis.'),
  ('LAMPARA DIATERMIA INFRARROJA', 'Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Revisión de panel de control, Verificación de cable poder, Revisión de Switches, Revisión de Fusibles; Verificación de bombillos, Verificación e inspección de cables y conectores.', 'LAMPARA DIATERMIA INFRARROJA: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Revisión de panel de control, Verificación de cable poder, Revisión de Switches, Revisión de Fusibles; Verificación de bombillos, Verificación e inspección de cables y conectores.'),
  ('RIFTON TRAM', 'Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de bases de caucho, Revisión y ajuste de tornillos, Revisión de correas o poleas, Lubricación partes móviles, Verificación de rodamientos, Verificación de chasis, Lubricación y limpieza partes mecánicas.', 'RIFTON TRAM: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de bases de caucho, Revisión y ajuste de tornillos, Revisión de correas o poleas, Lubricación partes móviles, Verificación de rodamientos, Verificación de chasis, Lubricación y limpieza partes mecánicas.'),
  ('ULTRASONIDO TERAPEUTICO', 'Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de bases de caucho, Inspección de componentes, Inspección de Display, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Revisión de Switches; Verificación y ajustes de soportes, Verificación e inspección de cables y conectores.', 'ULTRASONIDO TERAPEUTICO: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de bases de caucho, Inspección de componentes, Inspección de Display, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Revisión de Switches; Verificación y ajustes de soportes, Verificación e inspección de cables y conectores.'),
  ('ESTIMULADOR NERVIO PERIANAL', 'Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de Display, Revisión de panel de control, Verificación de batería, Revisión de conector, Revisión de Switches.', 'ESTIMULADOR NERVIO PERIANAL: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de Display, Revisión de panel de control, Verificación de batería, Revisión de conector, Revisión de Switches.'),
  ('ELECTROESTIMULADOR PORTATIL', 'Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de Display, Verificación de batería, Revisión de conector, Revisión de Switches, Verificación e inspección de cables y conectores.', 'ELECTROESTIMULADOR PORTATIL: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de Display, Verificación de batería, Revisión de conector, Revisión de Switches, Verificación e inspección de cables y conectores.'),
  ('CAMILLA DE BIPESTACION ELECTRICA', 'Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Revisión de Switches, Revisión y ajuste de tornillos, Revisión estado de Motor, Inspección de engranajes, Lubricación partes móviles, Verificación de chasis, Verificación e inspección de cables y conectores, Verificación de mesa, control, ascensión y descensión y freno.', 'CAMILLA DE BIPESTACION ELECTRICA: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Revisión de Switches, Revisión y ajuste de tornillos, Revisión estado de Motor, Inspección de engranajes, Lubricación partes móviles, Verificación de chasis, Verificación e inspección de cables y conectores, Verificación de mesa, control, ascensión y descensión y freno.'),
  ('GRUA', 'Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Revisión de panel de control, Verificación de cable poder, Revisión de Switches, Revisión de Fusibles, Revisión y ajuste de tornillos, Revisión estado de Motor, Revisión de correas o poleas, Inspección de engranajes, Lubricación partes móviles.', 'GRUA: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Revisión de panel de control, Verificación de cable poder, Revisión de Switches, Revisión de Fusibles, Revisión y ajuste de tornillos, Revisión estado de Motor, Revisión de correas o poleas, Inspección de engranajes, Lubricación partes móviles.'),
  ('MOTOMED', 'Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de bases de caucho; Inspección de componentes, Inspección de tarjetas, Inspección de Display, Revisión de panel de control, Verificación de cable poder, Revisión de Switches; Revisión y ajuste de tornillos, Revisión estado de Motor, Revisión de correas o poleas, Lubricación partes móviles, Verificación de rodamientos Verificación y ajustes de soportes, Verificación de chasis.', 'MOTOMED: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de bases de caucho; Inspección de componentes, Inspección de tarjetas, Inspección de Display, Revisión de panel de control, Verificación de cable poder, Revisión de Switches; Revisión y ajuste de tornillos, Revisión estado de Motor, Revisión de correas o poleas, Lubricación partes móviles, Verificación de rodamientos Verificación y ajustes de soportes, Verificación de chasis.'),
  ('EJERCITADOR DE PEDAL', 'Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de bases de caucho, Revisión y ajuste de tornillos, Lubricación partes móviles, Verificación y ajustes de soportes, Verificación de chasis.', 'EJERCITADOR DE PEDAL: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de bases de caucho, Revisión y ajuste de tornillos, Lubricación partes móviles, Verificación y ajustes de soportes, Verificación de chasis.'),
  ('CINTURON VIBRATORIO', 'Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de cable poder, Revisión de conector, Revisión de Switches, Revisión y ajuste de tornillos, Revisión estado de Motor, Revisión de correas o poleas.', 'CINTURON VIBRATORIO: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de cable poder, Revisión de conector, Revisión de Switches, Revisión y ajuste de tornillos, Revisión estado de Motor, Revisión de correas o poleas.'),
  ('TRACCION CERVICAL', 'Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación y ajustes de soportes, Verificación de chasis, Lubricación y limpieza partes mecánicas.', 'TRACCION CERVICAL: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación y ajustes de soportes, Verificación de chasis, Lubricación y limpieza partes mecánicas.'),
  ('EJERCITADOR MANOS Y PIES', 'Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de bases de caucho; Revisión y ajuste de tornillos, Lubricación partes móviles, Verificación y ajustes de soportes, Verificación de chasis, Lubricación y limpieza partes mecánicas.', 'EJERCITADOR MANOS Y PIES: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de bases de caucho; Revisión y ajuste de tornillos, Lubricación partes móviles, Verificación y ajustes de soportes, Verificación de chasis, Lubricación y limpieza partes mecánicas.'),
  ('VIBRA MASAJEADOR', 'Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de mangos, Inspección de componentes, Verificación de cable poder, Revisión de Switches, Verificación transductores.', 'VIBRA MASAJEADOR: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de mangos, Inspección de componentes, Verificación de cable poder, Revisión de Switches, Verificación transductores.'),
  ('SILLA DE BIPESTACION', 'Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Revisión de correas o poleas, Lubricación partes móviles, Verificación y ajustes de soportes, Verificación de chasis, Lubricación y limpieza partes mecánicas.', 'SILLA DE BIPESTACION: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Revisión de correas o poleas, Lubricación partes móviles, Verificación y ajustes de soportes, Verificación de chasis, Lubricación y limpieza partes mecánicas.'),
  ('ENTRENADOR CEREBRAL', 'Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de tarjetas, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Revisión de Switches, Verificación e inspección de cables y conectores.', 'ENTRENADOR CEREBRAL: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de tarjetas, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Revisión de Switches, Verificación e inspección de cables y conectores.'),
  ('BASCULA ELECTRONICA', 'Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de Display, Verificación de batería.', 'BASCULA ELECTRONICA: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de Display, Verificación de batería.'),
  ('TABLA PROSOPINADORA', 'Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Revisión y ajuste de tornillos, Lubricación partes móviles, Verificación de rodamientos, Verificación de chasis.', 'TABLA PROSOPINADORA: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Revisión y ajuste de tornillos, Lubricación partes móviles, Verificación de rodamientos, Verificación de chasis.'),
  ('POLEA DE HOMBROS', 'Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación y ajustes de soportes, Lubricación y limpieza partes mecánicas.', 'POLEA DE HOMBROS: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación y ajustes de soportes, Lubricación y limpieza partes mecánicas.'),
  ('RUEDA DE HOMBRO', 'Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Revisión y ajuste de tornillos, Lubricación partes móviles, Verificación de rodamientos.', 'RUEDA DE HOMBRO: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Revisión y ajuste de tornillos, Lubricación partes móviles, Verificación de rodamientos.'),
  ('ESCALADOR', 'Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación y ajustes de soportes, Verificación de chasis, Lubricación y limpieza partes mecánicas.', 'ESCALADOR: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación y ajustes de soportes, Verificación de chasis, Lubricación y limpieza partes mecánicas.'),
  ('EQUIPO DE MAGNETOTERAPIA', 'Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de bases de caucho, Inspección de componentes, Inspección de tarjetas, Inspección de Display, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Revisión de Switches, Revisión de Fusibles, Verificación y ajustes de soportes, Verificación de chasis.', 'EQUIPO DE MAGNETOTERAPIA: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de bases de caucho, Inspección de componentes, Inspección de tarjetas, Inspección de Display, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Revisión de Switches, Revisión de Fusibles, Verificación y ajustes de soportes, Verificación de chasis.'),
  ('MULTIFUERZA', 'Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Revisión y ajuste de tornillos, Revisión de correas o poleas, Inspección de engranajes, Lubricación partes móviles, Verificación de rodamientos, Verificación y ajustes de soportes, Verificación de chasis, Lubricación y limpieza partes mecánicas.', 'MULTIFUERZA: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Revisión y ajuste de tornillos, Revisión de correas o poleas, Inspección de engranajes, Lubricación partes móviles, Verificación de rodamientos, Verificación y ajustes de soportes, Verificación de chasis, Lubricación y limpieza partes mecánicas.'),
  ('FOTONICA CROMOTERAPIA', 'Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general; Inspección de componentes, Inspección de Display, Revisión de panel de control, Verificación de cable poder, Revisión de Switches, Verificación de lámpara, Verificación de bombillos, Verificación y ajustes de soportes, Verificación de chasis.', 'FOTONICA CROMOTERAPIA: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general; Inspección de componentes, Inspección de Display, Revisión de panel de control, Verificación de cable poder, Revisión de Switches, Verificación de lámpara, Verificación de bombillos, Verificación y ajustes de soportes, Verificación de chasis.'),
  ('MESA DE KANABEL', 'Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Revisión y ajuste de tornillos, Revisión de correas o poleas, Lubricación partes móviles, Verificación de rodamientos.', 'MESA DE KANABEL: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Revisión y ajuste de tornillos, Revisión de correas o poleas, Lubricación partes móviles, Verificación de rodamientos.'),
  ('EQUIPO OZONOTERAPIA', 'Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general; Inspección de componentes, Inspección de tarjetas, Inspección de Display, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Revisión de Switches, Verificación de manómetros, Revisión de filtros, Revisión de estado de mangueras.', 'EQUIPO OZONOTERAPIA: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general; Inspección de componentes, Inspección de tarjetas, Inspección de Display, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Revisión de Switches, Verificación de manómetros, Revisión de filtros, Revisión de estado de mangueras.'),
  ('REJOYCE', 'Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de tarjetas, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Revisión de Switches, Verificación e inspección de cables y conectores.', 'REJOYCE: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de tarjetas, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Revisión de Switches, Verificación e inspección de cables y conectores.'),
  ('EQUIPO SOLISTEN', 'Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general; Inspección de Display, Revisión de panel de control, Verificación de batería, Verificación de cable poder, Revisión de Switches.', 'EQUIPO SOLISTEN: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general; Inspección de Display, Revisión de panel de control, Verificación de batería, Verificación de cable poder, Revisión de Switches.'),
  ('AUDIOMETRO', 'Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de Display, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Revisión de Switches.', 'AUDIOMETRO: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de Display, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Revisión de Switches.'),
  ('EQUIPO TALKS', 'Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de Display, Revisión de panel de control, Verificación de batería, Revisión de conector, Revisión de Switches.', 'EQUIPO TALKS: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de Display, Revisión de panel de control, Verificación de batería, Revisión de conector, Revisión de Switches.'),
  ('CABINA SONOAMORTIGUADA', 'Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de bases de caucho, Inspección de componentes, Verificación de cable poder, Revisión de conector, Revisión de Switches, Verificación de lámpara, Inspección y limpieza de bombillo, Verificación e inspección de cables y conectores.', 'CABINA SONOAMORTIGUADA: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de bases de caucho, Inspección de componentes, Verificación de cable poder, Revisión de conector, Revisión de Switches, Verificación de lámpara, Inspección y limpieza de bombillo, Verificación e inspección de cables y conectores.'),
  ('FORBRAIN', 'Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de Display, Revisión de panel de control, Verificación de batería, Revisión de conector, Revisión de Switches.', 'FORBRAIN: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de Display, Revisión de panel de control, Verificación de batería, Revisión de conector, Revisión de Switches.')
on conflict (texto_completo) do nothing;

insert into public.documentos_biomedicos (tipo_documento, codigo, titulo, version, fecha_aprobacion, url_recuperacion)
values
  ('Pol?tica', 'IBM-A-01', 'Pol?ticas de operaci?n Ingenier?a Biom?dica', '1.0', current_date, 'https://docs.google.com/document/d/1VC3dlTgl8NE-ELpRDxDOgF7Pehx6qGhA/edit'),
  ('Anexo', 'IBM-A-02', 'Manual de Tecnovigilancia y Mantenimiento Biom?dico', '1.0', current_date, 'https://www.invima.gov.co')
on conflict (codigo) do nothing;

commit;
