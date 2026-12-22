import { gsap } from 'gsap'

// Build a single contact sheet from the images already decoded for the strip.
// Each ribbon samples a moving window on this sheet, including the perforations.
export function projector(canvas, images, reduce) {
  const ctx = canvas.getContext('2d', { alpha: false })
  const stock = document.createElement('canvas')
  const frame = 480
  stock.width = images.length * frame
  stock.height = 342
  const ink = stock.getContext('2d')
  ink.fillStyle = '#211f20'
  ink.fillRect(0, 0, stock.width, stock.height)
  for (let x = 0; x < stock.width; x += 48) {
    ink.fillStyle = '#070607'
    for (const y of [8, 311]) {
      ink.beginPath()
      ink.roundRect(x + 8, y, 30, 22, 4)
      ink.fill()
    }
  }
  images.forEach((img, i) =>
    img
      .decode()
      .then(() => {
        ink.drawImage(img, i * frame + 6, 39, frame - 12, 264)
        render()
      })
      .catch(() => {}),
  )

  let w,
    h,
    clock = 0,
    previous = 0,
    playing = false
  const cursor = { x: 0, y: 0 }
  function ribbon(side) {
    const mobile = w < h
    const amplitude = h * (mobile ? 0.085 : 0.13)
    const thickness = Math.min(h * 0.32, w * 0.45)
    const phase = clock * 0.18 + (side === 1 ? 2.4 : 0)
    // Project the curved edges separately. Changes in apparent height and
    // transport speed give the near turns more weight than the distant ones.
    const stride = Math.max(2, Math.round(w / 760))
    let source =
      stock.width * 2 +
      ((clock * side * 36) % stock.width) +
      (side === 1 ? 850 : 0)
    for (let x = 0; x < w; x += stride) {
      const u = x / w
      const angle = u * 4.3 + phase
      const depth = 0.72 + 0.27 * Math.cos(angle + 0.8)
      const height = thickness * depth
      const bend = amplitude * Math.sin(angle) + cursor.y * h * 0.035
      const center = h * 0.5 + side * (h * 0.376 + bend)
      const slope = ((side * amplitude * 4.3) / w) * Math.cos(angle)
      const sample = (stride * stock.height) / height
      ctx.setTransform(1, slope, 0, 1, x, center - height * 0.5)
      ctx.drawImage(
        stock,
        source % stock.width,
        0,
        sample + 0.5,
        stock.height,
        0,
        0,
        stride + 0.8,
        height,
      )
      ctx.fillStyle = 'rgba(6,5,7,' + (0.82 - 0.59 * depth) + ')'
      ctx.fillRect(0, 0, stride + 0.5, height)
      const light = Math.pow(Math.max(0, Math.cos(angle * 2.7 + cursor.x)), 12)
      ctx.fillStyle = 'rgba(255,235,209,' + 0.24 * light + ')'
      ctx.fillRect(0, 0, stride + 0.3, height)
      ctx.fillStyle = 'rgba(255,244,225,' + (0.18 + light * 0.6) + ')'
      ctx.fillRect(0, 0, stride + 1, 1.4)
      ctx.fillRect(0, height - 1, stride + 1, 1)
      source += sample
    }
    ctx.resetTransform()
  }
  function render() {
    if (!w) return
    ctx.fillStyle = '#090809'
    ctx.fillRect(0, 0, w, h)
    ribbon(-1)
    ribbon(1)
  }
  function resize() {
    const ratio = Math.min(devicePixelRatio, 1.6, 2000 / innerWidth)
    w = canvas.width = Math.round(innerWidth * ratio)
    h = canvas.height = Math.round(innerHeight * ratio)
    render()
  }
  function tick(time) {
    if (
      time - previous < 1 / 30 ||
      document.hidden ||
      document.querySelector('dialog[open]')
    )
      return
    clock += Math.min(0.06, time - previous)
    previous = time
    render()
  }
  window.addEventListener('pointermove', (e) => {
    if (playing && !reduce.matches)
      gsap.to(cursor, {
        x: e.clientX / innerWidth - 0.5,
        y: e.clientY / innerHeight - 0.5,
        duration: 1,
        overwrite: true,
      })
  })
  window.addEventListener('resize', resize)
  resize()
  return (enabled) => {
    playing = enabled
    if (enabled && !reduce.matches) gsap.ticker.add(tick)
    else gsap.ticker.remove(tick)
  }
}
