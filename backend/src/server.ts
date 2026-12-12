import 'dotenv/config';
import { createApp } from './app.js';
import { loadEnv } from './config/env.js';

// Composition root: the only place that reads process.env and wires real dependencies.
const env = loadEnv(process.env);
const app = createApp({ corsOrigin: env.CORS_ORIGIN });

app.listen(env.PORT, () => {
  console.log(`API listening on http://localhost:${env.PORT}`);
});
