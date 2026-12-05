import express from 'express';
import { addTheatre, deleteTheatre, getAllTheatre, getTheatreById, updateTheatre} from '../controllers/theatre.controller.js';
import authMiddleware from '../middleware/auth.middleware.js';
import requireRole from '../middleware/requireRole.middleware.js';

const router = express.Router();

// Only theatre owners and admins may add or change theatres; members can only browse.
// Update/delete additionally check that an owner owns that theatre (in the controller).
const ownerOrAdmin = [authMiddleware, requireRole('admin', 'owner')];

//add theatre
router.post('/', ...ownerOrAdmin, addTheatre);

//getTheatreById
router.get('/:theatreId', getTheatreById);

//getAllTheatre
//get theatre by Owners
router.get('/', getAllTheatre);

//update theatre
router.put('/:theatreId', ...ownerOrAdmin, updateTheatre);

//delete theatre
router.delete('/:theatreId', ...ownerOrAdmin, deleteTheatre);

export default router;
