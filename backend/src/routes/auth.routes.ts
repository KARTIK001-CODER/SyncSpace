import { Router } from 'express';
import { z } from 'zod';
import { register, login, refreshToken, forgotPassword, resetPassword } from '../controllers/auth.controller';
import { upload } from '../middlewares/upload';
import { validateBody } from '../middlewares/validate';
import { rateLimiter } from '../middlewares/rateLimiter';

const router = Router();

const registerSchema = z.object({
  username: z.string().min(3).max(30).regex(/^[a-zA-Z0-9_]+$/, 'Username must be alphanumeric'),
  email: z.string().email(),
  password: z.string().min(6),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1),
});

const forgotPasswordSchema = z.object({
  email: z.string().email(),
});

const resetPasswordSchema = z.object({
  token: z.string().min(1),
  password: z.string().min(6),
});

router.post('/register', rateLimiter(5, 60000), upload.single('avatar'), validateBody(registerSchema), register);
router.post('/login', rateLimiter(10, 60000), validateBody(loginSchema), login);
router.post('/refresh-token', rateLimiter(10, 60000), validateBody(refreshTokenSchema), refreshToken);
router.post('/forgot-password', rateLimiter(3, 60000), validateBody(forgotPasswordSchema), forgotPassword);
router.post('/reset-password', rateLimiter(5, 60000), validateBody(resetPasswordSchema), resetPassword);

export default router;
