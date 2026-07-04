import { Router } from 'express';
import { getNotifications, markAllRead } from '../controllers/notification.controller';
import { authMiddleware } from '../middlewares/auth';

const router = Router();

router.use(authMiddleware);

router.get('/', getNotifications);
router.post('/read-all', markAllRead);

export default router;
