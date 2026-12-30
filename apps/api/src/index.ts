import { serve } from '@hono/node-server';
import app from './app.js';

serve(
  {
    hostname: '0.0.0.0',
    fetch: app.fetch,
    port: Number(process.env.PORT) || 3000,
  },
  (info) => {
    console.log(`Server is running on http://localhost:${info.port}`);
  },
);
