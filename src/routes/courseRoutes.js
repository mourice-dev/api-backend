import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { create, index } from '../controllers/courseController.js';
const router = Router();
router.use(requireAuth);
router.get('/', index);
router.post('/', create);
export default router;
