const AppError = require("../utils/AppError");

const handleCastErrorDB = (err) => {
  return new AppError(`Invalid ${err.path}: ${err.value}`, 400);
};

const handleDuplicateFieldsDB = (err) => {
  const field = Object.keys(err.keyValue || {})[0] || "field";
  return new AppError(`Duplicate value for ${field}. Please use another value.`, 409);
};

const handleValidationErrorDB = (err) => {
  const messages = Object.values(err.errors || {}).map((el) => el.message);
  return new AppError(`Validation failed: ${messages.join(". ")}`, 400);
};

const handleJWTError = () => {
  return new AppError("Invalid token. Please log in again.", 401);
};

const handleJWTExpiredError = () => {
  return new AppError("Your token has expired. Please log in again.", 401);
};

const handleMulterError = (err) => {
  if (err.code === "LIMIT_FILE_SIZE") {
    return new AppError("Uploaded file size exceeds the 3MB limit.", 400);
  }
  if (err.code === "LIMIT_UNEXPECTED_FILE") {
    return new AppError("Unexpected file field in upload request.", 400);
  }
  return new AppError(err.message || "File upload error.", 400);
};

const errorMiddleware = (err, req, res, next) => {
  let error = err instanceof AppError ? err : { ...err };
  error.message = err.message;
  error.statusCode =
    err.statusCode || (err.message === "Not allowed by CORS" ? 403 : 500);
  error.isOperational =
    err instanceof AppError ? true : Boolean(err.isOperational);

  if (err.name === "CastError") error = handleCastErrorDB(err);
  if (err.code === 11000) error = handleDuplicateFieldsDB(err);
  if (err.name === "ValidationError") error = handleValidationErrorDB(err);
  if (err.name === "JsonWebTokenError") error = handleJWTError();
  if (err.name === "TokenExpiredError") error = handleJWTExpiredError();
  if (err.name === "MulterError") error = handleMulterError(err);

  if (res.headersSent) {
    return next(err);
  }

  const isProd = process.env.NODE_ENV === "production";

  if (!error.isOperational) {
    console.error("UNEXPECTED ERROR:", err);
  }

  return res.status(error.statusCode).json({
    success: false,
    message:
      isProd && !error.isOperational
        ? "Something went wrong on the server."
        : error.message || "Internal Server Error",
    ...(isProd ? {} : { stack: err.stack }),
  });
};

module.exports = errorMiddleware;