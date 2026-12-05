import User from "../model/user.model.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

// Fields a user may set on their own account. isAdmin and isOwner are deliberately absent.
const SELF_EDITABLE_FIELDS = ["name", "email", "phone", "password"];

const pick = (source, keys) =>
  Object.fromEntries(
    keys.filter((key) => source?.[key] !== undefined).map((key) => [key, source[key]])
  );

const toPublicUser = (user) => {
  const { password, ...rest } = user.toObject();
  return rest;
};

const canManageUser = (req, userId) =>
  req.user?.isAdmin === true || String(req.user?.id) === String(userId);

// GET /api/user (requires auth): the logged-in user's own profile
export const getUserDetail = async (req, res) => {
  try {
    const userDetail = await User.findById(req.user.id);
    if (!userDetail) {
      return res.status(404).json({ message: "User not found" });
    }
    res.status(200).send(userDetail);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};

// POST /api/user: public sign-up. Never accepts isAdmin from the request.
export const createUser = async (req, res) => {
  try {
    const userData = pick(req.body, SELF_EDITABLE_FIELDS);
    const newUser = await User.create({ ...userData, isAdmin: false, isOwner: false });
    res.status(200).send(toPublicUser(newUser));
  } catch (e) {
    console.error("Failed to create user:", e.message);
    const statusCode = e.name === "ValidationError" || e.code === 11000 ? 400 : 500;
    res.status(statusCode).json({
      error: e.name,
      message: e.code === 11000 ? "An account with this email already exists" : e.message,
    });
  }
};

// PUT /api/user/:userId (requires auth): own account, or any account for admins
export const updateUser = async (req, res) => {
  try {
    const userId = req.params.userId;
    if (!canManageUser(req, userId)) {
      return res.status(403).json({ message: "You can only update your own account" });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const allowedFields = req.user.isAdmin
      ? [...SELF_EDITABLE_FIELDS, "isAdmin", "isOwner"]
      : SELF_EDITABLE_FIELDS;
    user.set(pick(req.body, allowedFields));
    // save() (unlike updateOne) runs validation and the password-hashing hook
    await user.save();
    res.status(200).send(toPublicUser(user));
  } catch (e) {
    const statusCode = e.name === "ValidationError" || e.name === "CastError" ? 400 : 500;
    res.status(statusCode).json({ message: e.message });
  }
};

// DELETE /api/user/:userId (requires auth): own account, or any account for admins
export const deleteUser = async (req, res) => {
  try {
    const userId = req.params.userId;
    if (!canManageUser(req, userId)) {
      return res.status(403).json({ message: "You can only delete your own account" });
    }
    const deletedUser = await User.findByIdAndDelete(userId);
    if (!deletedUser) {
      return res.status(404).json({ message: "User not found" });
    }
    res.status(200).send({ success: true });
  } catch (e) {
    const statusCode = e.name === "CastError" ? 400 : 500;
    res.status(statusCode).json({ message: e.message });
  }
};

export const login = async (req, res) => {
  const { email, password, isAdmin } = req.body;
  if (!email || !password) {
    return res.status(400).json({ message: "Email and password are required" });
  }

  const user = await User.findOne({ email }).select("+password");
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }
  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    return res.status(401).json({ message: "Invalid credentials" });
  }

  if (!process.env.JWT_SECRET) {
    return res.status(500).json({ message: "JWT secret is not configured" });
  }

  const jwtToken = jwt.sign(
    { userId: user._id, email: user.email, isAdmin: user.isAdmin, isOwner: user.isOwner === true },
    process.env.JWT_SECRET,
    { expiresIn: "1d" }
  );

  res.set("Authorization", `Bearer ${jwtToken}`);
  res.status(200).json({ message: "Login successful", token: jwtToken, user: toPublicUser(user) });
};
