import type { Request, Response } from 'express';
import type { AuthService, RegisterInput } from './auth-service.js';

/** HTTP adapter for auth: translates requests to service calls and results to responses. */
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  register = async (req: Request, res: Response): Promise<void> => {
    const user = await this.authService.register(req.body as RegisterInput);
    res.status(201).json({ user });
  };
}
