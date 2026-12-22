import { gsap } from 'gsap'
import { dialogMotion } from './dialog-motion.js'

const root = document.documentElement.dataset.mediaRoot ?? ''
export const media = (file) => root + 'process/' + file
export const number = (n) => String(n + 1).padStart(2, '0')
export const reduce = matchMedia('(prefers-reduced-motion: reduce)')
export function add(parent, tag, style, text) {
  const node = document.createElement(tag)
  if (style) node.className = style
  if (text) node.textContent = text
  parent.append(node)
  return node
}
export function enter(node) {
  if (!reduce.matches)
    gsap.fromTo(
      node,
      { y: 14, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.36, ease: 'power3.out', overwrite: true },
    )
}
export function picture(parent, item, style = '') {
  const img = add(parent, 'img', style)
  img.loading = 'lazy'
  img.alt = item.caption
  img.src = media(item.file)
  return img
}
const still = document.querySelector('#still')
const viewer = dialogMotion(
  still,
  { scale: 0.9, opacity: 0 },
  { scale: 1, opacity: 1 },
)
still.onclick = viewer.close
export function enlarge(item) {
  still.querySelector('img').src = media(item.file)
  still.querySelector('img').alt = item.caption
  still.querySelector('#caption').textContent =
    item.caption + '   /   Click to close'
  viewer.open()
}
export function print(parent, item) {
  const button = add(parent, 'button', 'print')
  picture(button, item)
  add(button, 'span', '', item.caption + '  ↗')
  button.onclick = () => enlarge(item)
  return button
}
export function grid(parent, items) {
  const gallery = add(parent, 'div', 'stills')
  items.forEach((item) => print(gallery, item))
}
export function choose(parent, labels, update, style = 'options') {
  const group = add(parent, 'div', style)
  const buttons = labels.map((label, i) => {
    const button = add(group, 'button', '', label)
    button.onclick = () => {
      buttons.forEach((b, j) => b.setAttribute('aria-pressed', String(i === j)))
      update(i)
    }
    return button
  })
  buttons[0].click()
  return buttons
}
export function compare(parent, pair) {
  const box = add(parent, 'div', 'compare')
  pair.forEach((item) => picture(box, item))
  pair.forEach((item) => add(box, 'span', '', item.caption))
  const divider = add(box, 'div', 'divider')
  divider.ariaHidden = 'true'
  const slider = add(box, 'input')
  slider.type = 'range'
  slider.ariaLabel = 'Compare ' + pair.map((item) => item.caption).join(' and ')
  slider.oninput = () => box.style.setProperty('--split', slider.value + '%')
  // Measure the input inside the frame border. The clip, line and handle
  // share this coordinate even at the ends of the native range.
  function followMouse(event) {
    if (event.pointerType !== 'mouse') return
    const { left, width } = slider.getBoundingClientRect()
    const percent = gsap.utils.clamp(
      0,
      100,
      ((event.clientX - left) / width) * 100,
    )
    slider.value = percent
    box.style.setProperty('--split', percent + '%')
  }
  // Scrolling a chapter under a stationary cursor also fires pointerenter.
  // Keep the split where the visitor left it until the mouse actually moves.
  slider.onpointermove = followMouse
}
