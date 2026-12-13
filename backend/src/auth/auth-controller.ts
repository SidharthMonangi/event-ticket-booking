import type { Request, Response } from 'express';
import { parseBody } from '../shared/http/validate.js';
import { registerSchema } from './auth-schemas.js';
import type { AuthService, LoginInput } from './auth-service.js';

/** HTTP adapter for auth: validates requests, calls the service, shapes responses. */
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  register = async (req: Request, res: Response): Promise<void> => {
    const input = parseBody(registerSchema, req.body);
    const user = await this.authService.register(input);
    res.status(201).json({ user });
  };

  login = async (req: Request, res: Response): Promise<void> => {
    const { token, user } = await this.authService.login(req.body as LoginInput);
    res.json({ token, user });
  };
}
