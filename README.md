# Lyvin Post

Flipbook block with all issues of the Lyvin Post newspaper for lyvin.co (Tilda, block T123).
Served by GitHub Pages: https://lyvindesign.github.io/lyvin-post/

## Files
- `issues.json` — list of issues (newest first is automatic)
- `issues/NN/` — pages `01.webp…` and the downloadable PDF of issue NN
- `lyvin-post.js`, `lyvin-post.css` — the block
- `page-flip.browser.js` — StPageFlip 2.0.7 (MIT), patched so the cover flips softly like other pages
- `index.html` — test page, same code as the Tilda block

## Code for Tilda T123
```html
<div id="lyvin-post"></div>
<link rel="stylesheet" href="https://lyvindesign.github.io/lyvin-post/lyvin-post.css">
<script src="https://lyvindesign.github.io/lyvin-post/page-flip.browser.js"></script>
<script src="https://lyvindesign.github.io/lyvin-post/lyvin-post.js"></script>
```

## New issue
`python3 tools/add_issue.py Lyvin_Post_3.pdf 3 "Spring 2027" "Cover headline"` → commit → merge. Nothing changes in Tilda.
