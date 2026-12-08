// Forwards errors from async route handlers to Express instead of crashing Node
module.exports = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
