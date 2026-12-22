import '@fontsource/anton/latin-400.css'
import '@fontsource-variable/manrope/index.css'
import './style.css'
import './sequence.css'
import { gsap } from 'gsap'
import { Observer } from 'gsap/Observer'
import logo from './logo.svg?raw'
import films from './films.json'

gsap.registerPlugin(Observer)
const $ = (selector) => document.querySelector(selector)
const reduce = matchMedia('(prefers-reduced-motion: reduce)')
const number = (n) => String(n).padStart(2, '0')
const studio = films.length
document.documentElement.style.setProperty('--films', studio)
const player = $('dialog')
const video = $('video')
let index = 0
let transition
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
$('#total').textContent = number(studio)

function screen(i) {
  const layer = document.createElement('div')
  layer.className = 'layer'
  const img = new Image()
  if (films[i]?.srcset) {
    // Cover crops the sides on portrait screens. Match the preload to the
    // width of the uncropped frame, including the shorter mobile backdrop.
    img.sizes = document.querySelector('link[imagesizes]').imageSizes
    img.srcset = films[i].srcset
    img.addEventListener('error', () => img.removeAttribute('srcset'), {
      once: true,
    })
  }
  img.src = '/' + (films[i]?.image ?? films[0].thumbnail ?? films[0].image)
  img.alt = ''
  layer.append(img)
  if (!reduce.matches) {
    // Animate the photograph separately from its mask so the frame stays
    // covered during a cut, even at the edge of the pointer range.
    gsap.fromTo(
      img,
      { scale: 1.04 },
      { scale: 1.11, duration: 15, repeat: -1, yoyo: true, ease: 'sine.inOut' },
    )
  }
  $('#screens').append(layer)
  return layer
}

function label(i) {
  const film = films[i]
  $('main').classList.toggle('bio', !film)
  $('#feature').hidden = !film
  $('#studio').hidden = !!film
  $('#work').ariaCurrent = String(!!film)
  $('#about').ariaCurrent = String(!film)
  thumbs.forEach((thumb, n) => (thumb.ariaCurrent = String(n === i)))
  if (!film) return
  $('#genre').textContent = film.type.split(' · ')[0]
  $('#time').textContent = film.time
  const heading = $('h1')
  heading.ariaLabel = film.title
  heading.replaceChildren()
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
  $('#current').textContent = number(i + 1)
  $('.line').style.setProperty('--position', (i + 1) / studio)
}

import { projector } from './projector.js'
const landing = $('#overture')
const paper = $('#sequence')
const runProjector = projector(
  $('canvas'),
  thumbs.map((t) => t.firstChild),
  reduce,
)
let atStart = true
let onPaper = false
let paperMotion
let landingMotion
const full = 'inset(0% 0% 0% 0%)'
const shut = 'inset(0% 0% 100% 0%)'
const motionToggle = $('#projector-toggle')
let paused = false
motionToggle.hidden = reduce.matches
motionToggle.onclick = () => {
  paused = !paused
  runProjector(!paused)
  motionToggle.ariaLabel = paused ? 'Play film strips' : 'Pause film strips'
  motionToggle.textContent = paused ? '▶' : 'Ⅱ'
}
runProjector(true)

function setType() {
  gsap.fromTo(
    'h1 b',
    { yPercent: 115, rotate: 12 },
    {
      yPercent: 0,
      rotate: 0,
      duration: 0.64,
      stagger: 0.027,
      ease: 'power4.out',
      overwrite: true,
    },
  )
}

function setLanding(show) {
  if (show === atStart) return
  transition?.progress(1)
  landingMotion?.progress(1)
  if (onPaper) closeSequence()
  paperMotion?.progress(1)
  atStart = show
  landing.hidden = false
  landing.inert = !show
  runProjector(!paused)
  $('main').classList.toggle('landing', show)
  $('#feature').inert = $('#studio').inert = $('footer').inert = show
  landingMotion = gsap
    .timeline({
      onComplete() {
        landing.hidden = !show
        runProjector(show && !paused)
      },
    })
    .fromTo(
      landing,
      { clipPath: show ? shut : full },
      { clipPath: show ? full : shut, duration: 1.13, ease: 'expo.inOut' },
      0,
    )
    .fromTo(
      '.manifesto > *',
      { yPercent: show ? -100 : 0, opacity: show ? 0 : 1 },
      {
        yPercent: show ? 0 : -100,
        opacity: show ? 1 : 0,
        stagger: 0.06,
        duration: 0.65,
        ease: 'power3.inOut',
      },
      show ? 0.36 : 0,
    )
    .fromTo(
      'canvas',
      { scale: show ? 1.5 : 1 },
      { scale: show ? 1 : 1.5, duration: 1.16, ease: 'expo.inOut' },
      0,
    )
    .fromTo(
      'footer',
      { opacity: show ? 1 : 0, y: show ? 0 : 35 },
      { opacity: show ? 0 : 1, y: show ? 35 : 0, duration: 0.45 },
      show ? 0 : 0.65,
    )
  if (!show) {
    landingMotion.fromTo(
      active,
      { scale: 1.25 },
      { scale: 1, duration: 1.4, ease: 'power3.out' },
      0.16,
    )
    if (!reduce.matches && index !== studio)
      landingMotion.call(setType, [], 0.51)
  }
  if (reduce.matches) landingMotion.progress(1)
}

function openSequence() {
  const film = films[index],
    cut = film?.sequence
  if (!cut) return step(1)
  paperMotion?.progress(1)
  onPaper = true
  paper.hidden = false
  paper.inert = false
  $('#feature').inert = true
  paper.style.background = cut.paper
  $('.back-cut span').textContent = film.title
  $('#sequence-title span').textContent = cut.line
  $('#sequence-title em').textContent = cut.accent
  paper.classList.toggle('long-caption', cut.accent.length > 12)
  const grid = $('.triptych')
  grid.replaceChildren()
  cut.frames.forEach((name, i) => {
    const button = document.createElement('button')
    button.ariaLabel = 'Open ' + film.title + ' production study ' + (i + 1)
    const img = new Image()
    img.alt = ''
    img.src = '/' + name + '.webp'
    button.append(img)
    button.onclick = () => behindScenes(film, cut.chapters[i])
    grid.append(button)
  })
  paperMotion = gsap
    .timeline()
    .fromTo(
      paper,
      { clipPath: 'inset(100% 0% 0% 0%)' },
      { clipPath: full, duration: 1, ease: 'expo.inOut' },
      0,
    )
    .to(
      '#feature',
      { yPercent: -45, opacity: 0, duration: 0.58, ease: 'power3.in' },
      0,
    )
    .to(active, { scale: 1.22, duration: 1, ease: 'power3.inOut' }, 0)
    .call(() => $('main').classList.add('printed'), [], 0.52)
    .fromTo(
      '#sequence-title > *',
      { yPercent: 115, rotate: 5, opacity: 0 },
      {
        yPercent: 0,
        rotate: 0,
        opacity: 1,
        stagger: 0.13,
        duration: 0.8,
        ease: 'expo.out',
      },
      0.55,
    )
    .fromTo(
      grid.children,
      { yPercent: (i) => (i === 1 ? 100 : 180), rotate: (i) => (i - 1) * 14 },
      {
        yPercent: 0,
        rotate: 0,
        duration: 1,
        stagger: { each: 0.12, from: 'center' },
        ease: 'power4.out',
      },
      0.4,
    )
    .fromTo(
      '.triptych img',
      { scale: 1.45 },
      { scale: 1, duration: 1.4, ease: 'power3.out' },
      0.48,
    )
  if (reduce.matches) paperMotion.progress(1)
}

function leaveSequence(direction) {
  paperMotion?.progress(1)
  onPaper = false
  paper.inert = true
  $('#feature').inert = false
  $('main').classList.remove('printed')
  gsap.set('#feature', { yPercent: 0, opacity: 1 })
  gsap.set(active, { scale: 1 })
  paperMotion = gsap
    .timeline({ onComplete: () => (paper.hidden = true) })
    .to(
      '#sequence-title > *',
      { yPercent: -90 * direction, opacity: 0, duration: 0.38, stagger: 0.07 },
      0,
    )
    .to(
      '.triptych button',
      {
        yPercent: -35 * direction,
        duration: 0.75,
        stagger: 0.07,
        ease: 'power2.inOut',
      },
      0,
    )
    .to(
      paper,
      {
        clipPath: direction > 0 ? shut : 'inset(100% 0% 0% 0%)',
        duration: 0.95,
        ease: 'expo.inOut',
      },
      0,
    )
  if (reduce.matches) paperMotion.progress(1)
}
function closeSequence() {
  leaveSequence(-1)
  if (!reduce.matches) setType()
}
function travel(direction) {
  if (atStart) return go(0)
  landingMotion?.progress(1)
  transition?.progress(1)
  if (onPaper) return direction > 0 ? step(1) : closeSequence()
  if (direction > 0 && index < studio) return openSequence()
  if (direction < 0 && index === 0) return setLanding(true)
  step(direction)
}
$('.back-cut').onclick = closeSequence
$('.read-cut').onclick = () => behindScenes(films[index])
$('#enter').onclick = () => go(0)
$('footer').inert = true
$('#studio').inert = true

let active = screen(0)
label(0)
const caption = () => (index === studio ? $('#studio') : $('#feature'))

// Finish a pending cut before accepting a direct jump from the filmstrip.
// This keeps exactly one outgoing frame, even when several thumbnails are tapped.
function go(i, direction = Math.sign(i - index)) {
  if ($('main').inert || document.querySelector('dialog[open]')) return
  if (atStart) setLanding(false)
  if (onPaper && i === index) return closeSequence()
  if (i === index) return
  transition?.progress(1)
  if (onPaper) leaveSequence(direction)
  const old = active
  const outgoing = caption()
  active = screen(i)
  index = i
  const incoming = caption()
  transition = gsap
    .timeline({
      onComplete: () => {
        gsap.killTweensOf(old.firstChild)
        old.remove()
      },
    })
    .to(outgoing, { opacity: 0, y: -30 * direction, duration: 0.22 }, 0)
    .fromTo(
      active,
      { clipPath: direction > 0 ? 'inset(100% 0 0)' : 'inset(0 0 100%)' },
      { clipPath: 'inset(0% 0 0%)', duration: 0.9, ease: 'expo.inOut' },
      0,
    )
    .from(
      active,
      {
        scale: 1.23,
        yPercent: direction * -9,
        duration: 1.1,
        ease: 'power3.out',
      },
      0,
    )
    .to(
      old,
      { yPercent: -18 * direction, duration: 0.9, ease: 'expo.inOut' },
      0,
    )
    .call(
      () => {
        label(i)
        if (i !== studio && !reduce.matches) setType()
      },
      [],
      0.34,
    )
    .fromTo(
      incoming,
      { opacity: 0, y: 45 * direction },
      { opacity: 1, y: 0, duration: 0.55, ease: 'power3.out' },
      0.42,
    )
  if (i !== studio)
    transition.fromTo(
      '.spark path',
      { strokeDashoffset: 1 },
      { strokeDashoffset: 0, duration: 0.45 },
      0.65,
    )
  if (reduce.matches) transition.progress(1)
}

function step(direction) {
  if (atStart) return go(0)
  go(gsap.utils.wrap(0, studio + 1, index + direction), direction)
}
$('#home').onclick = () => setLanding(true)
$('#work').onclick = () => go(0)
$('#about').onclick = () => go(studio)
$('#prev').onclick = () => step(-1)
$('#next').onclick = () => step(1)
$('#explore').onclick = () => travel(1)

// Trackpads emit a long tail of wheel events. Rearm only after the gesture
// settles, so one flick never skips the next film.
let armed = true
function flick(direction) {
  if (
    !armed ||
    transition?.isActive() ||
    document.querySelector('dialog[open]')
  )
    return
  armed = false
  travel(direction)
}
Observer.create({
  target: $('main'),
  type: 'wheel,touch',
  tolerance: 24,
  lockAxis: true,
  ignoreCheck: (event) =>
    event.target.closest?.('#studio') &&
    $('#studio').scrollHeight > $('#studio').clientHeight,
  wheelSpeed: -1,
  onUp: () => flick(1),
  onDown: () => flick(-1),
  onLeft: () => flick(1),
  onRight: () => flick(-1),
  onStopDelay: 0.18,
  onStop: () => (armed = true),
})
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
  if (['ArrowDown', 'PageDown'].includes(e.key)) travel(1)
  if (['ArrowUp', 'PageUp'].includes(e.key)) travel(-1)
  if (e.key === 'ArrowRight') step(1)
  if (e.key === 'ArrowLeft') step(-1)
  if (e.key === 'Escape' && onPaper) closeSequence()
  if (e.key === 'Home') setLanding(true)
  if (e.key === 'End') go(studio)
})

async function behindScenes(film, chapter = 0) {
  if (!film) return
  const { openProject } = await import('./process.js')
  if (player.open) player.close()
  openProject(film, play, chapter)
}
$('.actions .process-link').onclick = () => behindScenes(films[index])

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
$('.watch').onclick = () => {
  if (films[index]) play(films[index])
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
$('.spark path').setAttribute('pathLength', 1)
window.addEventListener('pointermove', (event) => {
  if (
    event.pointerType !== 'mouse' ||
    reduce.matches ||
    document.querySelector('dialog[open]')
  )
    return
  gsap.to(active.firstChild, {
    xPercent: 1.8 * (0.5 - event.clientX / innerWidth),
    yPercent: 1.8 * (0.5 - event.clientY / innerHeight),
    duration: 0.95,
    overwrite: 'auto',
    ease: 'power2.out',
  })
})

// The opening uses the same stills as the strip. No second video download
// competes with the first film if the visitor skips straight to playback.
const frames = thumbs.slice(1, 5).map((button) => {
  const frame = button.firstChild.cloneNode()
  $('#intro').prepend(frame)
  return frame
})
function intro() {
  setLanding(true)
  landingMotion?.progress(1)
  transition?.progress(1)
  $('main').inert = true
  $('#intro').hidden = false
  opening = gsap
    .timeline({
      onComplete() {
        $('#intro').hidden = true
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
    .fromTo(
      '.spark path',
      { strokeDashoffset: 1 },
      { strokeDashoffset: 0, duration: 0.4 },
      2.28,
    )
  if (reduce.matches) opening.progress(1)
}
$('#skip').onclick = () => opening.progress(1)
$('#replay').onclick = intro
intro()
