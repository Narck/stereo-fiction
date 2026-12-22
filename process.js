import { gsap } from 'gsap'
import production from './production.json'
import './process.css'

const project = document.querySelector('#project')
const still = document.querySelector('#still')
const find = (selector) => project.querySelector(selector)
const material = find('.material')
const tabs = find('.chapters')
const media = (file) => '/process/' + file

function add(parent, tag, text) {
  const node = document.createElement(tag)
  if (text) node.textContent = text
  parent.append(node)
  return node
}

function pauseStudies(except) {
  material.querySelectorAll('audio,video').forEach((item) => {
    if (item !== except) item.pause()
  })
}

// Play events don't bubble. Capture them so a new mix always stops the previous take.
material.addEventListener('play', (event) => pauseStudies(event.target), true)
find('.dismiss').onclick = () => project.close()
project.onclose = () => {
  pauseStudies()
  material.replaceChildren()
}
still.querySelector('button').onclick = () => still.close()
still.querySelector('img').onclick = () => still.close()

function gallery(images) {
  const grid = add(material, 'div')
  grid.className = 'stills'
  for (const { file, caption } of images) {
    const button = add(grid, 'button')
    const img = add(button, 'img')
    img.loading = 'lazy'
    img.alt = ''
    img.src = media(file)
    add(button, 'span', caption)
    button.onclick = () => {
      const large = still.querySelector('img')
      large.alt = caption
      large.src = img.src
      still.querySelector('#caption').textContent = caption
      still.showModal()
    }
  }
}

function compare(files) {
  const box = add(material, 'div')
  box.className = 'compare'
  files.forEach((file, i) => {
    const image = add(box, 'img')
    image.alt = i ? 'After grading' : 'Original shot'
    image.src = media(file)
  })
  add(box, 'span', 'Raw')
  add(box, 'span', 'Processed')
  const slider = add(box, 'input')
  slider.type = 'range'
  slider.ariaLabel = 'Compare raw and processed frames'
  slider.oninput = () => box.style.setProperty('--split', slider.value + '%')
}

function showChapter(chapter, index) {
  pauseStudies()
  material.replaceChildren()
  Array.from(tabs.children).forEach((tab, i) =>
    tab.setAttribute('aria-pressed', String(i === index)),
  )
  if (chapter.images.length) gallery(chapter.images)
  add(material, 'p', chapter.notes)
  chapter.audio?.forEach(({ file, title, notes }, i) => {
    const take = add(material, 'article')
    add(take, 'h3', '0' + (i + 1) + ' / ' + title)
    add(take, 'p', notes)
    const audio = add(take, 'audio')
    audio.ariaLabel = title
    audio.controls = true
    audio.preload = 'none'
    audio.src = media(file)
  })
  if (chapter.clip) {
    const video = add(material, 'video')
    video.playsInline = video.muted = video.loop = video.controls = true
    video.preload = 'metadata'
    video.src = media(chapter.clip)
  }
  if (chapter.comparison) compare(chapter.comparison)
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
    gsap.fromTo(
      material,
      { opacity: 0, y: 12 },
      { opacity: 1, y: 0, duration: 0.32, overwrite: true },
    )
}

export function openProject(film, play, chapter = 0) {
  const entry = production[film.file]
  find('#project-title').textContent = film.title
  find('.byline span').textContent = film.type
  find('time').textContent = film.time
  find('.synopsis').textContent = film.description
  find('.roles').textContent = entry?.roles ?? ''
  find('.poster img').src =
    film.file === 'rose64-final.mp4' ? media('portrait.jpg') : '/' + film.image
  find('.poster').onclick = () => {
    pauseStudies()
    play(film)
  }
  tabs.replaceChildren()
  material.replaceChildren()
  entry?.chapters.forEach((chapter, i) => {
    const tab = add(tabs, 'button', chapter.title)
    tab.onclick = () => showChapter(chapter, i)
  })
  project.showModal()
  project.scrollTop = 0
  tabs.children[chapter]?.click()
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
    gsap.fromTo(
      project,
      { clipPath: 'inset(0 0 100%)' },
      {
        clipPath: 'inset(0 0 0%)',
        duration: 0.52,
        ease: 'power3.inOut',
        overwrite: true,
      },
    )
}
