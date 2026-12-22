import { gsap } from 'gsap'

// Keep the native dialog in the top layer until its opening tween reaches
// zero. Reversing the same tween also handles Escape halfway through entry.
export function dialogMotion(dialog, from, to, pause = () => {}) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let tween
  let closing

  function open() {
    if (dialog.open) return
    dialog.showModal()
    tween = gsap.fromTo(dialog, from, {
      ...to,
      duration: 0.52,
      ease: 'power3.inOut',
      paused: true,
    })
    if (reduced.matches) tween.progress(1)
    else tween.play()
  }

  function close() {
    if (closing) return closing
    if (!dialog.open) return
    pause()
    if (reduced.matches || !tween.progress()) {
      dialog.close()
      return
    }
    dialog.dataset.closing = ''
    closing = new Promise((resolve) => {
      tween.eventCallback('onReverseComplete', () => {
        dialog.close()
        delete dialog.dataset.closing
        closing = null
        resolve()
      })
      tween.reverse()
    })
    return closing
  }

  dialog.addEventListener('cancel', (event) => {
    event.preventDefault()
    close()
  })
  return { open, close }
}
