import { Router } from 'express';
import * as authController from '../controllers/authController.js';
import { authenticate } from '../middlewares/authMiddleware.js';

const router = Router();

router.post('/register', authController.register);
router.post('/login', authController.login);
router.post('/logout', authenticate, authController.logout);
router.get('/profile', authenticate, authController.getProfile);
router.put('/profile', authenticate, authController.updateProfile);
router.get('/verify', authenticate, authController.verifyAuth);

router.get('/watchlist', authenticate, authController.getWatchlist);
router.post('/watchlist', authenticate, authController.addWatchlist);
router.delete('/watchlist/:symbol', authenticate, authController.removeWatchlist);

router.get('/alerts', authenticate, authController.getAlerts);
router.post('/alerts', authenticate, authController.createPriceAlert);
router.delete('/alerts/:alertId', authenticate, authController.deletePriceAlert);

router.get('/internal/users/:userId/alerts', authController.getUserAlerts);

export default router;
