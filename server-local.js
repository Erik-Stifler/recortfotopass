// server-local.js
// server-local.js
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local', override: true });

import express from 'express';
import { createServer as createViteServer } from 'vite';
import portraitHandler from './api/portrait.js';
const app = express();
app.use(express.json({ limit: '15mb' }));

// Endpoint local /api/portrait reutilizando tu función api/portrait.js
app.post('/api/portrait', async (req, res) => {
  await portraitHandler(req, res);
});

const vite = await createViteServer({
  server: { middlewareMode: true },
  appType: 'spa',
});

app.use(vite.middlewares);

const PORT = 3001;
app.listen(PORT, () => {
  console.log(`Servidor local listo en http://localhost:${PORT}`);
});