import {readFile} from 'node:fs/promises'
import {join} from 'node:path'

// Serve the unmodified ES worker on the same origin. The JS bundle's relative URL
// otherwise points at a Next chunk directory without the worker's dependencies.
export async function GET(){
  const bytes=await readFile(join(process.cwd(),'node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs'))
  return new Response(bytes,{headers:{'Content-Type':'text/javascript; charset=utf-8'}})
}
