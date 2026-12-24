// Why a cashier's shift did not start by itself.
export const START_BLOCKED = {
  noTill:
    'This computer has not been set up yet. Ask a manager or supervisor to sign in on it and set it up.',
  notATill: 'This computer is not a till. Sign in on a computer at your till.',
} as const;
