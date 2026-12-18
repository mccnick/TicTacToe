const UNLOCK_STORAGE_KEY = 'blankeyy-arcade-unlocked'

// The "free paywall": players decode the leetspeak Loathe lyrics scattered around the site to find the band.
export const UNLOCK_CODE = 'LOATHE'
// Uses the same letter swaps as those lyrics (A→4, B→8, E→3, I→1, L→7, O→0, S→5).
export const UNLOCK_HINT = 'D3C0D3 MY W3851T3'

export function sanitizeCodeInput(value) {
  return value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, UNLOCK_CODE.length)
}

export function isUnlocked() {
  try {
    return window.localStorage.getItem(UNLOCK_STORAGE_KEY) === '1'
  } catch {
    return false
  }
}

export function rememberUnlock() {
  try {
    window.localStorage.setItem(UNLOCK_STORAGE_KEY, '1')
  } catch {
    // Without storage the code is simply asked for again next time.
  }
}
