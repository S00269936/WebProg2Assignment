import { Router } from 'express';
import { AuthController } from '../controllers/auth';
import { registerZSchema, loginZSchema } from '../models/admin';
import { validate } from '../middleware/validate.middleware';

const router = Router();
const authController = new AuthController();

router.post('/register', validate(registerZSchema), authController.register); //this route is for registering a new admin
router.post('/login', validate(loginZSchema), authController.login); //this route is for logging in an admin and returning a JWT access token and a refresh token
router.post('/refresh', authController.refresh); //this route is for refreshing the access token using the refresh token
router.post('/logout', authController.logout); //this route is for logging out the user and clearing the refresh token cookie

export default router;