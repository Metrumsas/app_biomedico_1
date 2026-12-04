// Edge Function opcional para invitación y gestión administrativa de usuarios (Rol TI)
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? ''
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? ''
    const authHeader = req.headers.get('Authorization') ?? ''

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    })
    const { data: userData, error: userErr } = await userClient.auth.getUser()
    if (userErr || !userData?.user) {
      return new Response(JSON.stringify({ error: 'Sesión no válida.' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey)
    const { data: callerProfile } = await adminClient
      .from('perfiles')
      .select('rol, bloqueado')
      .eq('id', userData.user.id)
      .single()

    if (!callerProfile || callerProfile.bloqueado || callerProfile.rol !== 'ti') {
      return new Response(JSON.stringify({ error: 'Solo los usuarios con rol TI pueden administrar cuentas.' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const body = await req.json()
    const action = body.action

    if (action === 'invite') {
      const email = String(body.correo ?? '').trim().toLowerCase()
      const nombre = String(body.nombre_completo ?? '').trim()
      const rol = body.rol === 'ti' ? 'ti' : 'operativa'
      const cargo = String(body.cargo ?? (rol === 'ti' ? 'TI' : 'Ingeniería Biomédica')).trim()
      const registroInvima = String(body.registro_invima ?? 'No aplica').trim()
      const identificacion = String(body.identificacion ?? '').trim()
      const telefono = String(body.telefono ?? '').trim()

      const { data: invited, error: inviteErr } = await adminClient.auth.admin.inviteUserByEmail(email, {
        data: { nombre_completo: nombre, rol },
      })
      if (inviteErr) throw inviteErr

      if (invited.user) {
        await adminClient.from('perfiles').upsert({
          id: invited.user.id,
          correo: email,
          nombre_completo: nombre,
          rol,
          cargo,
          registro_invima: registroInvima,
          identificacion,
          telefono,
          bloqueado: false,
        })
      }

      return new Response(JSON.stringify({ ok: true, user_id: invited.user?.id }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    return new Response(JSON.stringify({ error: 'Acción no reconocida.' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (err) {
    return new Response(JSON.stringify({ error: err instanceof Error ? err.message : 'Error interno' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
