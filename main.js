import '@fontsource/anton/latin-400.css'
import '@fontsource-variable/manrope/index.css'
import './style.css'
import './sequence.css'
import './layouts.css'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { projector } from './projector.js'
import { setupScrollbar } from './scrollbar.js'
import { videoControls } from './video-controls.js'
import { dialogMotion } from './dialog-motion.js'
import logo from './logo.svg?raw'
import films from './films.json'

gsap.registerPlugin(ScrollTrigger)
const $ = (selector) => document.querySelector(selector)
const reduce = matchMedia('(prefers-reduced-motion: reduce)')

const studio = films.length
document.documentElement.style.setProperty('--films', studio)
const player = $('dialog')
const video = $('video')
const prepareVideo = videoControls(video)
const screening = dialogMotion(
  player,
  { clipPath: 'inset(50% 0 50%)', opacity: 0 },
  { clipPath: 'inset(0% 0 0%)', opacity: 1 },
  () => video.pause(),
)
let index = -1

let opening

const thumbs = films.map((film, i) => {
  const button = document.createElement('button')
  button.ariaLabel = film.title
  const image = new Image()
  image.src = film.thumbnail ?? film.image
  image.alt = ''
  button.append(image)
  button.onclick = () => go(i)
  $('#strip').append(button)
  return button
})

// Keep the full programme in document order. Only fetch the stills as
// their section approaches, regardless of which direction we arrive from.
function loadStills(section) {
  for (const img of section.querySelectorAll('img[data-src]')) {
    if (img.dataset.srcset) img.srcset = img.dataset.srcset
    img.src = img.dataset.src
    delete img.dataset.src
  }
  near.unobserve(section)
}
const near = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) loadStills(entry.target)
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
  img.dataset.src = file
  parent.append(img)
  return img
}

const chapters = films.map((film, i) => {
  const article = $('#film-template').content.firstElementChild.cloneNode(true)
  const find = (s) => article.querySelector(s)
  const cover = find('.cover')
  const paper = find('.sequence')
  cover.style.background = films[i - 1]?.sequence?.paper ?? '#080708'
  const photo = still(find('.layer'), film.image, film.srcset)
  // Keep the filmstrip still visible during a long jump on a slow connection.
  if (film.thumbnail) photo.src = film.thumbnail
  // Paint the replacement in the same frame as the cover, especially when
  // jumping past a horizontal strip after rotating the phone.
  if (!film.srcset) photo.decoding = 'sync'
  if (film.focus) cover.style.setProperty('--focus', film.focus)
  if (film.framing) cover.dataset.framing = film.framing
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
    article.dataset.layout = cut.layout ?? 'stage'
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
      if (cut.captions?.[n]) {
        const caption = document.createElement('span')
        caption.textContent = '0' + (n + 1) + '  /  ' + cut.captions[n]
        button.ariaLabel = cut.captions[n]
        button.append(caption)
      }
      button.onclick = () => behindScenes(film, cut.chapters[n])
      find('.triptych').append(button)
    })
  } else paper.parentElement.remove()
  $('#programme').append(article)
  near.observe(cover)
  if (cut) near.observe(paper)
  return { article, cover, paper: cut ? paper : null }
})

const draw = projector(
  $('canvas'),
  thumbs.map((t) => t.firstChild),
)
const hero = $('#overture')
const bio = $('#studio')
const contact = $('#contact')
function go(i) {
  if (chapters[i]) loadStills(chapters[i].cover)
  const target =
    i < 0 ? hero : i === studio ? bio : i > studio ? contact : chapters[i].cover
  target.scrollIntoView({
    block: 'start',
    behavior: reduce.matches ? 'instant' : 'smooth',
  })
}
$('#return').onclick = $('#home').onclick = () => go(-1)
$('#enter').onclick = $('#work').onclick = () => go(0)
$('#about').onclick = () => go(studio)
$('#contact-link').onclick = () => go(studio + 1)
$('#making').onclick = () => behindScenes(films[index] ?? films[0])
$('#copy-email').onclick = async () => {
  const link = $('#email')
  try {
    await navigator.clipboard.writeText(link.getAttribute('href').slice(7))
    $('#copy-status').textContent = 'Email copied'
  } catch {
    const range = document.createRange()
    range.setStart(link, 0)
    range.setEndBefore(link.querySelector('span'))
    window.getSelection().removeAllRanges()
    window.getSelection().addRange(range)
    $('#copy-status').textContent = 'Email selected. Use Copy to save it.'
  }
}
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
  if (e.key === 'ArrowRight') go(Math.min(studio + 1, index + 1))
  if (e.key === 'ArrowLeft') go(Math.max(-1, index - 1))
})

// Soften the steps of a mouse wheel without intercepting scroll events.
// Touch devices already interpolate their movement during a swipe.
const scrub = matchMedia('(pointer: fine)').matches ? 0.12 : true
const track = (trigger, start = 'top bottom', end = 'bottom top') =>
  gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: { trigger, start, end, scrub },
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
    .to('.display', { xPercent: 36, scaleX: 1.14, duration: 0.9 }, 0)
    .to('.manifesto', { opacity: 0, duration: 0.46 }, 0.32)
    .to('#enter', { opacity: 0, duration: 0.19 }, 0)

  chapters.forEach(({ article, cover, paper }, i) => {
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
    if (article.dataset.layout === 'rail') {
      // The sticky viewport and the strip share one travel distance. A pixel
      // of vertical scroll moves the strip one pixel, including after resize.
      const runway = paper.parentElement
      const strip = paper.querySelector('.track')
      const distance = () => runway.offsetHeight - paper.offsetHeight
      const horizontal = gsap.to(strip, {
        x: () => -distance(),
        ease: 'none',
        scrollTrigger: {
          trigger: runway,
          start: 'top top',
          end: () => '+=' + distance(),
          scrub: true,
          invalidateOnRefresh: true,
        },
      })
      track(paper, 'top bottom', 'top top').from(
        paper.querySelector('.sequence-title'),
        { yPercent: 60, opacity: 0, duration: 1 },
        0,
      )
      paper.querySelectorAll('.triptych button').forEach((frame) => {
        // Keep the entire title card legible as its caption enters the viewport.
        if (frame.querySelector('span'))
          gsap.fromTo(
            frame.querySelector('span'),
            { x: 36, opacity: 0 },
            {
              x: 0,
              opacity: 1,
              ease: 'none',
              scrollTrigger: {
                trigger: frame,
                containerAnimation: horizontal,
                start: 'left right',
                end: 'center 78%',
                scrub: true,
              },
            },
          )
        frame.onfocus = () => {
          if (!frame.matches(':focus-visible') || reduce.matches) return
          const center =
            frame.offsetLeft + frame.offsetWidth / 2 - innerWidth / 2
          window.scrollTo(
            0,
            horizontal.scrollTrigger.start +
              Math.min(distance(), Math.max(0, center)),
          )
        }
      })
      return
    }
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
      const offset = [28, 14, 33][n]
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
  track(contact, 'top bottom', 'top top')
    .from(
      '.invitation h2',
      { rotate: -10, y: 95, opacity: 0, duration: 0.72 },
      0,
    )
    .from(
      '#email',
      { scale: 0.65, yPercent: 80, opacity: 0, duration: 0.64 },
      0.16,
    )
    .from('#copy-email', { opacity: 0, y: 24, duration: 0.32 }, 0.48)
  return () => draw(0)
})

// Measure the runway, not the sticky strip inside it. Its edges stay in
// document coordinates while the photographs travel across the viewport.
const portfolio = $('main')
let ranges, studioStart, contactStart, menuHeight
function measureGallery() {
  const y = scrollY
  const top = (element) => element.getBoundingClientRect().top + y
  menuHeight = Math.max(
    $('header').getBoundingClientRect().bottom,
    $('nav').getBoundingClientRect().bottom,
  )
  ranges = chapters.map(({ article, paper }) => {
    const runway = paper?.parentElement.getBoundingClientRect()
    return {
      start: top(article),
      from: runway?.top + y,
      to: runway?.bottom + y,
      stock: paper?.style.backgroundColor,
    }
  })
  studioStart = top(bio)
  contactStart = top(contact)
  locate()
}

// Keep layout reads out of the scroll loop, even when crossing several
// chapters in one jump from the navigation.
function locate() {
  if (!ranges) return
  const center = scrollY + innerHeight / 2
  const menu = scrollY + menuHeight
  let current = -1
  let stock = ''
  ranges.forEach((range, i) => {
    if (range.start <= center) current = i
    if (range.from <= menu && range.to > menu) stock = range.stock
  })
  if (studioStart <= center) current = studio
  if (contactStart <= center) current = studio + 1
  if (contactStart <= menu) stock = '#ffc20b'
  if (stock !== portfolio.style.getPropertyValue('--stock')) {
    portfolio.style.setProperty('--stock', stock)
    portfolio.classList.toggle('printed', Boolean(stock))
    portfolio.classList.toggle('ending', contactStart <= menu)
  }
  if (current === index) return
  index = current
  $('main').classList.toggle('landing', index < 0)
  $('#work').ariaCurrent = String(index >= 0 && index < studio)
  $('#about').ariaCurrent = String(index === studio)
  $('#contact-link').ariaCurrent = String(index === studio + 1)
  thumbs.forEach((t, i) => (t.ariaCurrent = String(i === index)))
}
ScrollTrigger.create({
  start: 0,
  end: 'max',
  onUpdate: locate,
  onRefresh: measureGallery,
})
setupScrollbar(
  $('#reading'),
  [
    ...chapters.map(({ cover }, i) => ({
      section: cover,
      title: films[i].title,
      image: thumbs[i].firstChild.src,
    })),
    { section: bio, title: 'About Me', image: $('#home img').src },
    { section: contact, title: 'Contact', image: 'ink.svg' },
  ],
  go,
)
document.fonts.ready.then(() => ScrollTrigger.refresh())
async function behindScenes(film, chapter) {
  if (!film) return
  const { openProject } = await import('./process.js')
  if (player.open) await screening.close()
  openProject(film, play, chapter)
}

function play(film) {
  const link = $('#player .process-link')
  link.hidden = !films.includes(film) || $('#project').open
  link.onclick = () => behindScenes(film)
  $('#film-title').textContent = film.title
  $('#credit').textContent = film.type
  $('.details p').textContent = film.description
  const poster =
    film.file === 'rose64-final.mp4' ? 'process/portrait.jpg' : film.image
  prepareVideo(film.file, poster ?? 'showreel.jpg', film.title)
  screening.open()
}
$('.reel').onclick = () =>
  play({
    title: 'Showreel',
    file: 'reel-performance.mp4',
    type: 'Stereo Fiction · 00:18',
    description: 'Selected performances from the studio.',
  })
$('#close').onclick = screening.close
player.onclose = () => {
  video.pause()
  video.removeAttribute('src')
  video.load()
}

$('#lockup').innerHTML = logo
const [upper, lower, star] = $('#eye').children
const aperture = $('#star-window path')
const rim = $('.iris-rim path')
rim.setAttribute('d', star.getAttribute('d'))
// The outer contour keeps the curtain visible everywhere except inside
// the star. Both the gold mark and the opening use the original artwork.
aperture.setAttribute(
  'd',
  'M-100000 -100000H100000V100000H-100000Z ' + star.getAttribute('d'),
)
const echoes = Array.from({ length: 4 }, () => {
  const echo = star.cloneNode()
  echo.classList.add('echo')
  star.before(echo)
  return echo
})

// Wrap each glyph so animating the O in Stereo doesn't also move the
// referenced copy in Fiction. Keep the original SVG transforms intact.
function glyphs(group) {
  return Array.from(group.children, (letter) => {
    const wrapper = document.createElementNS(group.namespaceURI, 'g')
    letter.before(wrapper)
    wrapper.append(letter)
    return wrapper
  })
}
const words = [glyphs($('#stereo')).reverse(), glyphs($('#fiction'))]

// The opening uses the same stills as the strip. No second video download
// competes with the first film if the visitor skips straight to playback.
const frames = thumbs.slice(1, 5).map((button) => {
  const frame = button.firstChild.cloneNode()
  $('#intro').prepend(frame)
  return frame
})
function intro() {
  document.documentElement.classList.add('opening')
  $('main').inert = true
  window.scrollTo({ top: 0, behavior: 'instant' })
  $('#intro').hidden = false
  const iris = { radius: 1 }
  const center = '570 487'
  function openIris() {
    const scale = iris.radius / 29
    const transform = `translate(${innerWidth / 2} ${innerHeight / 2}) rotate(${(iris.radius / innerWidth) * 12}) scale(${scale}) translate(-570 -487)`
    aperture.setAttribute('transform', transform)
    rim.setAttribute('transform', transform)
  }
  opening = gsap
    .timeline({
      onComplete() {
        $('#intro').hidden = true
        document.documentElement.classList.remove('opening')
        $('main').inert = false
        measureGallery()
      },
    })
    .set(frames, { opacity: 0 })
    .set('#intro', { clipPath: 'none' })
    .set(rim, { opacity: 0 })
    .set('#lockup', { opacity: 1, scale: 1 })
    .fromTo(
      '#progress',
      { scaleX: 0 },
      { scaleX: 1, duration: 2, ease: 'power2.inOut' },
      0,
    )
    .fromTo(
      star,
      { svgOrigin: center, scale: 0, rotation: -155, opacity: 1 },
      { scale: 4.8, rotation: -18, duration: 0.55, ease: 'power3.out' },
      0,
    )
    .fromTo(
      echoes,
      { svgOrigin: center, scale: 0.6, rotation: -145, opacity: 0.95 },
      {
        scale: 8,
        rotation: 40,
        opacity: 0,
        stagger: 0.055,
        duration: 0.66,
        ease: 'power2.out',
      },
      0.05,
    )
    .to(
      star,
      { scale: 1, rotation: 0, duration: 0.53, ease: 'expo.inOut' },
      0.48,
    )
    .fromTo(
      [upper, lower],
      { svgOrigin: center, scale: 2.7, rotation: -115, opacity: 0 },
      { scale: 1, rotation: 0, opacity: 1, duration: 0.56, ease: 'power3.out' },
      0.56,
    )
  words.forEach((letters, side) => {
    const direction = side ? 1 : -1
    opening.fromTo(
      letters,
      {
        transformOrigin: '50% 50%',
        scaleX: 0.08,
        scaleY: 0.5,
        x: -direction * 54,
        y: direction * 34,
        rotation: direction * 32,
        opacity: 0,
      },
      {
        scale: 1,
        x: 0,
        y: 0,
        rotation: 0,
        opacity: 1,
        duration: 0.46,
        stagger: 0.048,
        ease: 'back.out(1.35)',
      },
      0.74,
    )
  })
  opening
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
      0.58,
    )
    .to(frames, { opacity: 0, stagger: 0.21, duration: 0.25 }, 0.9)
    .to(
      '#lockup',
      { scale: 1.16, opacity: 0, duration: 0.42, ease: 'power2.in' },
      1.78,
    )
    .call(openIris, [], 1.84)
    .set('#intro', { clipPath: 'url(#star-window)' }, 1.85)
    .to(rim, { opacity: 1, duration: 0.12 }, 1.92)
    .to(
      iris,
      {
        radius: () => Math.hypot(innerWidth, innerHeight) * 2,
        onUpdate: openIris,
        duration: 0.84,
        ease: 'power3.in',
      },
      1.85,
    )
    .fromTo(
      'canvas',
      { scale: 1.16 },
      { scale: 1, duration: 1, ease: 'power3.out' },
      2,
    )
    .fromTo(
      ['.manifesto > *', 'header', '#enter'],
      { opacity: 0, y: 35 },
      { opacity: 1, y: 0, duration: 0.54, stagger: 0.07, ease: 'power3.out' },
      2.16,
    )
  if (reduce.matches) opening.progress(1)
}
$('#skip').onclick = () => opening.progress(1)
$('#replay').onclick = intro
intro()
