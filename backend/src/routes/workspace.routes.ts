import { Router } from 'express';
import { z } from 'zod';
import { 
  createWorkspace, 
  getWorkspaces, 
  getWorkspaceDetails, 
  updateWorkspace, 
  deleteWorkspace, 
  inviteMember, 
  getInvitation, 
  acceptInvitation,
  getWorkspaceDashboard
} from '../controllers/workspace.controller';
import { authMiddleware } from '../middlewares/auth';
import { upload } from '../middlewares/upload';
import { useIdParamValidation } from '../middlewares/validateParams';
import { validateBody } from '../middlewares/validate';

const router = Router();
useIdParamValidation(router);

const createWorkspaceSchema = z.object({ name: z.string().min(1).max(100), description: z.string().optional() });
const inviteMemberSchema = z.object({ email: z.string().email() });

// Invitation preview doesn't require auth
router.get('/invitations/:token', getInvitation);

// Authenticated workspace actions
router.use(authMiddleware);

router.post('/', upload.single('icon'), validateBody(createWorkspaceSchema), createWorkspace);
router.get('/', getWorkspaces);
router.get('/:workspaceId', getWorkspaceDetails);
router.put('/:workspaceId', upload.single('icon'), updateWorkspace);
router.delete('/:workspaceId', deleteWorkspace);
router.post('/:workspaceId/invite', validateBody(inviteMemberSchema), inviteMember);
router.post('/invitations/:token/accept', acceptInvitation);
router.get('/:workspaceId/dashboard', getWorkspaceDashboard);

export default router;
