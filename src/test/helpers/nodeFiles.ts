// File access for tests that check the source tree itself (stylesheets, the vendored shell).
// The app's tsconfig has no Node types on purpose (they would change browser globals such as
// setTimeout), so the Node modules are loaded untyped here and wrapped in typed helpers.
// Vitest stubs CSS imports (also with ?raw), which is why stylesheets are read from disk.

interface NodeBits {
  fs: {
    readFileSync(file: string, encoding: 'utf8'): string
    readdirSync(dir: string, options: { recursive: true }): string[]
  }
  path: { resolve(...parts: string[]): string; join(...parts: string[]): string }
  childProcess: { execFileSync(file: string, args: string[], options: { encoding: 'utf8' }): string }
  proc: { execPath: string; cwd(): string }
}

async function nodeBits(): Promise<NodeBits> {
  const load = (name: string) => import(/* @vite-ignore */ name)
  const [fs, path, childProcess] = await Promise.all([load('node:fs'), load('node:path'), load('node:child_process')])
  const proc = (globalThis as unknown as { process: NodeBits['proc'] }).process
  return { fs, path, childProcess, proc }
}

/** Read a file, given its path from the repository root. */
export async function readRepoFile(file: string): Promise<string> {
  const { fs, path, proc } = await nodeBits()
  return fs.readFileSync(path.resolve(proc.cwd(), file), 'utf8')
}

/** Every file under a folder (path from the repository root) with the given extension, as "folder/sub/file.ext". */
export async function listRepoFiles(dir: string, ext: string): Promise<string[]> {
  const { fs, path, proc } = await nodeBits()
  return fs.readdirSync(path.resolve(proc.cwd(), dir), { recursive: true })
    .map((f) => `${dir}/${String(f).split('\\').join('/')}`)
    .filter((f) => f.endsWith(ext))
    .sort()
}

/** Run a Node script from the repository (path from the root) and return its output. */
export async function runRepoScript(script: string, args: string[]): Promise<string> {
  const { path, childProcess, proc } = await nodeBits()
  const abs = (p: string) => path.resolve(proc.cwd(), p)
  return childProcess.execFileSync(proc.execPath, [abs(script), ...args.map((a) => (a.startsWith('-') ? a : abs(a)))], { encoding: 'utf8' })
}
