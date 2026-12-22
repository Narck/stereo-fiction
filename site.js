import '@fontsource/pinyon-script/latin-400.css'
import './site.css'

const $ = (selector) => document.querySelector(selector)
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

// Keep the chosen review link when visiting Home and coming back.
if (!isPortfolio && returning && previous && previous.origin === other.origin) {
  const view = previous.searchParams.get('view')
  if (view === 'story' || view === 'compact') {
    other.searchParams.set('view', view)
    $('a[data-page]').href = other.href
  }
}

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
