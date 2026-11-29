import express from 'express';
import { createUser, deleteUser, getUserDetail, login, updateUser } from '../controllers/user.controller.js';
import authMiddleware from '../middleware/auth.middleware.js';

const router = express.Router();

router.post('/login', login);

router.get('/', authMiddleware, getUserDetail);

router.post('/', createUser);

router.put('/:userId', authMiddleware, updateUser);

router.delete('/:userId', authMiddleware, deleteUser);

export default router;