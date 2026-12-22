import { gsap } from 'gsap'
import { dialogMotion } from './dialog-motion.js'
import production from './production.json'
import { add, grid, reduce } from './studies.js'
import { designs } from './editions.js'
import './process.css'
import './editions.css'

const project = document.querySelector('#project')
const find = (s) => project.querySelector(s)
const material = find('.material')
const tabs = find('.chapters')

function pauseStudies(except) {
  material.querySelectorAll('audio,video').forEach((item) => {
    if (item !== except) item.pause()
  })
}
material.addEventListener('play', (e) => pauseStudies(e.target), true)
// The dialog scrolls independently of the film gallery. Read only its own
// scroll position and keep the chapter controls outside animated elements.
function bindMotion(section, design) {
  if (reduce.matches) return null
  const tl = gsap.timeline({
    paused: true,
    defaults: { ease: 'none', duration: 1 },
  })
  const paths = {
    record: ['.sleeve,.contact-sheet .print', -5, 0],
    board: ['.panels,.stills .print', 3, -3],
    arena: ['.ring .print,.lineup', 6, 0],
    prism: ['.portraits,.stills .print', -3, 0],
    post: ['.stack,.cards .print', 4, 4],
    meadow: ['.world', 0, 0],
  }
  const [selector, x, turn] = paths[design] ?? ['.print', 0, 0]
  section.querySelectorAll(selector).forEach((node, i) => {
    const side = i % 2 ? -1 : 1
    const tilt = Number(gsap.getProperty(node, 'rotation'))
    tl.fromTo(
      node,
      { xPercent: side * x, yPercent: 6, rotation: tilt + side * turn },
      { xPercent: -side * x, yPercent: -6, rotation: tilt - side * turn },
      0,
    )
  })
  const title = section.querySelector('h3')
  if (title) tl.fromTo(title, { yPercent: 25 }, { yPercent: -25 }, 0)
  return tl
}
let motions = []
let studyResize
const story = dialogMotion(
  project,
  { clipPath: 'inset(0 0 100%)' },
  { clipPath: 'inset(0 0 0%)' },
  pauseStudies,
)
find('.dismiss').onclick = story.close
project.onclose = () => {
  pauseStudies()
  motions.forEach((t) => t?.kill())
  motions = []
  project.onscroll = null
  studyResize?.disconnect()
  project
    .querySelectorAll('.screening')
    .forEach((button) => (button.onclick = null))
  material.replaceChildren()
  tabs.replaceChildren()
}

export function openProject(film, play, chapter, mountFilm) {
  const entry = production[film.file] ?? { chapters: [] }
  const { design, chapters } = entry
  project.dataset.design = design ?? 'default'
  find('#project-title').textContent = film.title
  find('.byline').textContent = film.type + '  /  ' + film.time
  find('.synopsis').textContent = film.description
  find('.roles').textContent = entry.roles ?? ''
  tabs.replaceChildren()
  material.replaceChildren()
  // Keep the original chapter keys for links from the main gallery even
  // when a story opens on a later stage of production.
  const order = design === 'board' ? [1, 0, 2] : chapters.map((_, i) => i)
  const sections = new Map()
  function jump(key, instant = false) {
    const target = sections.get(key)
    if (!target) return
    const top = target.offsetTop - find('.project-top').offsetHeight
    project.scrollTo({
      top,
      behavior: instant || reduce.matches ? 'instant' : 'smooth',
    })
  }
  // Keep the first study first in its own container. Several editions use
  // that position for a full-height composition and a custom title treatment.
  let studies = material
  let video
  if (mountFilm) {
    const opening = add(material, 'section', 'film-opening')
    video = mountFilm(opening, film)
    if (chapter !== undefined) video.preload = 'none'
    const intro = add(opening, 'div', 'film-intro')
    add(intro, 'p', 'eyebrow', film.type + ' / ' + film.time)
    add(intro, 'p', 'notes', film.description)
    add(
      intro,
      'button',
      'next-study',
      chapters[order[0]].title + ' ↓',
    ).onclick = () => jump(order[0])
    studies = add(material, 'div')
  }
  function watch() {
    if (!video) {
      pauseStudies()
      return play(film)
    }
    pauseStudies(video)
    project.scrollTo({
      top: 0,
      behavior: reduce.matches ? 'instant' : 'smooth',
    })
    video.controls = true
    video.play().catch(() => {})
  }
  project
    .querySelectorAll('.screening')
    .forEach((button) => (button.onclick = watch))
  for (const key of order) {
    const data = chapters[key]
    const section = add(studies, 'section', 'study part-' + key)
    section.ariaLabel = data.title
    sections.set(key, section)
    const tab = add(tabs, 'button', '', data.title)
    tab.onclick = () => jump(key)
    const render = designs[design]?.[key]
    if (render) render(section, data, jump)
    else {
      add(section, 'h3', '', data.title)
      grid(section, data.images)
    }
    add(section, 'p', 'notes', data.notes)
  }
  story.open()
  project.scrollTop = 0
  motions = order.map((key) => bindMotion(sections.get(key), design))
  let current
  let bounds, height
  // Images and web fonts can settle after the dialog opens. Remeasure
  // when that happens, before the next scroll through the studies.
  function measure() {
    height = project.clientHeight
    bounds = order.map((key) => {
      const section = sections.get(key)
      return { top: section.offsetTop, span: section.offsetHeight + height }
    })
    update()
  }
  function update() {
    const y = project.scrollTop
    const anchor = y + height * 0.42
    let visible = video ? -1 : 0
    bounds.forEach(({ top, span }, i) => {
      if (top <= anchor) visible = i
      if (motions[i]) {
        motions[i].progress(gsap.utils.clamp(0, 1, (y + height - top) / span))
      }
    })
    if (visible === current) return
    if (current === -1 && visible >= 0) video.pause()
    current = visible
    if (visible === -1) tabs.scrollLeft = 0
    Array.from(tabs.children).forEach((tab, i) =>
      tab.setAttribute('aria-pressed', String(i === visible)),
    )
    const button = tabs.children[visible]
    if (button)
      tabs.scrollLeft =
        button.offsetLeft -
        tabs.offsetLeft -
        (tabs.clientWidth - button.offsetWidth) / 2
  }
  project.onscroll = update
  studyResize = new ResizeObserver(measure)
  studyResize.observe(project)
  sections.forEach((section) => studyResize.observe(section))
  if (video) studyResize.observe(video.closest('.film-opening'))
  jump(chapter === 'first' && video ? order[0] : chapter, true)
  measure()
  if (video && chapter === undefined) watch()
}
