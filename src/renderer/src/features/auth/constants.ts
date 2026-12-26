// Values match the role codes the API puts in the token.
export enum UserRole {
  Cashier = 'CASHIER',
  Supervisor = 'SUPERVISOR',
  Manager = 'MANAGER',
  Owner = 'OWNER',
  Dispatch = 'DISPATCH',
  Accounting = 'ACCOUNTING',
  Admin = 'ADMIN',
}

export enum AuthScheme {
  Bearer = 'Bearer',
}
