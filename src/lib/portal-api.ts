import { requireSupabase } from './supabase'
import type { UserRole } from './roles'

export const SUPERADMIN_EMAIL = 'jonathan@metrumsas.com'

export type Profile = {
  id: string
  identificacion?: string | null
  nombre_completo: string | null
  correo: string
  telefono?: string | null
  registro_invima?: string | null
  cargo?: string | null
  rol: UserRole
  foto_url?: string | null
  firma_data_url?: string | null
  bloqueado?: boolean
  motivo_bloqueo?: string | null
  intentos_fallidos?: number
  perfil_completo?: boolean
}

export function isSuperAdmin(user: { correo?: string | null; rol?: string | null } | null | undefined): boolean {
  if (!user) return false
  return String(user.correo || '').trim().toLowerCase() === SUPERADMIN_EMAIL && user.rol === 'ti'
}

export function validateStrongPassword(password: string): string | null {
  if (password.length < 10) return 'La contraseña debe tener al menos 10 caracteres.'
  if (!/[A-Z]/.test(password)) return 'La contraseña debe incluir al menos una letra mayúscula.'
  if (!/[a-z]/.test(password)) return 'La contraseña debe incluir al menos una letra minúscula.'
  if (!/[0-9]/.test(password)) return 'La contraseña debe incluir al menos un número.'
  if (!/[^A-Za-z0-9]/.test(password)) return 'La contraseña debe incluir al menos un carácter especial (ej. * # @ $ !).'
  return null
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'No fue posible completar la operación. Intenta de nuevo.'
}

export async function portalRequest<T>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await requireSupabase().functions.invoke('biomedico-portal', { body })
  if (error) {
    if (error.context instanceof Response) {
      const result: unknown = await error.context.json()
      if (result && typeof result === 'object' && 'error' in result && typeof result.error === 'string') {
        throw new Error(result.error)
      }
    }
    throw error
  }
  if (!data) throw new Error('El servidor no devolvió una respuesta.')
  return data as T
}
