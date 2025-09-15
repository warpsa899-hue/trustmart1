const express = require('express');

const router = express.Router();
const walletController = require('../../controllers/walletController');
const authGuard = require('../../middlewares/authGuard');

/**
 * @swagger
 * tags:
 *   name: Wallets
 *   description: Digital wallet operations
 */

router.get('/', authGuard, walletController.get);
router.get('/me', authGuard, walletController.getMyWallet);
router.post('/topup', authGuard, walletController.topup);

module.exports = router;
