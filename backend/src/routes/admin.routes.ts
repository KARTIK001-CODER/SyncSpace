import { Router } from 'express';
import { getStats, getAllWorkspaces, getAllUsers, deleteUser } from '../controllers/admin.controller';
import { authMiddleware, adminMiddleware } from '../middlewares/auth';
import { useIdParamValidation } from '../middlewares/validateParams';

const router = Router();
useIdParamValidation(router);

router.use(authMiddleware);
router.use(adminMiddleware);

router.get('/stats', getStats);
router.get('/workspaces', getAllWorkspaces);
router.get('/users', getAllUsers);
router.delete('/users/:userIdToDelete', deleteUser);

export default router;
