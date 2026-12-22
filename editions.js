import { videoControls } from './video-controls.js'
import {
  add,
  media,
  grid,
  enter,
  compare,
  picture,
  print,
  choose,
  number,
  enlarge,
} from './studies.js'
import peaks from './peaks.json'

function heading(parent, kicker, title) {
  add(parent, 'div', 'eyebrow', kicker)
  add(parent, 'h3', '', title)
}

function mixes(section, { audio: takes }) {
  const desk = add(section, 'div', 'desk')
  const cover = add(desk, 'div', 'sleeve')
  add(cover, 'div', 'vinyl')
  picture(cover, {
    file: 'band.jpg',
    caption: 'Roxy performing with The Butts',
  }).loading = 'eager'
  add(cover, 'strong', '', 'Twenty Eleven')
  const controls = add(desk, 'div', 'console')
  heading(controls, 'The Butts   /   Studio recordings', 'Six takes')
  const title = add(controls, 'h4')
  const wave = add(controls, 'div', 'wave')
  const bars = add(wave, 'div', 'bars')
  const seek = add(wave, 'input')
  seek.type = 'range'
  seek.ariaLabel = 'Seek in the 32-second excerpt'
  seek.max = 32
  seek.value = 0
  seek.step = 0.05
  const audio = add(controls, 'audio')
  audio.preload = 'none'
  const transport = add(controls, 'div', 'transport')
  const toggle = add(transport, 'button', '', '▶  Play take')
  const counter = add(transport, 'span', '', '00:00 / 00:32')
  const mute = add(transport, 'button', '', 'Mute')
  mute.onclick = () => {
    audio.muted = !audio.muted
    mute.textContent = audio.muted ? 'Unmute' : 'Mute'
  }
  function start() {
    audio.play().catch((error) => {
      if (error.name !== 'AbortError') toggle.textContent = 'Retry playback'
    })
  }
  toggle.onclick = () => (audio.paused ? start() : audio.pause())
  const note = add(controls, 'p')
  const picks = add(controls, 'div')
  add(
    controls,
    'small',
    '',
    'Switch takes to hear the same moment in a different mix.',
  )
  let position = 0
  let selected
  function mark(seconds) {
    position = seconds
    counter.textContent =
      '00:' + String(Math.floor(seconds)).padStart(2, '0') + ' / 00:32'
    seek.value = seconds
    wave.style.setProperty('--played', (100 * seconds) / 32 + '%')
  }
  seek.oninput = () => {
    mark(Number(seek.value))
    if (audio.readyState) audio.currentTime = position
    else audio.preload = 'metadata'
  }
  audio.onplay = audio.onpause = () => {
    cover.classList.toggle('spinning', !audio.paused)
    toggle.textContent = audio.paused ? '▶  Play take' : 'Ⅱ  Pause'
  }
  audio.ontimeupdate = () => {
    if (!audio.readyState) return
    if (!audio.seeking) mark(audio.ended ? 0 : audio.currentTime)
  }
  // These excerpts all start at the beginning of the track. Save the playhead
  // before replacing the source, including while the new file buffers.
  choose(
    picks,
    takes.map((_, i) => number(i)),
    (i) => {
      if (selected === i) return
      selected = i
      const take = takes[i]
      const playing = !audio.paused
      if (audio.readyState) mark(audio.ended ? 0 : audio.currentTime)
      title.textContent = take.title
      note.textContent = take.notes
      audio.ariaLabel = take.title
      audio.src = media(take.file)
      audio.onloadedmetadata = () => {
        audio.currentTime = Math.min(position, audio.duration)
      }
      if (position > 0) audio.preload = 'metadata'
      if (playing) start()
      bars.replaceChildren()
      for (const peak of peaks[take.file])
        add(bars, 'b').style.height = peak + '%'
      enter(title)
    },
  )
}
function casting(section, { images }) {
  heading(section, 'Casting   /   08 studies', 'Finding Roxy')
  const sheet = add(section, 'div', 'contact-sheet')
  images.forEach((item, i) => {
    const btn = print(sheet, item)
    btn.dataset.frame = number(i)
  })
}
function stage(section, { images }) {
  heading(section, 'On set', 'Camera staging')
  grid(section, images)
}
function layers(section, { images }) {
  heading(section, 'The drum cut', 'Graphic layers')
  const frame = add(section, 'div', 'layer-view')
  choose(
    section,
    images.map((i) => i.caption),
    (i) => {
      frame.replaceChildren()
      print(frame, images[i])
      enter(frame)
    },
  )
}

function storyboard(section, { images }) {
  heading(section, 'Pomzilla   /   14 seconds', 'Nine shots')
  const board = add(section, 'div', 'board')
  const shot = add(board, 'div', 'panel')
  const display = add(shot, 'div', 'crop')
  const captions = [
    'Incoming',
    'Touchdown',
    'The roar',
    'Face-off',
    'First strike',
    'The grapple',
    'The throw',
    'Impact',
    'Victory',
  ]
  const description = add(shot, 'h4')
  const dial = add(shot, 'input')
  dial.type = 'range'
  dial.min = 1
  dial.max = 9
  dial.ariaLabel = 'Storyboard panel'
  const frames = add(board, 'div', 'panels')
  const buttons = []
  function select(i) {
    dial.value = i + 1
    description.textContent = number(i) + '   /   ' + captions[i]
    display.style.backgroundPosition =
      (i % 3) * 50 + '% ' + Math.floor(i / 3) * 50 + '%'
    buttons.forEach((b, n) => b.setAttribute('aria-pressed', String(n === i)))
  }
  dial.oninput = () => select(Number(dial.value) - 1)
  display.style.backgroundImage = 'url(' + media(images[0].file) + ')'
  captions.forEach((caption, i) => {
    const frame = add(frames, 'button', 'crop')
    frame.style.backgroundImage = display.style.backgroundImage
    frame.style.backgroundPosition =
      (i % 3) * 50 + '% ' + Math.floor(i / 3) * 50 + '%'
    frame.ariaLabel = number(i) + ' ' + caption
    frame.onclick = () => select(i)
    buttons.push(frame)
  })
  select(0)
  add(section, 'button', 'outline', 'View full storyboard ↗').onclick = () =>
    enlarge(images[0])
}
function costume(section, { images }) {
  heading(section, 'Costume department', 'From sketch to suit')
  grid(section, images)
}
function impact(section, { images }) {
  heading(section, 'Final footage', 'Landing & throw')
  grid(section, images)
}

function fight(section, { images }, jump) {
  heading(
    section,
    'Butt Mog   /   Introducing the contenders',
    'Aspen vs Vesper',
  )
  const ring = add(section, 'div', 'ring')
  images.forEach((item, i) => {
    const card = print(ring, item)
    card.onpointerenter = () => (ring.dataset.corner = i)
    card.onfocus = card.onpointerenter
  })
  ring.onpointerleave = ring.onfocusout = () => delete ring.dataset.corner
  add(section, 'button', 'outline', 'Inspect the fighters ↓').onclick = () =>
    jump(1)
}
function weighIn(section, { images }) {
  heading(section, 'Character sheets', 'The line-up')
  const slot = add(section, 'div', 'lineup')
  choose(
    section,
    images.map((i) => i.caption),
    (i) => {
      slot.replaceChildren()
      print(slot, images[i])
      enter(slot)
    },
  )
}
function broadcast(section, { images }) {
  heading(section, 'Opening shot   /   Move to compare', 'On air')
  compare(section, images)
}

function styling(section, { images }) {
  const diptych = add(section, 'div', 'diptych')
  const words = add(diptych, 'div')
  heading(words, 'Tick Tock   /   Wardrobe', 'One thread of orange')
  const portraits = add(diptych, 'div', 'portraits')
  const still = add(portraits, 'div')
  choose(
    words,
    images.map((i) => i.caption),
    (i) => {
      still.replaceChildren()
      print(still, images[i])
      section.dataset.look = i
      enter(still)
    },
  )
}
function lighting(section, { images }) {
  heading(section, 'Set design   /   Move the light', 'A chain of light')
  const box = add(section, 'div', 'lamps')
  for (let i = 0; i < 9; i++) add(box, 'b')
  const slider = add(section, 'input')
  slider.type = 'range'
  slider.ariaLabel = 'Light the glass blocks'
  slider.min = 1
  slider.max = 9
  slider.value = 5
  slider.oninput = () =>
    Array.from(box.children).forEach((lamp, i) =>
      lamp.classList.toggle('lit', i < Number(slider.value)),
    )
  slider.oninput()
  grid(section, images)
}
function performance(section, { images }) {
  heading(section, 'Performance', 'In the spotlight')
  print(section, images[0])
}

function studio(section, { images }) {
  heading(section, 'Wishmas   /   Character workshop', 'Meet Wishy')
  const table = add(section, 'div', 'desk-art')
  const stack = add(table, 'div', 'stack')
  const labels = add(table, 'div', 'labels')
  add(labels, 'h4', '', 'Choose a style')
  choose(
    labels,
    images.map((i) => i.caption),
    (i) => {
      stack.replaceChildren()
      print(stack, images[i])
      enter(stack)
    },
  )
}
function postcards(section, { images }) {
  heading(section, 'From the holiday shorts', 'Four little worlds')
  const cards = add(section, 'div', 'cards')
  images.forEach((item) => print(cards, item))
}

function world(section, { images }, jump) {
  heading(section, 'Rose64   /   World 01', 'Windling Meadow')
  const map = add(section, 'div', 'world')
  picture(map, images[0])
  const links = [
    ['Scale sheet', () => enlarge(images[1])],
    ['Tracking', () => jump(1)],
    ['Color grade', () => jump(2)],
  ]
  links.forEach(([label, action], i) => {
    const pin = add(map, 'button', 'pin', number(i))
    pin.ariaLabel = label
    pin.onclick = action
  })
  const menu = add(section, 'div', 'options')
  links.forEach(
    ([label, action], i) =>
      (add(menu, 'button', '', number(i) + ' ' + label).onclick = action),
  )
  add(menu, 'button', '', 'Full map ↗').onclick = () => enlarge(images[0])
}
function tracking(section, { clip }) {
  heading(section, 'World 01   /   Mask pass', 'Motion tracking')
  const v = add(section, 'video')
  v.controls = v.playsInline = v.loop = v.muted = true
  videoControls(v)(media(clip), media('tracking.jpg'), 'Motion tracking')
}
function grading(section, { comparison }) {
  const words = add(section, 'div')
  heading(words, 'Scene D   /   Move to compare', 'Before & after')
  compare(
    section,
    comparison.map((file, i) => ({ file, caption: i ? 'Processed' : 'Raw' })),
  )
}
export const designs = {
  record: [mixes, casting, stage, layers],
  board: [costume, storyboard, impact],
  arena: [fight, weighIn, broadcast],
  prism: [styling, lighting, performance],
  post: [studio, postcards],
  meadow: [world, tracking, grading],
}
