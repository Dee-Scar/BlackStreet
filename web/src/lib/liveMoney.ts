import { useApp } from '@/store/app'

/** Paystack payout fee (mirrors functions/src/paystack.ts transferFee). */
export const payoutFee = (amount: number) => (amount <= 5000 ? 10 : amount <= 50000 ? 25 : 50)

/**
 * Runs a money-out call with the user's transaction PIN. If they have never set
 * one, the PIN they just typed becomes their PIN first (the server enforces one).
 */
export async function withPin<T>(pin: string, run: (pin: string) => Promise<T>): Promise<T> {
  const { accountApi } = await import('@/lib/api')
  if (!useApp.getState().user.pinSet) {
    await accountApi.setPin({ pin })
    useApp.setState((s) => ({ user: { ...s.user, pinSet: true } }))
  }
  return run(pin)
}

/** Readable message for any thrown backend error. */
export async function liveErr(e: unknown) {
  const { errMsg } = await import('@/lib/api')
  return errMsg(e)
}
