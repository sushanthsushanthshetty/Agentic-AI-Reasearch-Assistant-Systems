// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  console.error(err);
  if (err.name === 'CastError') {
    return res.status(400).json({ success: false, error: 'Invalid ID format' });
  }
  const status = err.status || 500;
  res.status(status).json({ success: false, error: err.message || 'Internal server error' });
}
module.exports = errorHandler;
