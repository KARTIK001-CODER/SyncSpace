import { Router } from 'express';
import { getMe, updateProfile, searchUsers } from '../controllers/user.controller';
import { authMiddleware } from '../middlewares/auth';
import { upload } from '../middlewares/upload';

const router = Router();

router.use(authMiddleware);

router.get('/me', getMe);
router.put('/profile', upload.single('avatar'), updateProfile);
router.get('/search', searchUsers);

export default router;
