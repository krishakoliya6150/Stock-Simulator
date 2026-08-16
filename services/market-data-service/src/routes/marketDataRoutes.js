import { Router } from 'express';
import * as marketDataController from '../controllers/marketDataController.js';

const router = Router();

router.post('/process-trade', marketDataController.processTrade);
router.get('/', marketDataController.getOverview);
router.get('/stats', marketDataController.getStats);
router.get('/:symbol/trades', marketDataController.getRecentTrades);
router.get('/:symbol', marketDataController.getStock);

export default router;
