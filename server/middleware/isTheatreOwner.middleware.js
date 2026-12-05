import Theatre from '../model/theatre.model.js';
import Show from '../model/show.model.js';

const deny = (res, status, message) => res.status(status).send({ success: false, message });

// Use after requireRole('admin', 'owner'). Admins pass; an owner may only
// touch shows of theatres they own:
//   POST                  the theatre named in the body
//   PUT/DELETE /:showId   the show's current theatre, and for PUT also the
//                         theatre it would be moved to
const isTheatreOwnerMiddleware = async function (req, res, next) {
  try {
    if (req.user?.isAdmin === true) {
      return next();
    }

    const theatreIds = [];
    if (req.params.showId) {
      const show = await Show.findById(req.params.showId).select('theatre');
      if (!show) {
        return deny(res, 404, 'Show not found');
      }
      theatreIds.push(show.theatre);
    }
    if (req.body?.theatre !== undefined) {
      theatreIds.push(req.body.theatre);
    }
    if (theatreIds.length === 0) {
      return deny(res, 400, 'Theatre is required');
    }

    for (const theatreId of theatreIds) {
      const theatre = await Theatre.findById(theatreId).select('name owner');
      if (!theatre || theatre.owner?.toString() !== String(req.user.id)) {
        return deny(res, 403, `You aren't the owner of ${theatre?.name ?? 'this theatre'}`);
      }
    }
    return next();
  } catch (e) {
    const status = e.name === 'CastError' ? 400 : 500;
    return deny(res, status, e.message);
  }
};

export default isTheatreOwnerMiddleware;
