import '@fontsource/anton/latin-400.css'
import '@fontsource-variable/manrope/index.css'
import '@fontsource/bodoni-moda/latin-400.css'
import { openProject } from '../process.js'
import {
  add,
  choose,
  compare,
  enter,
  media,
  print,
  reduce,
} from '../studies.js'
import { videoControls } from '../video-controls.js'
import { dialogMotion } from '../dialog-motion.js'
import films from '../films.json'
import production from '../production.json'
import './portfolio.css'
import { returning, showreel } from '../site.js'
import { gsap } from 'gsap'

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
const player = document.querySelector('#player')
const stage = player.querySelector('.screen')
const storyView = new URLSearchParams(location.search).get('view') === 'story'
function pause(except) {
  stage.querySelectorAll('video,audio').forEach((el) => {
    if (el !== except) el.pause()
  })
}
stage.addEventListener('play', (event) => pause(event.target), true)
const viewer = dialogMotion(
  player,
  { clipPath: 'inset(50% 0)' },
  { clipPath: 'inset(0% 0)' },
  pause,
)
player.querySelector('.dismiss').onclick = viewer.close
player.onclose = () => {
  pause()
  stage.replaceChildren()
  syncSample()
}
project.addEventListener('close', syncSample)

function cover(film) {
  return root + (film.file === '0.mp4' ? 'performance.jpg' : film.image)
}

function behindScenes(film, chapter, variation) {
  stopTrailer()
  openProject(film, play, chapter ?? 'first', storyView ? mountFilm : null)
  syncSample()
  if (!variation) return
  const section = project.querySelector('.part-' + chapter)
  if (project.dataset.design === 'post')
    section.querySelectorAll('.labels button')[variation].click()
  else section.querySelectorAll('.print')[variation].classList.add('featured')
}

// Only replace the notes and media when switching chapters. The film
// keeps its playhead and the full scrollable story stays independent.
function breakdown(parent, chapters) {
  const tabs = add(parent, 'div', 'breakdown-tabs')
  tabs.role = 'group'
  tabs.ariaLabel = 'Production chapters'
  const panel = add(parent, 'section', 'breakdown')
  const buttons = chapters.map((chapter, i) => {
    const button = add(tabs, 'button', '', chapter.title)
    button.onclick = () => {
      if (button.ariaPressed === 'true') return
      buttons.forEach((tab, n) => (tab.ariaPressed = String(i === n)))
      panel.querySelectorAll('audio,video').forEach((el) => el.pause())
      panel.replaceChildren()
      panel.ariaLabel = chapter.title
      add(panel, 'p', 'summary', chapter.notes)
      if (chapter.audio) {
        const audio = add(panel, 'audio')
        audio.controls = true
        audio.preload = 'none'
        const note = add(panel, 'p', 'take-note')
        choose(
          panel,
          chapter.audio.map((take) => take.title),
          (index) => {
            const take = chapter.audio[index]
            const playing = !audio.paused
            const time = audio.currentTime
            audio.src = media(take.file)
            audio.currentTime = time
            note.textContent = take.notes
            if (playing) audio.play().catch(() => {})
          },
        )
      } else if (chapter.clip) {
        const clip = add(panel, 'video')
        clip.muted = clip.loop = true
        videoControls(clip)(
          media(chapter.clip),
          media('tracking.jpg'),
          chapter.title,
        )
      } else if (chapter.comparison) {
        compare(
          panel,
          chapter.comparison.map((file, n) => ({
            file,
            caption: n ? 'Processed' : 'Raw',
          })),
        )
      } else {
        const gallery = add(panel, 'div', 'chapter-images')
        chapter.images.forEach((image) => print(gallery, image))
      }
      enter(panel)
    }
    return button
  })
  buttons[0].click()
}

function mountFilm(parent, film) {
  const portrait = production[film.file]?.design === 'meadow'
  parent.classList.toggle('portrait', portrait)
  const video = add(parent, 'video')
  videoControls(video)(
    root + film.file,
    portrait ? media('portrait.jpg') : cover(film),
    film.title,
  )
  return video
}

function play(film) {
  stopTrailer()
  const item = production[film.file]
  if (storyView && item?.chapters.length) {
    openProject(film, play, undefined, mountFilm)
    syncSample()
    return
  }
  const video = mountFilm(stage, film)
  const details = add(stage, 'div', 'film-details')
  add(details, 'h2', '', film.title).id = 'film-title'
  add(details, 'p', 'summary', film.description)
  add(details, 'p', 'credit-line', item?.roles ?? film.type)
  if (item?.chapters.length) breakdown(details, item.chapters)
  viewer.open()
  player.scrollTop = 0
  syncSample()
  video.controls = true
  video.play().catch(() => {})
}

document.querySelector('.reel').onclick = () => play(showreel)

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
      if (project.open || player.open || document.hidden) return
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
    !player.open &&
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
  button.onclick = () => behindScenes(film, key, variation)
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
  const behind = add(info, 'button', 'process-link', 'Behind the scenes ↗')
  behind.setAttribute('aria-haspopup', 'dialog')
  behind.onclick = () => behindScenes(film)
  const strip = add(info, 'div', 'samples')
  samples.forEach((s) => preview(strip, film, s))
  row.onclick = (event) => {
    if (event.target.closest('.sample, .process-link')) return
    if (event.target.closest('.lead') || !window.getSelection().toString())
      play(film)
  }
}

const main = document.querySelector('main')
const studio = document.querySelector('#studio')
const footer = document.querySelector('#contact')
const links = [...document.querySelectorAll('.site-header nav a')]
function sectionState() {
  const top = footer.getBoundingClientRect().top
  const center = innerHeight / 2
  const current =
    top <= center ? 3 : studio.getBoundingClientRect().top <= center ? 2 : 1
  const printed =
    top <=
    document.querySelector('.site-header nav').getBoundingClientRect().bottom
  main.classList.toggle('printed', printed)
  main.classList.toggle('ending', printed)
  if (links[current].ariaCurrent !== 'true')
    links.forEach((link, i) => (link.ariaCurrent = String(i === current)))
}
window.addEventListener('scroll', sectionState, { passive: true })
window.addEventListener('resize', sectionState)
sectionState()

if (!reduce.matches) {
  gsap
    .timeline({ delay: returning ? 0.22 : 0, defaults: { ease: 'power3.out' } })
    .from(
      '#selected svg',
      { scale: 0, rotation: -100, duration: 0.6, transformOrigin: '50% 50%' },
      0,
    )
    .from('#selected', { opacity: 0, y: 18, duration: 0.45 }, 0)
    .from(
      '.entry:first-child .lead',
      { clipPath: 'inset(0 100% 0 0)', duration: 0.62, clearProps: 'clipPath' },
      0.05,
    )
    .from(
      '.entry:first-child .info > *',
      { opacity: 0, y: 16, stagger: 0.045, duration: 0.42 },
      0.12,
    )
}
