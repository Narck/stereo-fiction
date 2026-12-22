# Stereo Fiction

Run `npm ci` once with Node 24, then `npm run dev`. Use `npm run build` and
`npm run preview` to check the production cut. The build uses relative URLs
so the same files work at the domain root or under a project path.

## Publishing

Push to `main` to build and publish `dist/` on GitHub Pages. Check the
Publish portfolio run in Actions before opening the [live site](https://narck.github.io/stereo-fiction/).
Keep media paths relative to `public/` without a leading slash.

## Portfolio

Share `/portfolio/` for the short version. The home page and portfolio build
together. Deploy the entire `dist/` directory so the nested page can reach
the shared assets one level up.

The selection in `portfolio/portfolio.js` sets the order independently of
the home page. Each preview specifies its caption, an image stem from
`public/process/`, a zero-based chapter number and an optional variation.
Film descriptions and production credits come from the same files as the
home page. Keep silent hover cuts under `public/clips/` with the same names
as the films. ROSE64 uses its motion tracking sample instead.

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

Choose a composition with `sequence.layout`. The vertical layouts are
`stage`, `scale`, `map` and `album`. Use `rail` for a horizontal sequence and
provide one caption per frame. The sticky section uses the extra height of
its wrapper as horizontal travel. Adjust `--travel` in `layouts.css` together
with the frame positions. Visitors who prefer reduced motion get a stationary
spread of the same three images.

The Contact link leads to the closing panel. Its copy button reads the
address from the email link. Keep the visible address and the About Me link
in sync when changing it.

## Before publishing

- Check Skip intro, Escape and Replay intro from Studio.
- Stop between a cover and its spread. Return to the same scroll offset
  from both directions and check that type and images line up.
- Try the arrow keys and the thumbnail strip after Studio.
- Play a portrait film and a landscape film. Close each and check that sound stops.
- Enable reduced motion and reload. All sections should remain readable without animation.

## Behind the scenes

The gallery loads the chapter viewer on demand. A film’s `design` in
`production.json` selects the chapter renderers in `editions.js` and the
matching styles in `editions.css`. For a simple photo essay, omit the design
and provide a title, notes and captioned images for each chapter.

Keep chapter indices stable when changing the reading order. Pomzilla opens
on its storyboard while links from the main gallery still use the original
chapter numbers. Check the three gallery links after changing a story.

The six Twenty Eleven excerpts are 32 seconds long. Each entry in
`peaks.json` stores 96 normalized RMS values from equal intervals of the
corresponding mono recording. Update the values when replacing a take and
keep the recordings aligned so listeners can switch at the same timestamp.

## Portfolio A — compact chapters

Open a film from its poster on `/portfolio/`. The title, credits and
chapter tabs sit below the player. Switching tabs replaces only the notes
and supporting media, so the film keeps its playback position. The two
preview images on each row still take visitors straight to the matching
chapter in the full production story.

## Portfolio B — continuous production stories

Visit `/portfolio/?view=story` to open each film at the head of its
scrollable production story. The chapter links jump within the same
dialog. Watch film returns to the current playback position. Opening a
row preview goes straight to its study without starting the film.

Use `/portfolio/?view=compact` or the plain portfolio URL for A.
Both views share the same catalogue, media files and showreel.
