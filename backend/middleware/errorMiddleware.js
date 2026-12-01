const errorMiddleware = (err, req, res, next) => {
  const statusCode =
    err.statusCode ||
    err.status ||
    (err.name === "ValidationError"
      ? 400
      : err.name === "CastError"
        ? 400
        : err.code === 11000
          ? 409
          : 500);
  if (statusCode >= 500) console.error(err);

  res.status(statusCode).json({
    success: false,
    message:
      statusCode >= 500 && process.env.NODE_ENV === "production"
        ? "Internal server error"
        : err.message || "Internal server error",
  });
};

module.exports = errorMiddleware;
