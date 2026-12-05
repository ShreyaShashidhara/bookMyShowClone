import express from 'express';
import { addShow, getShowById, getShowByFilter, updateShow, deleteShow } from '../controllers/show.controller.js';
import AuthMiddleware from '../middleware/auth.middleware.js';
import requireRole from '../middleware/requireRole.middleware.js';
import isTheatreOwnerMiddleware from '../middleware/isTheatreOwner.middleware.js';

const router = express.Router();

// Shows are managed by the theatre's owner (or an admin); members can only view them.
const canManageShow = [AuthMiddleware, requireRole('admin', 'owner'), isTheatreOwnerMiddleware];

// Add show
router.post('/', ...canManageShow, addShow);

// Update show
router.put('/:showId', ...canManageShow, updateShow);

// delete show
router.delete('/:showId', ...canManageShow, deleteShow);

// get show by Id
router.get('/:showId', getShowById);

// get all show by movie
// get all show by theatre
router.get('/', getShowByFilter);

export default router;
