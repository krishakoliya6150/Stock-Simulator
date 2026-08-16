import { Router } from 'express';
import * as orderController from '../controllers/orderController.js';

const router = Router();

router.post('/process-trade', orderController.processTrade);
router.post('/', orderController.placeOrder);
router.get('/', orderController.getOrders);
router.get('/active', orderController.getActiveOrders);
router.get('/:orderId', orderController.getOrder);
router.delete('/:orderId', orderController.cancelOrder);

export default router;
