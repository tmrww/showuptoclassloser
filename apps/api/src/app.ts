import { Hono, type MiddlewareHandler } from 'hono'
import { cors } from 'hono/cors'
import { basicAuth } from 'hono/basic-auth'
import { defineMiddleware } from 'hono/handler'
import { createRemoteJWKSet, jwtVerify } from 'jose'

import { zValidator } from '@hono/zod-validator'

import { v7 } from 'uuid'

import { createClassSchema, createGroupSchema, createUploadSchema, createUserSchema, type Class, type Group, type Upload, type User } from '@app/shared'
import { storage } from './storage.js'

console.log(createClassSchema.shape);


const app = new Hono()

app.use('*', async (c, next) => {
  return cors({
    origin: (process.env.CORS_ORIGIN as string) ?? 'http://localhost:5173',
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowHeaders: ["Content-Type", "Authorization"]
  })(c, next);
})

// auth
const JWKS = createRemoteJWKSet(new URL(`https://${process.env.SUPABASE_PROJ_ID as string}.supabase.co/auth/v1/.well-known/jwks.json`))
const authenticate = defineMiddleware<{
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

const routes = app
  .get('/', (c) => {
    return c.text('wassup beijing')
  })
  // classes
  .get('/classes', async (c) => {
    return c.json(await storage.listClasses(), 200)
  })
  .post('/classes', zValidator('json', createClassSchema), async (c) => {
    const body = c.req.valid('json')
    const newClass: Class = {
      id: v7(),
      ...body
    }
    return c.json(await storage.createClass(newClass), 201)
  })
  // uploads
  .get('/uploads', async (c) => {
    return c.json(await storage.listUploads(), 200)
  })
  .post('/uploads', zValidator('json', createUploadSchema), async (c) => {
    const body = c.req.valid('json')
    const newUpload: Upload = {
      id: v7(),
      timestamp: new Date().toISOString(),
      ...body
    }
    const uploaded = await storage.createUpload(newUpload);
    if (!uploaded) return c.json({error: "Upload failed."}, 404);
    return c.json(uploaded, 201)
  })
  // users
  .get('/users', async (c, next) => {
    basicAuth({username: (process.env.ADMIN_USER as string), password: (process.env.ADMIN_PASS as string)})
  }, async (c) => {
    return c.json(await storage.listUsers(), 200)
  })
  .post('/users', zValidator('json', createUserSchema), async (c) => {
    const body = c.req.valid('json')
    const newUser: User = {
      id: v7(),
      displayName: body.displayName,
      groups: []
    }
    return c.json(storage.createUser(newUser), 201)
  })
  .get('/users/:id', async (c) => {
    const user = await storage.getUserById(c.req.param('id'))
    if (!user) return c.json({error: "User not found."}, 404)
    return c.json(user, 200)
  })
  // groups
  .get('/groups', async (c, next) => {
    basicAuth({username: (process.env.ADMIN_USER as string), password: (process.env.ADMIN_PASS as string)})
  }, async (c) => {
    return c.json(await storage.listGroups(), 200)
  })
  .post('/groups', authenticate, zValidator('json', createGroupSchema), async (c) => {
    const body = c.req.valid('json')
    const user = await storage.getUserById(c.get('userId'))
    if (!user) return c.json({error: 'User not found.'}, 400)
    const newGroup: Group = {
      id: v7(),
      members: [{
        student: user.id,
        classes: []
      }],
      invites: [],
      ...body
    }
    return c.json(storage.createGroup(newGroup), 201)
  })
  .get('/groups/:id', async (c) => {
    const group = await storage.getGroupById(c.req.param('id'))
    if (!group) return c.json({error: "Group not found."}, 404)
    return c.json(group, 200) // add functionality for public/private groups later
  })

export type AppType = typeof routes;
export default routes
