import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { resolveApiHandlerPath } from '../vite.config'

describe('resolveApiHandlerPath', () => {
  const rootDir = path.resolve(import.meta.dirname, '..')

  it('resolves valid /api endpoints', () => {
    const resolved = resolveApiHandlerPath('/api/study-sets/create', rootDir)
    expect(resolved).toBe(path.resolve(rootDir, 'api', 'study-sets', 'create.ts'))
  })

  it('blocks private _lib modules and path traversal', () => {
    expect(resolveApiHandlerPath('/api/_lib/auth', rootDir)).toBeNull()
    expect(resolveApiHandlerPath('/api/../package', rootDir)).toBeNull()
  })

  it('returns null for unknown routes', () => {
    expect(resolveApiHandlerPath('/api/does-not-exist', rootDir)).toBeNull()
  })
})
