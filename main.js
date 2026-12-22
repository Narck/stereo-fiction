import '@fontsource/anton/latin-400.css'
import '@fontsource-variable/manrope/index.css'
import './style.css'
import './sequence.css'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { projector } from './projector.js'
import logo from './logo.svg?raw'
import films from './films.json'

gsap.registerPlugin(ScrollTrigger)
const $ = (selector) => document.querySelector(selector)
const reduce = matchMedia('(prefers-reduced-motion: reduce)')

const studio = films.length
document.documentElement.style.setProperty('--films', studio)
const player = $('dialog')
const video = $('video')
let index = -1

let opening

const thumbs = films.map((film, i) => {
  const button = document.createElement('button')
  button.ariaLabel = film.title
  const image = new Image()
  image.src = '/' + (film.thumbnail ?? film.image)
  image.alt = ''
  button.append(image)
  button.onclick = () => go(i)
  $('#strip').append(button)
  return button
})

// Keep the full programme in document order. Only fetch the stills as
// their section approaches, regardless of which direction we arrive from.
const near = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue
      const img = entry.target
      if (img.dataset.srcset) img.srcset = img.dataset.srcset
      img.src = img.dataset.src
      near.unobserve(img)
    }
  },
  { rootMargin: '70% 0px' },
)

function still(parent, file, srcset) {
  const img = new Image()
  img.alt = ''
  img.decoding = 'async'
  if (srcset) {
    img.sizes = $('link[imagesizes]').imageSizes
    img.dataset.srcset = srcset
    img.addEventListener('error', () => img.removeAttribute('srcset'), {
      once: true,
    })
  }
  img.dataset.src = '/' + file
  parent.append(img)
  near.observe(img)
}

const chapters = films.map((film, i) => {
  const article = $('#film-template').content.firstElementChild.cloneNode(true)
  const find = (s) => article.querySelector(s)
  const cover = find('.cover')
  const paper = find('.sequence')
  cover.style.background = films[i - 1]?.sequence?.paper ?? '#080708'
  still(find('.layer'), film.image, film.srcset)
  find('.genre').textContent = film.type.split(' · ')[0]
  find('.time').textContent = film.time
  find('.spark path').setAttribute('pathLength', 1)
  const heading = find('h1')
  heading.ariaLabel = film.title
  for (const word of film.title.split(' ')) {
    const line = document.createElement('span')
    line.ariaHidden = 'true'
    for (const letter of word) {
      const glyph = document.createElement('b')
      glyph.textContent = letter
      line.append(glyph)
    }
    heading.append(line)
  }
  find('.watch').onclick = () => play(film)
  find('.process-link').onclick = () => behindScenes(film)
  const cut = film.sequence
  if (cut) {
    paper.style.background = cut.paper
    paper.classList.toggle('long-caption', cut.accent.length > 12)
    find('.back-cut span').textContent = film.title
    find('.back-cut').onclick = () => go(i)
    find('.read-cut').onclick = () => behindScenes(film)
    find('.sequence-title span').textContent = cut.line
    find('.sequence-title em').textContent = cut.accent
    cut.frames.forEach((name, n) => {
      const button = document.createElement('button')
      button.ariaLabel = film.title + ' — production study ' + (n + 1)
      still(button, name + '.webp')
      button.onclick = () => behindScenes(film, cut.chapters[n])
      find('.triptych').append(button)
    })
  } else paper.remove()
  $('#programme').append(article)
  return { article, cover, paper: cut ? paper : null }
})

const draw = projector(
  $('canvas'),
  thumbs.map((t) => t.firstChild),
)
const hero = $('#overture')
const bio = $('#studio')
function go(i) {
  const target = i < 0 ? hero : i === studio ? bio : chapters[i].cover
  target.scrollIntoView({
    block: 'start',
    behavior: reduce.matches ? 'instant' : 'smooth',
  })
}
$('#home').onclick = () => go(-1)
$('#enter').onclick = $('#work').onclick = () => go(0)
$('#about').onclick = () => go(studio)
window.addEventListener('keydown', (e) => {
  if (
    document.querySelector('dialog[open]') ||
    e.ctrlKey ||
    e.metaKey ||
    e.altKey
  )
    return
  if ($('main').inert) {
    if (e.key === 'Escape') opening.progress(1)
    return
  }
  if (e.key === 'ArrowRight') go(Math.min(studio, index + 1))
  if (e.key === 'ArrowLeft') go(Math.max(-1, index - 1))
})

// Native scroll distance is the only playhead. Timelines share the same
// viewport, so an outgoing caption and the next photograph move together.
const track = (trigger, start = 'top bottom', end = 'bottom top') =>
  gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: { trigger, start, end, scrub: true },
  })
gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
  const reel = { position: 0 }
  track(hero, 'top top')
    .to(
      reel,
      { position: 1, duration: 1, onUpdate: () => draw(reel.position) },
      0,
    )
    .to('canvas', { yPercent: 36, scale: 1.55, duration: 1 }, 0)
    .to('.manifesto', { yPercent: 62, duration: 1 }, 0)
    .to('.script', { xPercent: -48, rotate: -13, duration: 0.85 }, 0)
    .to('.display', { xPercent: 36, letterSpacing: '.06em', duration: 0.9 }, 0)
    .to('.manifesto', { opacity: 0, duration: 0.46 }, 0.32)
    .to('#enter', { opacity: 0, duration: 0.19 }, 0)

  chapters.forEach(({ cover, paper }, i) => {
    const get = (s) => cover.querySelector(s)
    const tl = track(cover)
    tl.fromTo(
      get('.layer'),
      { clipPath: 'inset(0% ' + (i ? 16 : 0) + '% 0% ' + (i ? 16 : 0) + '%)' },
      { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.42 },
      0,
    )
      .fromTo(
        get('.layer img'),
        { yPercent: -12, scale: 1.28 },
        { yPercent: 0, scale: 1, duration: 0.52 },
        0,
      )
      .to(
        get('.layer img'),
        { yPercent: 11, scale: 1.23, duration: 0.48 },
        0.52,
      )
      .fromTo(
        get('.feature'),
        { yPercent: 18 },
        { yPercent: -18, duration: 1 },
        0,
      )
      .from(get('.meta'), { opacity: 0, y: 36, duration: 0.21 }, 0.08)
      .from(
        cover.querySelectorAll('h1 b'),
        { yPercent: 115, rotate: 9, stagger: { amount: 0.12 }, duration: 0.22 },
        0.09,
      )
      .from(get('.spark path'), { strokeDashoffset: 1, duration: 0.2 }, 0.24)
      .from(get('.actions'), { y: 54, opacity: 0, duration: 0.18 }, 0.25)
      .to(get('.feature'), { opacity: 0, duration: 0.23 }, 0.57)
    if (!paper) return
    const spread = track(paper)
    const lines = paper.querySelectorAll('.sequence-title > *')
    spread
      .fromTo(
        lines,
        { opacity: 0, yPercent: 65, y: 0 },
        { opacity: 1, yPercent: 0, y: 0, stagger: 0.06, duration: 0.21 },
        0.06,
      )
      .fromTo(lines[0], { xPercent: -16 }, { xPercent: 16, duration: 1 }, 0)
      .fromTo(lines[1], { xPercent: 18 }, { xPercent: -18, duration: 1 }, 0)
    paper.querySelectorAll('.triptych button').forEach((frame, n) => {
      const offset = [38, 16, 55][n]
      spread
        .fromTo(
          frame,
          { yPercent: offset },
          { yPercent: -offset, duration: 1 },
          0,
        )
        .fromTo(
          frame.firstChild,
          { scale: 1.32, yPercent: -10 },
          { scale: 1.22, yPercent: 9, duration: 1 },
          0,
        )
        .fromTo(
          frame,
          { clipPath: 'inset(0% 0% 100% 0%)' },
          { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.25 },
          0.03 + n * 0.045,
        )
    })
  })
  track(bio, 'top bottom', 'top top').from(
    bio.children,
    { opacity: 0, y: 70, stagger: 0.06, duration: 0.45 },
    0,
  )
  return () => draw(0)
})

// Header contrast follows the material under the menu, independently of
// which film is nearest the middle of the viewport.
function locate() {
  const center = innerHeight / 2
  const menu = $('header').getBoundingClientRect().bottom
  let current = -1,
    printed = false
  chapters.forEach(({ article, paper }, i) => {
    if (article.getBoundingClientRect().top <= center) current = i
    if (paper) {
      const rect = paper.getBoundingClientRect()
      if (rect.top <= menu && rect.bottom > menu) {
        printed = true
        $('main').style.setProperty('--stock', paper.style.backgroundColor)
      }
    }
  })
  if (bio.getBoundingClientRect().top <= center) current = studio
  $('main').classList.toggle('printed', printed)
  if (current === index) return
  index = current
  $('main').classList.toggle('landing', index < 0)
  $('#work').ariaCurrent = String(index >= 0 && index < studio)
  $('#about').ariaCurrent = String(index === studio)
  thumbs.forEach((t, i) => (t.ariaCurrent = String(i === index)))
}
ScrollTrigger.create({
  start: 0,
  end: 'max',
  onUpdate: locate,
  onRefresh: locate,
})
gsap.fromTo(
  '#reading',
  { scaleX: 0 },
  {
    scaleX: 1,
    ease: 'none',
    scrollTrigger: { start: 0, end: 'max', scrub: true },
  },
)
document.fonts.ready.then(() => ScrollTrigger.refresh())
async function behindScenes(film, chapter = 0) {
  if (!film) return
  const { openProject } = await import('./process.js')
  if (player.open) player.close()
  openProject(film, play, chapter)
}

function play(film) {
  const link = $('#player .process-link')
  link.hidden = !films.includes(film) || $('#project').open
  link.onclick = () => behindScenes(film)
  $('#film-title').textContent = film.title
  $('#credit').textContent = film.type
  $('.details p').textContent = film.description
  video.src = '/' + film.file
  player.showModal()
  video.play().catch(() => video.focus())
  if (!reduce.matches)
    gsap.fromTo(player, { opacity: 0 }, { opacity: 1, duration: 0.3 })
}
$('.reel').onclick = () =>
  play({
    title: 'Showreel',
    file: 'reel-performance.mp4',
    type: 'Stereo Fiction · 00:18',
    description: 'Selected performances from the studio.',
  })
$('#close').onclick = () => player.close()
player.onclose = () => {
  video.pause()
  video.removeAttribute('src')
  video.load()
}

$('#lockup').innerHTML = logo

// The opening uses the same stills as the strip. No second video download
// competes with the first film if the visitor skips straight to playback.
const frames = thumbs.slice(1, 5).map((button) => {
  const frame = button.firstChild.cloneNode()
  $('#intro').prepend(frame)
  return frame
})
function intro() {
  window.scrollTo({ top: 0, behavior: 'instant' })
  document.documentElement.classList.add('opening')
  $('main').inert = true
  $('#intro').hidden = false
  opening = gsap
    .timeline({
      onComplete() {
        $('#intro').hidden = true
        document.documentElement.classList.remove('opening')
        $('main').inert = false
      },
    })
    .set(frames, { opacity: 0 })
    .set('#intro', { clipPath: 'inset(0% 0 0%)' })
    .fromTo(
      '#progress',
      { scaleX: 0 },
      { scaleX: 1, duration: 1.65, ease: 'power2.inOut' },
      0,
    )
    .fromTo(
      '#eye',
      { scaleY: 0, scaleX: 2, rotate: -24, transformOrigin: '50% 50%' },
      { scale: 1, rotate: 0, duration: 0.55, ease: 'back.out(2)' },
      0,
    )
    .fromTo(
      '#stereo',
      { x: 120, opacity: 0 },
      { x: 0, opacity: 1, duration: 0.6, ease: 'expo.out' },
      0.45,
    )
    .fromTo(
      '#fiction',
      { x: -120, opacity: 0 },
      { x: 0, opacity: 1, duration: 0.6, ease: 'expo.out' },
      0.45,
    )
    .fromTo(
      frames,
      { opacity: 0, scale: 1.12 },
      {
        opacity: 0.44,
        scale: 1,
        duration: 0.32,
        stagger: 0.21,
        repeat: 0,
        ease: 'power2.out',
      },
      0.52,
    )
    .to(frames, { opacity: 0, stagger: 0.21, duration: 0.25 }, 0.84)
    .to('#eye', { scaleY: 0.04, yoyo: true, repeat: 1, duration: 0.09 }, 1.13)
    .fromTo(
      '#lockup',
      { scale: 0.8 },
      { scale: 1, duration: 1.5, ease: 'power2.out' },
      0,
    )
    .to('#lockup', { scale: 1.4, opacity: 0, duration: 0.4 }, 1.48)
    .to(
      '#intro',
      { clipPath: 'inset(50% 0 50%)', duration: 0.66, ease: 'expo.inOut' },
      1.63,
    )
    .fromTo(
      'canvas',
      { scale: 1.16 },
      { scale: 1, duration: 1, ease: 'power3.out' },
      1.72,
    )
    .fromTo(
      ['.manifesto > *', 'header', '#enter'],
      { opacity: 0, y: 35 },
      { opacity: 1, y: 0, duration: 0.54, stagger: 0.07, ease: 'power3.out' },
      1.97,
    )
  if (reduce.matches) opening.progress(1)
}
$('#skip').onclick = () => opening.progress(1)
$('#replay').onclick = intro
intro()
