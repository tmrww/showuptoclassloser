import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { env } from 'hono/adapter'

import { zValidator } from '@hono/zod-validator'

import { v7 } from 'uuid'

import { createClassSchema, createUploadSchema, type Class, type Upload } from '@app/shared'
import { storage } from './storage.js'

console.log(createClassSchema.shape);

const app = new Hono()

app.use('*', async (c, next) => {
  return cors({
    origin: (env(c).CORS_ORIGIN as string) ?? 'http://localhost:5173',
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowHeaders: ["Content-Type", "Authorization"]
  })(c, next);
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
    const body = c.req.valid('json');
    const newUpload: Upload = {
      id: v7(),
      timestamp: new Date().toISOString(),
      ...body
    }
    const uploaded = await storage.createUpload(newUpload);
    if (!uploaded) return c.json({error: "Upload failed."}, 404);
    return c.json(uploaded, 201)
  })

export type AppType = typeof routes;
export default routes
