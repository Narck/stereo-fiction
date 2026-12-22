export function setupScrollbar(rail, chapters, go) {
  const track = rail.querySelector('.rail-track')
  const thumb = track.querySelector('.rail-thumb')
  const stops = chapters.map(({ title, image }, i) => {
    const stop = document.createElement('button')
    stop.className = 'rail-stop'
    stop.ariaLabel = 'Go to ' + title
    const preview = document.createElement('span')
    preview.className = 'rail-preview'
    const poster = new Image()
    poster.alt = ''
    poster.src = image
    if (image.endsWith('.svg') || image.startsWith('data:image/svg+xml'))
      poster.className = 'wordmark'
    preview.append(poster, title + ' ↗')
    stop.append(preview)
    stop.onclick = () => go(i)
    track.append(stop)
    return stop
  })
  let extent = 0
  let travel = 0
  let grip = 0

  function sync() {
    const fraction = extent ? Math.max(0, Math.min(1, scrollY / extent)) : 0
    thumb.style.transform = 'translateY(' + travel * fraction + 'px)'
    const percent = String(Math.round(fraction * 100))
    if (thumb.ariaValueNow !== percent) thumb.ariaValueNow = percent
  }

  function measure() {
    const height = document.documentElement.scrollHeight
    const trackHeight = track.clientHeight
    const starts = chapters.map(
      ({ section }) => section.getBoundingClientRect().top + scrollY,
    )
    extent = Math.max(0, height - innerHeight)
    const length = Math.min(
      trackHeight,
      Math.max(44, (trackHeight * innerHeight) / height),
    )
    travel = trackHeight - length
    thumb.style.height = length + 'px'
    // Mark the center of the handle at each film's actual scroll offset.
    // The horizontal studies occupy more page height than a normal spread.
    starts.forEach((start, i) => {
      const ratio = extent ? Math.min(1, start / extent) : 0
      const y = length / 2 + travel * ratio
      stops[i].style.top = y + 'px'
      stops[i].style.setProperty(
        '--shift',
        Math.max(85 - y, Math.min(0, trackHeight - y - 85)) + 'px',
      )
      stops[i].style.height =
        Math.min(30, Math.max(10, trackHeight * 0.045)) + 'px'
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
    if (
      event.button !== 0 ||
      !event.isPrimary ||
      event.target.closest('.rail-stop')
    )
      return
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
  thumb.onkeydown = (event) => {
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
