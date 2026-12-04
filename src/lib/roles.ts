export type UserRole = 'ti' | 'operativa'

export const roleLabels: Record<UserRole, string> = {
  ti: 'TI (Administrador)',
  operativa: 'Operativa (Ingeniería Biomédica)',
}

export const isUserRole = (value: unknown): value is UserRole =>
  typeof value === 'string' && Object.hasOwn(roleLabels, value)
