import { Router } from 'express';
import * as orderBookController from '../controllers/orderBookController.js';

const router = Router();

router.get('/', orderBookController.getAllOrderBooksHandler);
router.get('/:symbol', orderBookController.getOrderBook);

export default router;
