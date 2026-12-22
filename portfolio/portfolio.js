import '@fontsource/anton/latin-400.css'
import '@fontsource-variable/manrope/index.css'
import '@fontsource/bodoni-moda/latin-400.css'
import '../process.css'
import '../editions.css'
import { designs } from '../editions.js'
import { add, media, enter, reduce } from '../studies.js'
import { videoControls } from '../video-controls.js'
import { dialogMotion } from '../dialog-motion.js'
import films from '../films.json'
import production from '../production.json'
import './portfolio.css'

// Each pair points to a production chapter and, where needed, a specific
// variation inside it. The order here is independent of the home page.
const selection = [
  [
    'rose64-final.mp4',
    ['World design', 'map', 0],
    ['Motion tracking', 'tracking', 1],
  ],
  ['0.mp4', ['Casting Roxy', 'roxy', 1], ['Camera staging', 'shots', 2]],
  [
    '4.mp4',
    ['Vintage cartoon', 'vintage', 0],
    ['Puppet study', 'puppet', 0, 2],
  ],
  [
    '3.mp4',
    ['Wardrobe and styling', 'ivory', 0],
    ['Glass and light studies', 'chain', 1],
  ],
  [
    '2.mp4',
    ['Aspen’s introduction', 'aspen', 0],
    ['Vesper’s introduction', 'vesper', 0, 1],
  ],
  [
    '1.mp4',
    ['Character reference', 'p1', 0],
    ['Costume adaptation', 'p0', 0, 1],
  ],
]
const root = document.documentElement.dataset.mediaRoot
const catalogue = document.querySelector('.catalogue')
const project = document.querySelector('#project')
const tabs = project.querySelector('.chapters')
const material = project.querySelector('.material')
const title = project.querySelector('h2')
const pause = () =>
  material.querySelectorAll('video,audio').forEach((el) => el.pause())
const viewer = dialogMotion(
  project,
  { opacity: 0, y: 24 },
  { opacity: 1, y: 0 },
  pause,
)
project.querySelector('.dismiss').onclick = viewer.close
project.onclick = (event) => {
  if (event.target === project) viewer.close()
}
project.onclose = () => {
  pause()
  material.replaceChildren()
  tabs.replaceChildren()
  syncSample()
}

function cover(film) {
  return root + (film.file === '0.mp4' ? 'performance.jpg' : film.image)
}

function screen(film, item) {
  const stage = add(material, 'div', 'screen')
  const player = add(stage, 'video')
  const poster = item.design === 'meadow' ? media('portrait.jpg') : cover(film)
  videoControls(player)(root + film.file, poster, film.title)
  add(stage, 'p', 'summary', film.description)
  add(stage, 'p', 'credit-line', item.roles)
  // Keep the first play in the initiating click so mobile browsers can
  // start with sound. The custom control remains available if play fails.
  player.controls = true
  player.play().catch(() => {})
}

function open(film, chapter = -1, variation = 0) {
  const item = production[film.file]
  title.textContent = film.title
  project.dataset.design = item.design
  function show(key, choice = 0) {
    pause()
    material.replaceChildren()
    project.scrollTop = 0
    const active = tabs.children[key + 1]
    Array.from(tabs.children).forEach(
      (button) => (button.ariaPressed = String(button === active)),
    )
    active.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    if (key < 0) return screen(film, item)
    const data = item.chapters[key]
    const study = add(material, 'section', 'study part-' + key)
    designs[item.design][key](study, data, show)
    add(study, 'p', 'notes', data.notes)
    if (item.design === 'post' && choice)
      study.querySelectorAll('.labels button')[choice].click()
    if (choice && key === 0 && ['arena', 'board'].includes(item.design)) {
      const selected = study.querySelectorAll('.print')[choice]
      selected.classList.add('featured')
    }
    enter(study)
  }
  const labels = ['▶ Watch film', ...item.chapters.map((c) => c.title)]
  labels.forEach((text, i) => {
    const tab = add(tabs, 'button', '', text)
    tab.onclick = () => show(i - 1)
  })
  stopTrailer()
  viewer.open()
  syncSample()
  show(chapter, variation)
}

let sample
let stopTrailer = () => {}
// Wait for a deliberate hover and fetch only a four-second silent cut.
// The full-size film stays unloaded until the visitor chooses to watch.
function trailer(row, frame, file) {
  let timer, clip
  function clear() {
    clearTimeout(timer)
    if (!clip) return
    clip.pause()
    clip.remove()
    clip = null
  }
  row.onpointerenter = (event) => {
    if (
      event.pointerType !== 'mouse' ||
      reduce.matches ||
      navigator.connection?.saveData
    )
      return
    stopTrailer()
    stopTrailer = clear
    timer = setTimeout(() => {
      if (project.open || document.hidden) return
      clip = add(frame, 'video')
      clip.muted = clip.playsInline = clip.loop = true
      clip.src = root + 'clips/' + file
      clip.onplaying = () => clip?.classList.add('rolling')
      clip.play().catch(clear)
    }, 240)
  }
  row.onpointerleave = clear
}
let inView = false
function syncSample() {
  if (!sample) return
  if (
    inView &&
    !project.open &&
    !document.hidden &&
    !reduce.matches &&
    !navigator.connection?.saveData
  ) {
    sample.play().catch(() => {})
  } else sample.pause()
}
document.addEventListener('visibilitychange', syncSample)
reduce.addEventListener('change', syncSample)

function preview(parent, film, [label, name, key, variation]) {
  const button = add(parent, 'button', 'sample')
  button.setAttribute('aria-haspopup', 'dialog')
  const poster = media(name + '.jpg')
  if (name === 'tracking') {
    sample = add(button, 'video')
    sample.muted = sample.loop = sample.playsInline = true
    sample.preload = 'none'
    sample.poster = poster
    sample.src = media('track.mp4')
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting
      syncSample()
    }).observe(sample)
  } else {
    const image = add(button, 'img')
    image.alt = ''
    image.loading = 'lazy'
    image.src = poster
  }
  add(button, 'span', '', label)
  button.onclick = () => open(film, key, variation)
}

for (const [file, ...samples] of selection) {
  const film = films.find((f) => f.file === file)
  const item = production[file]
  const row = add(catalogue, 'article', 'entry')
  if (item.design === 'meadow') row.classList.add('meadow')
  const lead = add(row, 'div', 'lead')
  add(lead, 'h2', '', film.title)
  const frame = add(lead, 'button', 'poster')
  frame.ariaLabel = 'Watch ' + film.title
  frame.setAttribute('aria-haspopup', 'dialog')
  const image = add(frame, 'img')
  image.alt = ''
  image.loading = catalogue.children.length === 1 ? 'eager' : 'lazy'
  image.src = cover(film)
  if (item.design !== 'meadow') trailer(row, frame, file)
  add(frame, 'span', 'play')
  const info = add(row, 'div', 'info')
  const meta = add(info, 'div', 'film-meta', film.type)
  add(meta, 'span', '', film.time)
  add(info, 'p', 'summary', film.description)
  add(info, 'p', 'credit-line', item.roles)
  const strip = add(info, 'div', 'samples')
  samples.forEach((s) => preview(strip, film, s))
  row.onclick = (event) => {
    if (event.target.closest('.sample')) return
    if (event.target.closest('.lead') || !window.getSelection().toString())
      open(film)
  }
}
