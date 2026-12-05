import requireRole from './requireRole.middleware.js';

// Admins only (roles come from the database via authMiddleware).
const isAdminMiddleware = requireRole('admin');

export default isAdminMiddleware;
