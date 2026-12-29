// Makes public/companion-demo/index.html: the web page of the DMC companion firmware, with the made-up radio of
// radio.js behind it. Run it again when that page changes.
//
//   in Dutch-MeshCore/MeshCore, branch dmc-dev-companion-web:
//     python scripts/generate_companion_web.py --emit page.html
//   here:
//     node scripts/update-companion-demo.js <path to page.html>
import { readFileSync, writeFileSync } from 'node:fs'

const source = process.argv[2]
if (!source) throw Error('Usage: node scripts/update-companion-demo.js <page.html>')
let page = readFileSync(source, 'utf8').replace(/\r\n/g, '\n')

function change(find, replacement, times) {
  const found = page.split(find).length - 1
  if (found !== times) throw Error(`Expected ${times} x ${find}, found ${found}. Check scripts/update-companion-demo.js and radio.js.`)
  page = page.replaceAll(find, () => replacement)
}
// A radio only speaks HTTP, and the page asks for that. The demo is on HTTPS and talks to no radio.
change('location.protocol', '"http:"', 3)
change('<head>', '<head>\n<meta name="robots" content="noindex">\n<script src="radio.js"></script>', 1)
writeFileSync(new URL('../public/companion-demo/index.html', import.meta.url), page)
