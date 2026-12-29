// Makes public/observer-demo/index.html: the settings page of the DMC observer firmware, with the made-up node of
// node.js behind it. Run it again when that page changes.
//
//   in Dutch-MeshCore/MeshCore, branch dmc-observer-dev:
//     python scripts/generate_webconfig_html.py --emit page.html
//   here:
//     node scripts/update-observer-demo.js <path to page.html>
import { readFileSync, writeFileSync } from 'node:fs'

const source = process.argv[2]
if (!source) throw Error('Usage: node scripts/update-observer-demo.js <page.html>')
let page = readFileSync(source, 'utf8').replace(/\r\n/g, '\n')

function change(find, replacement, times) {
  const found = page.split(find).length - 1
  if (found !== times) throw Error(`Expected ${times} x ${find}, found ${found}. Check scripts/update-observer-demo.js and node.js.`)
  page = page.replaceAll(find, () => replacement)
}
// "/" is the page on a node, and the toolbox here.
change('<a href="/">', '<a href="">', 1)
change('<head>', '<head>\n<meta name="robots" content="noindex">\n<script src="node.js"></script>', 1)
writeFileSync(new URL('../public/observer-demo/index.html', import.meta.url), page)
