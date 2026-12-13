import 'dotenv/config';
import { createApp } from './app.js';
import { AuthService } from './auth/auth-service.js';
import { BcryptPasswordHasher } from './auth/bcrypt-password-hasher.js';
import { PrismaUserRepository } from './auth/prisma-user-repository.js';
import { loadEnv } from './config/env.js';
import { createPrismaClient } from './shared/database/prisma-client.js';

// Composition root: the only place that reads process.env and wires real dependencies.
const env = loadEnv(process.env);
const prisma = createPrismaClient(env.DATABASE_URL);

const authService = new AuthService(new PrismaUserRepository(prisma), new BcryptPasswordHasher());
const app = createApp({ corsOrigin: env.CORS_ORIGIN, authService });

app.listen(env.PORT, () => {
  console.log(`API listening on http://localhost:${env.PORT}`);
});
