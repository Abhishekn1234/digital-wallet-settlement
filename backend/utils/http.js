const asyncHandler = (handler) => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);

const success = (res, data, status = 200, message = "Success") =>
  res.status(status).json({ success: true, message, data });

const httpError = (message, statusCode = 400) =>
  Object.assign(new Error(message), { statusCode });

const pagination = (query) => {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(
    100,
    Math.max(1, Number.parseInt(query.limit, 10) || 20),
  );
  return { page, limit, skip: (page - 1) * limit };
};

module.exports = { asyncHandler, success, httpError, pagination };
