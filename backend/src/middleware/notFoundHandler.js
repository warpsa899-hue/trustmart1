/**
 * 404 Not Found handler middleware
 */
const notFoundHandler = (req, res) => {
  res.status(404).json({
    status: 'fail',
    message: `Cannot find ${req.originalUrl} on this server`
  });
};

module.exports = notFoundHandler;