import { requireSupabase } from './supabase'
import type { UserRole } from './roles'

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
