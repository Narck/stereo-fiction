export function setupScrollbar(rail, chapters) {
  const track = rail.querySelector('.rail-track')
  const thumb = track.querySelector('.rail-thumb')
  const stops = chapters.map(() =>
    track.appendChild(document.createElement('span')),
  )
  let extent = 0
  let travel = 0
  let grip = 0

  function sync() {
    const fraction = extent ? Math.max(0, Math.min(1, scrollY / extent)) : 0
    thumb.style.transform = 'translateY(' + travel * fraction + 'px)'
    rail.ariaValueNow = String(Math.round(fraction * 100))
  }

  function measure() {
    const height = document.documentElement.scrollHeight
    extent = Math.max(0, height - innerHeight)
    const length = Math.min(
      track.clientHeight,
      Math.max(44, (track.clientHeight * innerHeight) / height),
    )
    travel = track.clientHeight - length
    thumb.style.height = length + 'px'
    // Mark the center of the handle at each film's actual scroll offset.
    // The horizontal studies occupy more page height than a normal spread.
    chapters.forEach((section, i) => {
      const start = section.getBoundingClientRect().top + scrollY
      const ratio = extent ? Math.min(1, start / extent) : 0
      stops[i].style.top = length / 2 + travel * ratio + 'px'
    })
    sync()
  }

  function seek(event) {
    if (!travel || !rail.hasPointerCapture(event.pointerId)) return
    const y = event.clientY - track.getBoundingClientRect().top - grip
    window.scrollTo({
      top: extent * Math.max(0, Math.min(1, y / travel)),
      behavior: 'instant',
    })
  }

  rail.onpointerdown = (event) => {
    if (event.button !== 0 || !event.isPrimary) return
    const rect = thumb.getBoundingClientRect()
    grip =
      event.clientY >= rect.top && event.clientY <= rect.bottom
        ? event.clientY - rect.top
        : rect.height / 2
    rail.setPointerCapture(event.pointerId)
    rail.classList.add('dragging')
    seek(event)
  }
  rail.onpointermove = seek
  rail.onlostpointercapture = () => rail.classList.remove('dragging')
  rail.onkeydown = (event) => {
    const positions = {
      ArrowUp: scrollY - 48,
      ArrowDown: scrollY + 48,
      PageUp: scrollY - innerHeight * 0.9,
      PageDown: scrollY + innerHeight * 0.9,
      Home: 0,
      End: extent,
    }
    if (!Object.hasOwn(positions, event.key)) return
    event.preventDefault()
    window.scrollTo({ top: positions[event.key], behavior: 'instant' })
  }
  window.addEventListener('scroll', sync, { passive: true })
  window.addEventListener('resize', measure)
  const resize = new ResizeObserver(measure)
  resize.observe(document.querySelector('main'))
  resize.observe(track)
  measure()
}
