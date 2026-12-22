// Build a single contact sheet from the images already decoded for the strip.
// Each ribbon samples a moving window on this sheet, including the perforations.
export function projector(canvas, images) {
  const ctx = canvas.getContext('2d', { alpha: false })
  const stock = document.createElement('canvas')
  const frame = 480
  const loop = images.length * frame
  // Leave room to sample across the join without clipping the last slice.
  stock.width = loop + frame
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
        if (i === 0) ink.drawImage(img, loop + 6, 39, frame - 12, 264)
        render()
      })
      .catch(() => {}),
  )

  let w,
    h,
    lanes,
    clock = 0
  // Use the untransformed layout so skipping or replaying the intro cannot
  // change the framing. Leave space for the second row of navigation.
  function phoneLanes() {
    const hero = canvas.parentElement
    const nav = document.querySelector('header nav')
    const title = hero.querySelector('.manifesto')
    const enter = hero.querySelector('#enter')
    const unit = h / hero.offsetHeight
    function lane(start, end) {
      const gap = Math.max(0, (end - start) * unit)
      return {
        center: ((start + end) * unit) / 2,
        thickness: Math.min(gap * 0.72, w * 0.46),
        bend: Math.min(gap * 0.12, w * 0.085),
      }
    }
    return {
      top: lane(
        nav.offsetParent.offsetTop + nav.offsetTop + nav.offsetHeight,
        title.offsetTop,
      ),
      bottom: lane(title.offsetTop + title.offsetHeight, enter.offsetTop),
    }
  }
  function ribbon(side) {
    const lane = side < 0 ? lanes?.top : lanes?.bottom
    const amplitude = lane?.bend ?? h * (w < h ? 0.085 : 0.13)
    const thickness = lane?.thickness ?? Math.min(h * 0.32, w * 0.45)
    const phase = clock * 0.18 + (side === 1 ? 2.4 : 0) - (lane ? 0.55 : 0)
    // On tall screens, bring the second portrait in from the outer edge.
    const inset = Math.max(0, thickness / w - 0.38) * 2.5
    const start = lane
      ? frame * ((side === 1 ? 2 : 0) + inset)
      : side === 1
        ? 850
        : 0
    // Project the curved edges separately. Changes in apparent height and
    // transport speed give the near turns more weight than the distant ones.
    const stride = Math.max(2, Math.ceil(w / 360))
    let source = loop * 2 + ((clock * side * 36) % loop) + start
    for (let x = 0; x < w; x += stride) {
      const u = x / w
      const angle = u * 4.3 + phase
      const depth = lane
        ? 0.86 + 0.13 * Math.cos(angle + 0.8)
        : 0.72 + 0.27 * Math.cos(angle + 0.8)
      const height = thickness * depth
      const bend = amplitude * Math.sin(angle)
      const center = lane
        ? lane.center + side * bend
        : h * 0.5 + side * (h * 0.376 + bend)
      const slope = ((side * amplitude * 4.3) / w) * Math.cos(angle)
      const sample = (stride * stock.height) / height
      ctx.setTransform(1, slope, 0, 1, x, center - height * 0.5)
      ctx.drawImage(
        stock,
        source % loop,
        0,
        sample + 0.5,
        stock.height,
        0,
        0,
        stride + 0.8,
        height,
      )
      ctx.fillStyle = '#060507'
      ctx.globalAlpha = (lane ? 0.68 : 0.82) - 0.59 * depth
      ctx.fillRect(0, 0, stride + 0.5, height)
      const light = Math.pow(Math.max(0, Math.cos(angle * 2.7)), 12)
      if (light > 0.008) {
        ctx.fillStyle = '#ffebd1'
        ctx.globalAlpha = 0.24 * light
        ctx.fillRect(0, 0, stride + 0.3, height)
      }
      ctx.fillStyle = '#fff4e1'
      ctx.globalAlpha = 0.18 + light * 0.6
      ctx.fillRect(0, 0, stride + 1, 1.4)
      ctx.fillRect(0, height - 1, stride + 1, 1)
      ctx.globalAlpha = 1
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
    const width = Math.round(innerWidth * ratio)
    const height = Math.round(innerHeight * ratio)
    const phone = innerWidth <= 600 && width < height
    if (w !== width || h !== height) {
      w = canvas.width = width
      h = canvas.height = height
    } else if (!phone && !lanes) return
    lanes = phone ? phoneLanes() : null
    render()
  }

  window.addEventListener('resize', resize)
  document.fonts.ready.then(resize)
  resize()
  return (progress) => {
    clock = 12 * progress
    render()
  }
}
