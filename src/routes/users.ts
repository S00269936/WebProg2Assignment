import { Router } from 'express';
import { UserController } from '../controllers/users';
import { validate } from '../middleware/validate.middleware';
import { createUserZSchema, updateUserZSchema } from '../models/user';
import { authenticateJWT } from '../middleware/auth.middleware';

const router = Router();
const userController = new UserController();

router.get('/', authenticateJWT, userController.getUsers);
router.get('/:id', authenticateJWT, userController.getUserById);
router.post('/', authenticateJWT, validate(createUserZSchema), userController.createUser);
router.put('/:id', authenticateJWT, validate(updateUserZSchema), userController.updateUser);
router.delete('/:id', authenticateJWT, authenticateJWT, userController.deleteUser);

export default router;