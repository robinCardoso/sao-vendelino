export type UserRole = 'presidente' | 'tesoureiro' | 'conselho'

export const permissions = {
  presidente: {
    viewAll: true,
    createTransaction: true,
    approveTransaction: true,
    createTransfer: true,
    approveTransfer: true,
    manageAccounts: true,
    viewReports: true,
    manageUsers: true,
    manageSettings: true,
  },
  tesoureiro: {
    viewAll: true,
    createTransaction: true,
    approveTransaction: true,
    createTransfer: true,
    approveTransfer: true,
    manageAccounts: true,
    viewReports: true,
    manageUsers: false,
    manageSettings: true,
  },
  conselho: {
    viewAll: false,
    createTransaction: false,
    approveTransaction: true,
    createTransfer: false,
    approveTransfer: true,
    manageAccounts: false,
    viewReports: true,
    manageUsers: false,
    manageSettings: false,
  },
} as const

export function hasPermission(
  role: UserRole,
  permission: keyof typeof permissions.presidente
): boolean {
  return permissions[role]?.[permission] ?? false
}

