# Stereo Fiction

Run `npm ci` once with Node 24, then `npm run dev`. Use `npm run build` and
`npm run preview` to check the production cut. Deploy the contents of `dist/`
at the site root on a static host that serves MP4 byte ranges for seeking.

## Changing the programme

Add the poster and video to `public/` and duplicate an entry in `films.json`.
Use filenames relative to that directory. The array sets the screening order.
The first entry opens after the intro. An optional `thumbnail` lets the strip
show a different frame from the full-screen poster.

The gallery displays the part of `type` before the middle dot. The player
shows the whole credit. Keep titles short and check both portrait and landscape
crops. For a larger catalogue, paginate the strip before the targets get too small.

The original wordmark lives in `logo.svg`. Keep the group IDs `stereo`, `eye`
and `fiction` when revising the artwork. The intro animates them independently.

## Film strips and production chapters

The opening canvas reads the six thumbnails already used by the gallery.
The first scroll enters the programme. A second scroll opens the current
film’s three-frame spread. Left and right arrows skip directly between films.

The optional `sequence` object in `films.json` supplies two lines of type,
a paper color and three still names without the WebP extension. Place those
previews in `public/`. The matching `chapters` array uses zero-based chapter
numbers. Full-size images and audio live in `public/process/`. Add the
credits and chapter list to `production.json` under the exact movie filename.
For a new opening cover, update the matching preload in `index.html`.

## Before publishing

- Check Skip intro, Escape and Replay intro from Studio.
- Swipe through the films, then try the arrow keys and the thumbnail strip.
- Play a portrait film and a landscape film. Close each and check that sound stops.
- Enable reduced motion and reload. The first film should be available immediately.
