import { Router } from 'express';
import { AuthController } from './auth-controller.js';
import type { AuthService } from './auth-service.js';

export function createAuthRouter(authService: AuthService): Router {
  const controller = new AuthController(authService);
  const router = Router();

  router.post('/register', controller.register);
  router.post('/login', controller.login);

  return router;
}
