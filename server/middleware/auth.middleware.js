import jwt from "jsonwebtoken";
import User from "../model/user.model.js";

// Verifies the bearer token, then loads the user's current roles from the
// database. Roles are not taken from the token, so granting or revoking admin
// or owner access takes effect at once instead of when the token expires.
const authMiddleware = async function (req, res, next) {
    let userData;
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader?.startsWith("Bearer ")) {
            return res.status(401).json({ message: "Authorization token missing" });
        }

        const jwtToken = authHeader.split(" ")[1];
        userData = jwt.verify(jwtToken, process.env.JWT_SECRET);
    } catch (error) {
        return res.status(401).json({ message: "Invalid token" });
    }

    try {
        const id = userData.userId || userData._id || userData.id;
        const user = await User.findById(id).select("isAdmin isOwner");
        if (!user) {
            return res.status(401).json({ message: "Account no longer exists" });
        }
        req.user = {
            ...userData,
            id: String(user._id),
            userId: String(user._id),
            isAdmin: user.isAdmin === true,
            isOwner: user.isOwner === true,
        };
        next();
    } catch (error) {
        const status = error.name === "CastError" ? 401 : 500;
        return res.status(status).json({ message: status === 401 ? "Invalid token" : error.message });
    }
};

export default authMiddleware;
