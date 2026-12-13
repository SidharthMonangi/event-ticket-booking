import 'dotenv/config';
import { createApp } from './app.js';
import { AuthService } from './auth/auth-service.js';
import { BcryptPasswordHasher } from './auth/bcrypt-password-hasher.js';
import { JwtTokenService } from './auth/jwt-token-service.js';
import { PrismaUserRepository } from './auth/prisma-user-repository.js';
import { loadEnv } from './config/env.js';
import { EventService } from './events/event-service.js';
import { PrismaEventRepository } from './events/prisma-event-repository.js';
import { createPrismaClient } from './shared/database/prisma-client.js';

// Composition root: the only place that reads process.env and wires real dependencies.
const env = loadEnv(process.env);
const prisma = createPrismaClient(env.DATABASE_URL);

const tokenService = new JwtTokenService(env.JWT_SECRET);
const authService = new AuthService(
  new PrismaUserRepository(prisma),
  new BcryptPasswordHasher(),
  tokenService,
);
const eventService = new EventService(new PrismaEventRepository(prisma));
const app = createApp({ corsOrigin: env.CORS_ORIGIN, authService, eventService, tokenService });

app.listen(env.PORT, () => {
  console.log(`API listening on http://localhost:${env.PORT}`);
});
