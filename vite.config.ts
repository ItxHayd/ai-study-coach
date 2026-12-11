import fs from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type Plugin } from 'vite'

async function readJsonBody(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = []
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk)
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim()
  if (!raw) return {}
  return JSON.parse(raw)
}

function attachVercelResponseHelpers(res: ServerResponse) {
  const wrapped = res as ServerResponse & {
    status: (code: number) => typeof wrapped
    json: (data: unknown) => void
  }

  wrapped.status = (code: number) => {
    res.statusCode = code
    return wrapped
  }

  wrapped.json = (data: unknown) => {
    if (!res.headersSent) {
      res.setHeader('Content-Type', 'application/json; charset=utf-8')
    }
    res.end(JSON.stringify(data))
  }

  return wrapped
}

export function resolveApiHandlerPath(urlPath: string, rootDir: string): string | null {
  const cleanPath = urlPath.split('?')[0].replace(/^\/api\/?/, '').replace(/\/+$/, '')
  if (!cleanPath || cleanPath.includes('..') || cleanPath.startsWith('_')) {
    return null
  }
  const candidate = path.resolve(rootDir, 'api', `${cleanPath}.ts`)
  const apiRoot = path.resolve(rootDir, 'api')
  if (!candidate.startsWith(apiRoot + path.sep)) {
    return null
  }
  return fs.existsSync(candidate) ? candidate : null
}

function vercelApiDevPlugin(mode: string): Plugin {
  return {
    name: 'vercel-api-dev',
    configureServer(server) {
      const env = loadEnv(mode, process.cwd(), '')
      for (const [key, value] of Object.entries(env)) {
        if (process.env[key] === undefined) {
          process.env[key] = value
        }
      }

      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith('/api/')) {
          return next()
        }

        const handlerPath = resolveApiHandlerPath(req.url, import.meta.dirname)
        if (!handlerPath) {
          res.statusCode = 404
          res.setHeader('Content-Type', 'application/json; charset=utf-8')
          res.end(JSON.stringify({ error: `API route not found: ${req.url}` }))
          return
        }

        try {
          const parsedBody =
            req.method && ['POST', 'PUT', 'PATCH'].includes(req.method)
              ? await readJsonBody(req)
              : undefined

          const vercelReq = Object.assign(req, {
            body: parsedBody,
            query: Object.fromEntries(new URL(req.url, 'http://localhost').searchParams),
          })
          const vercelRes = attachVercelResponseHelpers(res)

          const mod = await server.ssrLoadModule(handlerPath)
          if (typeof mod.default !== 'function') {
            throw new Error(`API module ${handlerPath} does not export a default handler.`)
          }
          await mod.default(vercelReq, vercelRes)
        } catch (error) {
          if (!res.headersSent) {
            res.statusCode = 500
            res.setHeader('Content-Type', 'application/json; charset=utf-8')
            res.end(
              JSON.stringify({
                error: error instanceof Error ? error.message : 'Internal dev API error',
              }),
            )
          }
        }
      })
    },
  }
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), vercelApiDevPlugin(mode)],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
}))
