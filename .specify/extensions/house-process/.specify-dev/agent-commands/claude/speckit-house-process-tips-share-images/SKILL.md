---
name: speckit-house-process-tips-share-images
description: 'Agent tips for share images rendered with satori: content-box sizing, borders and zoomed crops, lineClamp and long words, checking a rendered PNG, and converting a supplied logo without altering it; and sharp crops after rotate. Read before changing Open Graph or share image layouts, or converting a supplied image.'
compatibility: Requires spec-kit project structure with .specify/ directory
metadata:
  author: Alex Webber
  source: house-process:commands/speckit.house-process.tips-share-images.md
  version: 0.32.0
user-invocable: true
disable-model-invocation: false
---

# Agent tips: Share images (satori)

Technical lessons for the coding agent in this area, each naming the project that learned it.
Read them before working here. A new lesson in this area goes to the project's *Upstream
candidates* in the moment, and the lesson harvest adds it here.

- **satori sizes boxes content-box.** A root with `width: 100%` plus padding and a border
  overflowed the canvas. Give the sized root no padding or border, put the padding on a
  `flexGrow: 1` child, and look at a rendered PNG before trusting a layout. Borders count too: a
  ring drawn as a bordered circle came out larger than a dot of the same width, so check small
  marks on a zoomed crop, not only the whole card (alexanderwebber.com).
- **`lineClamp` needs `display: block`, and an unbroken word needs `wordBreak: 'break-word'`,**
  or a long title runs off the card. Only a stress state with a 50-character word showed it
  (alexanderwebber.com).
- **To convert a supplied logo without altering it,** use lossless WebP with sharp's
  `exact: true`, and compare the raw RGBA of both files. Without `exact`, the hidden colour under
  transparent pixels changes.
- **sharp: after `.rotate()`, `.extract()` crops in the upright image's pixels.** Check a crop
  against `metadata().autoOrient`'s width and height, not the stored ones, which are sideways for
  an EXIF-rotated photo (sharp 0.35, alexanderwebber.com).