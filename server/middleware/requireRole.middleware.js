// Use after authMiddleware, which loads the user's current roles.
// Lets the request through only if the user has one of the given roles:
//   requireRole('admin')            admins only
//   requireRole('admin', 'owner')   admins and theatre owners
// Members who only book tickets have neither role and get 403.
const requireRole = (...roles) => (req, res, next) => {
  const allowed =
    (roles.includes('admin') && req.user?.isAdmin === true) ||
    (roles.includes('owner') && req.user?.isOwner === true);
  if (allowed) {
    return next();
  }
  const who = roles.includes('owner') ? 'theatre owners and admins' : 'admins';
  return res.status(403).send({ success: false, message: `Access denied. Only ${who} can do this.` });
};

export default requireRole;
