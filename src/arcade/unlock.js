// The "free paywall": players decode the leetspeak Loathe lyrics scattered around the site to find the band.
export const UNLOCK_CODE = 'LOATHE'
// The second line uses the same letter swaps as those lyrics (A→4, B→8, E→3, I→1, L→7, O→0, S→5).
export const UNLOCK_HINT = 'How well do you know Nick?\nD3C0D3 MY W3851T3 =)'

export function sanitizeCodeInput(value) {
  return value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, UNLOCK_CODE.length)
}
