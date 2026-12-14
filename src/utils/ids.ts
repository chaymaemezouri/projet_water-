export function uid(prefix: string): string {
  const cryptoApi = globalThis.crypto
  if (cryptoApi?.randomUUID) return `${prefix}-${cryptoApi.randomUUID().slice(0, 8)}`
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`
}
