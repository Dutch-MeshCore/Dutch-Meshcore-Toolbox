import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import fs from 'node:fs'
import path from 'node:path'

export default defineConfig({
  plugins: [
    react(),
    {
      // The shared shell's prefs.js must run synchronously in <head>, before any stylesheet, so the
      // colour mode and <html lang> are set before first paint. A classic <script src> is not bundled
      // by Vite, so the vendored file (src/shell/prefs.js, hash-locked) is inlined at the marker in
      // index.html instead: one copy, same behaviour in dev and in the build.
      name: 'inline-shell-prefs',
      transformIndexHtml: {
        order: 'post',
        handler(html) {
          const marker = /<!-- shell:prefs[^>]*-->/
          const source = fs.readFileSync(path.join(__dirname, 'src/shell/prefs.js'), 'utf8')
          if (!marker.test(html)) throw new Error('index.html: the "shell:prefs" marker is missing')
          if (source.includes('</script')) throw new Error('src/shell/prefs.js cannot be inlined: it contains </script')
          // Until the stylesheet arrives the page is the browser's own canvas: pin it to the chosen mode,
          // so a reload in light mode on a dark system (or the other way round) does not flash.
          // main.tsx removes the inline value once tokens.css has taken over.
          const pin = "document.documentElement.style.colorScheme=document.documentElement.getAttribute('data-theme')==='industrial-light'?'light':'dark';"
          // Toolbox-only: a machine-translated language is pinned before prefs.js runs (src/lib/mtLangBoot.js).
          const mt = fs.readFileSync(path.join(__dirname, 'src/lib/mtLangBoot.js'), 'utf8')
          if (mt.includes('</script')) throw new Error('src/lib/mtLangBoot.js cannot be inlined: it contains </script')
          // The toolbox's own display preferences (text size, motion, contrast, links), the same way.
          const a11yMarker = /<!-- toolbox:a11y[^>]*-->/
          const a11y = fs.readFileSync(path.join(__dirname, 'src/lib/a11y-prefs.js'), 'utf8')
          if (!a11yMarker.test(html)) throw new Error('index.html: the "toolbox:a11y" marker is missing')
          if (a11y.includes('</script')) throw new Error('src/lib/a11y-prefs.js cannot be inlined: it contains </script')
          return html
            .replace(marker, () => `<script>${mt}\n${source}\n${pin}</script>`)
            .replace(a11yMarker, () => `<script>${a11y}</script>`)
        },
      },
    },
    {
      // Serve docs/data/ at /data/ during dev
      name: 'serve-docs-data',
      configureServer(server) {
        server.middlewares.use(async (req, res, next) => {
          const url = req.url?.split('?')[0] ?? '/'

          // Dev equivalent of functions/channels-data.js: fetch the live analyzer
          // feed and map it with the same shared module the Pages Function uses.
          if (url === '/channels-data') {
            try {
              const { mapAnalyzerResponse } = await server.ssrLoadModule('/src/utils/analyzerChannels.ts')
              const upstream = await fetch('https://meshcore-analyzer.eu/api/channels', {
                // The analyzer answers 403 to a request without a User-Agent and to Node's default one
                // (checked 2026-12-01); a named client gets 200.
                headers: { Accept: 'application/json', 'User-Agent': 'Dutch-Meshcore-Toolbox-dev' },
              })
              if (!upstream.ok) throw new Error(`upstream HTTP ${upstream.status}`)
              const channels = mapAnalyzerResponse(await upstream.json())
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify(channels))
            } catch (err) {
              res.statusCode = 502
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ error: String((err as Error)?.message ?? err) }))
            }
            return
          }

          if (url.startsWith('/data/') || url.startsWith('/channel-browser/data/')) {
            const dataUrl = url.replace(/^\/channel-browser/, '')
            const filePath = path.join(process.cwd(), 'public', dataUrl)
            if (fs.existsSync(filePath)) {
              const ext = path.extname(filePath)
              const mime = ext === '.json' ? 'application/json' : 'text/plain'
              res.setHeader('Content-Type', mime)
              res.end(fs.readFileSync(filePath))
              return
            }
          }

          if (url === '/channel-browser' || url === '/channel-browser/') {
            res.statusCode = 302
            res.setHeader('Location', '/#/channel-browser')
            return
          }

          if (url === '/mqtt-cli' || url === '/mqtt-cli/') {
            res.statusCode = 302
            res.setHeader('Location', '/#/mqtt-cli')
            return
          }

          if (url === '/keygen' || url === '/keygen/') {
            res.statusCode = 302
            res.setHeader('Location', '/#/keygen')
            return
          }

          if (url === '/flasher' || url === '/flasher/') {
            res.statusCode = 302
            res.setHeader('Location', '/#/flasher')
            return
          }

          if (url === '/usb-config' || url === '/usb-config/') {
            res.statusCode = 302
            res.setHeader('Location', '/#/usb-config')
            return
          }

          next()
        })
      },
    },
    {
      name: 'legacy-route-shims',
      closeBundle() {
        const outDir = path.join(process.cwd(), 'docs')
        const shims = [
          ['channel-browser', '#/channel-browser'],
          ['mqtt-cli', '#/mqtt-cli'],
          ['keygen', '#/keygen'],
          ['flasher', '#/flasher'],
          ['usb-config', '#/usb-config'],
        ]
        for (const [dir, hash] of shims) {
          const routeDir = path.join(outDir, dir)
          fs.mkdirSync(routeDir, { recursive: true })
          fs.writeFileSync(
            path.join(routeDir, 'index.html'),
            `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="refresh" content="0; url=../${hash}"><script>location.replace('../${hash}'+location.search)</script></head><body><a href="../${hash}">Continue</a></body></html>`
          )
        }
      },
    },
  ],
  base: './',
  build: {
    outDir: 'docs',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        index: path.resolve(__dirname, 'index.html'),
      },
      output: {
        entryFileNames: 'assets/[name]-[hash].js',
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash][extname]',
      },
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    exclude: ['node_modules', 'docs'],
  },
})
