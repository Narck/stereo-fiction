# Stereo Fiction

Run `npm ci` once with Node 24, then `npm run dev`. Use `npm run build` and
`npm run preview` to check the production cut. Deploy the contents of `dist/`
at the site root on a static host that serves MP4 byte ranges for seeking.

## Changing the programme

Add the poster and video to `public/` and duplicate an entry in `films.json`.
Use filenames relative to that directory. The array sets the screening order.
The first entry follows the studio hero. An optional `thumbnail` lets the strip
show a different frame from the full-screen poster.

The gallery displays the part of `type` before the middle dot. The player
shows the whole credit. Keep titles short and check both portrait and landscape
crops. For a larger catalogue, paginate the strip before the targets get too small.

The original wordmark lives in `logo.svg`. Keep the group IDs `stereo`, `eye`
and `fiction` when revising the artwork. The intro animates them independently.

## Film strips and production chapters

The hero canvas reuses the thumbnails from the film index below Studio.
The covers and production spreads sit in document order. ScrollTrigger maps
each section's passage through the viewport to its own timeline. Keep
`scrub: true` so reversing a gesture retraces the same motion without delay.
The canvas reads its position from the hero timeline, including on resize.
Left and right arrows jump between films. Vertical keys scroll the document.

The optional `sequence` object in `films.json` supplies two lines of type,
a paper color and three still names without the WebP extension. Place those
previews in `public/`. The matching `chapters` array uses zero-based chapter
numbers. Full-size images and audio live in `public/process/`. Add the
credits and chapter list to `production.json` under the exact movie filename.
For a new opening cover, update the matching preload in `index.html`.

## Before publishing

- Check Skip intro, Escape and Replay intro from Studio.
- Stop between a cover and its spread. Return to the same scroll offset
  from both directions and check that type and images line up.
- Try the arrow keys and the thumbnail strip after Studio.
- Play a portrait film and a landscape film. Close each and check that sound stops.
- Enable reduced motion and reload. All sections should remain readable without animation.
