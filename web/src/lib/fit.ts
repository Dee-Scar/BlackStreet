/**
 * The desktop screens are designed on a 1440px-wide canvas.
 * On narrower windows (e.g. a 1366px laptop, or a 1920px screen at 150% Windows scaling)
 * the whole page is scaled down proportionally so the layout stays exactly as designed.
 */
const DESIGN_WIDTH = 1440
const MOBILE_MAX = 767 // phones use the dedicated mobile screens at their natural size

export function fitToScreen() {
  const root = document.documentElement
  const apply = () => {
    const w = window.innerWidth
    const z = w <= MOBILE_MAX ? 1 : Math.min(1, w / DESIGN_WIDTH)
    root.style.zoom = z === 1 ? '' : String(z)
    root.style.setProperty('--z', String(z))
  }
  apply()
  window.addEventListener('resize', apply)
}
