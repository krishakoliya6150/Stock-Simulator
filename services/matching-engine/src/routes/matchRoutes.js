import { Router } from 'express';
import * as matchController from '../controllers/matchController.js';

const router = Router();

router.post('/', matchController.matchOrder);
router.post('/cancel', matchController.cancelOrder);

export default router;
