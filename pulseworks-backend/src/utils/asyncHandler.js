// Wrap async route handlers so rejected promises pass to the global error middleware
export function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
