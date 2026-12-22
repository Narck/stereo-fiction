import { gsap } from 'gsap'
import '@fontsource/pinyon-script/latin-400.css'
import './site.css'

const $ = (selector) => document.querySelector(selector)
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const isPortfolio = Boolean($('.catalogue'))
const previous = document.referrer && new URL(document.referrer)
const other = new URL(isPortfolio ? '../' : './portfolio/', location.href)
export const returning =
  performance.getEntriesByType('navigation')[0]?.type === 'back_forward' ||
  (previous &&
    previous.origin === other.origin &&
    previous.pathname.replace(/index\.html$/, '') === other.pathname)

export const showreel = {
  title: 'Showreel',
  file: 'reel-performance.mp4',
  image: 'showreel.jpg',
  type: 'Stereo Fiction · 00:18',
  description: 'Selected performances from the studio.',
}

// Each document paints one half of the same cut. A normal link still
// works for new tabs, downloads and visitors who prefer reduced motion.
const curtain = document.createElement('div')
curtain.className = 'page-curtain'
curtain.ariaHidden = 'true'
document.body.append(curtain)
const direction = isPortfolio ? 1 : -1
let leaving = false
function reveal() {
  leaving = false
  if (reduced.matches) {
    curtain.style.visibility = 'hidden'
    return
  }
  gsap.fromTo(
    curtain,
    { xPercent: 0, visibility: 'visible' },
    {
      xPercent: direction * 110,
      duration: 0.54,
      ease: 'power3.inOut',
      overwrite: true,
      onComplete: () => gsap.set(curtain, { visibility: 'hidden' }),
    },
  )
}
if (returning) reveal()
document.querySelectorAll('a[data-page]').forEach((link) => {
  link.addEventListener('click', (event) => {
    if (
      event.defaultPrevented ||
      event.button ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      reduced.matches
    )
      return
    event.preventDefault()
    if (leaving) return
    leaving = true
    gsap.fromTo(
      curtain,
      { xPercent: direction * 110, visibility: 'visible' },
      {
        xPercent: 0,
        duration: 0.38,
        ease: 'power3.inOut',
        overwrite: true,
        onComplete: () => location.assign(link.href),
      },
    )
  })
})
window.addEventListener('pageshow', (event) => {
  if (event.persisted) reveal()
})

$('#copy-email').onclick = async () => {
  const link = $('#email')
  try {
    await navigator.clipboard.writeText(link.getAttribute('href').slice(7))
    $('#copy-status').textContent = 'Email copied'
  } catch {
    const range = document.createRange()
    range.setStart(link, 0)
    range.setEndBefore(link.querySelector('span'))
    window.getSelection().removeAllRanges()
    window.getSelection().addRange(range)
    $('#copy-status').textContent = 'Email selected. Use Copy to save it.'
  }
}
