import { Router } from 'express'; 
import { BikeController } from '../controllers/bikes'; 
//import { authenticateKey } from '../middleware/auth.middleware';
import {validate} from '../middleware/validate.middleware';
import {createBikeZSchema}  from '../models/bike';
import {updateBikeZSchema} from '../models/bike';
import { authenticateJWT } from '../middleware/auth.middleware';

const router = Router();  

const bikeController = new BikeController(); 

router.get('/', authenticateJWT, bikeController.getBikes); 

router.get('/:id', authenticateJWT, bikeController.getBikeById); 

router.post('/', authenticateJWT, validate(createBikeZSchema), bikeController.createBike);

router.put('/:id', authenticateJWT, validate(updateBikeZSchema), bikeController.updateBike);

router.delete('/:id', authenticateJWT, bikeController.deleteBike);

 

export default router;