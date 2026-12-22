import './video-controls.css'

// Keep timeline, volume, captions and fullscreen in the browser's player.
// The center control follows media events, including pauses from native controls.
export function videoControls(video) {
  const box = document.createElement('div')
  box.className = 'video-frame'
  video.replaceWith(box)
  const button = document.createElement('button')
  button.className = 'big-play'
  const status = document.createElement('span')
  status.className = 'video-status'
  status.role = 'status'
  box.append(video, button, status)
  let title
  let timer
  function state(mode) {
    clearTimeout(timer)
    box.dataset.state = mode
    button.hidden = mode === 'playing'
    const retry = mode === 'error'
    const loading = mode === 'loading'
    button.ariaLabel = (retry ? 'Retry ' : loading ? 'Pause ' : 'Play ') + title
    status.textContent = retry
      ? 'Playback failed. Try again.'
      : loading
        ? 'Loading…'
        : ''
  }
  function wait() {
    clearTimeout(timer)
    timer = setTimeout(() => {
      if (!video.paused) state('loading')
    }, 350)
  }
  button.onclick = () => {
    if (!video.paused && !video.error) {
      video.pause()
      return
    }
    if (video.error) video.load()
    video.controls = true
    video.play().catch((error) => {
      if (error.name !== 'AbortError') state('error')
    })
  }
  video.addEventListener('play', wait)
  video.addEventListener('waiting', wait)
  video.addEventListener('playing', () => state('playing'))
  video.addEventListener('pause', () => state(video.error ? 'error' : 'paused'))
  video.addEventListener('ended', () => state('paused'))
  video.addEventListener('error', () => state('error'))
  return (src, poster, name) => {
    title = name
    video.ariaLabel = title
    video.controls = false
    video.playsInline = true
    video.preload = 'metadata'
    video.poster = poster
    video.src = src
    state('paused')
  }
}
