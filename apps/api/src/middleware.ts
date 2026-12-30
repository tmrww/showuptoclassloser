import { defineMiddleware } from 'hono/handler'
import { createRemoteJWKSet, jwtVerify } from 'jose'
import { storage } from './storage.js'
import type { User } from '@app/shared'

// auth
const JWKS = createRemoteJWKSet(new URL(`https://${process.env.SUPABASE_PROJ_ID as string}.supabase.co/auth/v1/.well-known/jwks.json`))
export const authenticate = defineMiddleware<{
  Variables: {'userId': string}
}>(async (c, next) => {
  const authHeader = c.req.header('Authorization')
  if (!authHeader?.startsWith('Bearer ')) return c.json({error: "Missing authentication token"}, 401)
  
  const token = authHeader.slice(7)
  try {
    const { payload } = await jwtVerify(token, JWKS, { issuer: `https://${process.env.SUPABASE_PROJ_ID}.supabase.co/auth/v1`, audience: 'authenticated' })
    const userId = payload.sub
    if (!userId) return c.json({error: 'Missing user id'}, 401)
    if (!await storage.getUserById(userId)) return c.json({error: 'User does not exist'}, 401)
    c.set('userId', userId)
    await next()
  } catch (e) {
    return c.json({ error: "Invalid or expired token" }, 401);
  }
})

export const matchesGroup = defineMiddleware<{Variables:{userId:string}}, '/groups/:group_id/*'>(async (c, next) => {
    const user = await storage.getUserById(c.get('userId'))
    if (!user?.groups.includes(c.req.param('group_id'))) return c.json({error: 'User not in group.'}, 403)
    await next()
})