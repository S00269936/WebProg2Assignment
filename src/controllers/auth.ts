import { Request, Response } from 'express';
import { AuthService } from '../services/auth';

const authService = new AuthService();

export class AuthController {
  /**
   * @openapi
   * /auth/register:
   *   post:
   *     summary: Register a new admin
   *     tags:
   *       - Auth
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             $ref: '#/components/schemas/RegisterInput'
   *     responses:
   *       201:
   *         description: Admin created
   *       400:
   *         description: Validation failed
   *       409:
   *         description: Admin already exists
   *       500:
   *         description: Internal server error
   */
  register = async (req: Request, res: Response): Promise<void> => {
    const { name, email, password } = req.body;
    const admin = await authService.register(name, email, password);
    res.status(201).json(admin);
  };
}