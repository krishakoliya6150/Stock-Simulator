import { Router } from 'express';
import * as portfolioController from '../controllers/portfolioController.js';

const router = Router();

router.post('/seed-holdings', portfolioController.seedHoldings);
router.get('/:userId/trades', portfolioController.getTradeHistory);
router.get('/:userId', portfolioController.getPortfolio);
router.post('/process-trade', portfolioController.processTrade);
router.post('/init', portfolioController.initPortfolio);
router.post('/validate/buy', portfolioController.validateBuy);
router.post('/validate/sell', portfolioController.validateSell);

export default router;
