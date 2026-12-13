const jwt = require("jsonwebtoken");
const tokenBlackListModel = require("../models/blacklist.model");
const config = require("../config/config");
const AppError = require("../utils/AppError");


async function authUser(req, res, next) {
    try {
        const token = req.cookies?.token;

        if (!token) {
            return next(new AppError("Token is not available", 401));
        }

        const isTokenIsBlacklisted = await tokenBlackListModel.findOne({ token });

        if (isTokenIsBlacklisted) {
            return next(new AppError("Cookie is not valid", 401));
        }

        const secretKey = config.JWT_KEY || process.env.JWT_KEY;
        const decoded = jwt.verify(token, secretKey);

        req.user = decoded;
        return next();
    } catch (error) {
        if (error.name === "JsonWebTokenError" || error.name === "TokenExpiredError") {
            return next(new AppError("Invalid or expired token", 401));
        }

        return next(error);
    }
}

module.exports = {
    authUser,
};