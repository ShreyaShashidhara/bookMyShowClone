import Theatre from '../model/theatre.model.js';

// add theatre
export const addTheatre = async (req, res) => {
  try {
    // The caller owns the new theatre; it stays inactive until an admin approves it.
    const { isActive, owner, ...details } = req.body ?? {};
    const newTheatre = new Theatre(details);
    newTheatre.owner = req.user.id;
    const theatreDetails = await newTheatre.save();
    res.status(201).send({
      success: true,
      ...theatreDetails.toObject(),
    });
  } catch (e) {
    res.status(500).send({
      success: false,
      message: e.message,
    });
  }
};

// get theatre by Id
export const getTheatreById = async (req, res) => {
  try {
    const theatreDetails = await Theatre.findById(req.params.theatreId);
    res.send(theatreDetails);
  } catch (e) {
    res.status(500).send({
      success: false,
      message: e.message,
    });
  }
};

// get all theatres
export const getAllTheatre = async (req, res) => {
  try {
    const ownerId = req.query.ownerId;
    const filter = {};
    if (ownerId) {
      filter.owner = ownerId;
    }
    const theatresDetails = await Theatre.find(filter);
    res.send(theatresDetails);
  } catch (e) {
    res.status(500).send({
      success: false,
      message: e.message,
    });
  }
};

// update theatre

// Owners may edit their theatre's details; activating a theatre or moving it
// to another owner is reserved for admins.
const OWNER_EDITABLE_FIELDS = ["name", "location", "phone", "email"];
const ADMIN_EDITABLE_FIELDS = [...OWNER_EDITABLE_FIELDS, "isActive", "owner"];

// Loads the theatre and checks the caller owns it or is an admin.
// Sends the error response itself and returns null when access is denied.
const findManageableTheatre = async (req, res) => {
  const theatre = await Theatre.findById(req.params.theatreId);
  if (!theatre) {
    res.status(404).send({ success: false, message: "Theatre not found" });
    return null;
  }
  const isOwner = theatre.owner?.toString() === String(req.user?.id);
  if (!isOwner && req.user?.isAdmin !== true) {
    res.status(403).send({
      success: false,
      message: "Only the theatre's owner or an admin can change it",
    });
    return null;
  }
  return theatre;
};

export const updateTheatre = async (req, res) => {
  try {
    const theatre = await findManageableTheatre(req, res);
    if (!theatre) {
      return;
    }
    const allowedFields = req.user.isAdmin ? ADMIN_EDITABLE_FIELDS : OWNER_EDITABLE_FIELDS;
    for (const field of allowedFields) {
      if (req.body?.[field] !== undefined) {
        theatre[field] = req.body[field];
      }
    }
    const updatedTheatre = await theatre.save();
    res.send(updatedTheatre);
  } catch (e) {
    const statusCode = e.name === "ValidationError" || e.name === "CastError" ? 400 : 500;
    res.status(statusCode).send({
      success: false,
      message: e.message,
    });
  }
};

// delete theatre

export const deleteTheatre = async (req, res) => {
  try {
    const theatre = await findManageableTheatre(req, res);
    if (!theatre) {
      return;
    }
    await theatre.deleteOne();
    res.send({
        success: true,
    });
  } catch (e) {
    const statusCode = e.name === "CastError" ? 400 : 500;
    res.status(statusCode).send({
      success: false,
      message: e.message,
    });
  }
};

// deactive theatre

// activate theatre