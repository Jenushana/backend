const jwt = require("jsonwebtoken");
const { User, UserRole } = require("../models");
require("dotenv").config();

const verifyToken = async (req, res, next) => {
    const token = req.headers["authorization"]?.split(" ")[1];

    if (!token) {
        return res.status(403).json({ message: "No token provided" });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET || "secret");
        req.userId = decoded.id;

        // Fetch user and role to attach to request for access control
        const user = await User.findByPk(req.userId, {
            include: [{ model: UserRole, as: "userRole" }]
        });

        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        if (!user.userRole) {
            console.error("userRole missing for user:", user.id);
            return res.status(403).json({ message: "User has no role assigned" });
        }

        req.user = user;
        req.role = user.userRole.role;
        next();
    } catch (error) {
        console.error("Auth Middleware Error:", error);
        return res.status(401).json({ message: "Unauthorized" });
    }
};

const roleHierarchy = {
    "USER": 1,
    "MANAGER": 2,
    "ADMIN": 3,
    "DEVELOPER": 4
};

const authorize = (minRole) => {
    return (req, res, next) => {
        const userRoleLevel = roleHierarchy[req.role];
        const minRoleLevel = roleHierarchy[minRole];

        if (userRoleLevel >= minRoleLevel) {
            next();
        } else {
            res.status(403).json({ message: "Require " + minRole + " Role!" });
        }
    };
};

module.exports = { verifyToken, authorize };
