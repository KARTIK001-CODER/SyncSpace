import { Router } from 'express';
import { getTasks, createTask, updateTask, deleteTask } from '../controllers/task.controller';
import { authMiddleware } from '../middlewares/auth';
import { useIdParamValidation } from '../middlewares/validateParams';

const router = Router();
useIdParamValidation(router);

router.use(authMiddleware);

router.get('/workspace/:workspaceId', getTasks);
router.post('/workspace/:workspaceId', createTask);
router.put('/:taskId', updateTask);
router.delete('/:taskId', deleteTask);

export default router;
