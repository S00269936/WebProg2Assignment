import { Router } from 'express'; 
import { RentalController } from '../controllers/rentals';
//import { authenticateKey } from '../middleware/auth.middleware';
import {validate} from '../middleware/validate.middleware';
import {createRentalZSchema, updateRentalZSchema}  from '../models/rentals';
import { authenticateJWT } from '../middleware/auth.middleware';

const router = Router();  

const rentalController = new RentalController(); 

router.get('/', authenticateJWT, rentalController.getRentals); 

router.get('/:id', authenticateJWT, rentalController.getRentalById); 

router.post('/', authenticateJWT, validate(createRentalZSchema), rentalController.createRental);

router.put('/:id', authenticateJWT, validate(updateRentalZSchema), rentalController.updateRental);

router.delete('/:id', authenticateJWT, rentalController.deleteRental);

 

export default router;