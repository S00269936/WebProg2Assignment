import { Router } from 'express';
import { AuthController } from '../controllers/auth';
import { registerZSchema } from '../models/admin';
import { validate } from '../middleware/validate.middleware';

const router = Router();
const authController = new AuthController();

router.post('/register', validate(registerZSchema), authController.register);

export default router;