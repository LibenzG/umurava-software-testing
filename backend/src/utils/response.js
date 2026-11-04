/**
 * Standardized JSON API Response Helpers
 * Ensures every endpoint returns a predictable and clean structure
 * ideal for university presentations and client consumption.
 */

export const successResponse = (res, statusCode = 200, message = 'Success', data = null) => {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  });
};

export const errorResponse = (res, statusCode = 500, message = 'An error occurred', error = null) => {
  return res.status(statusCode).json({
    success: false,
    message,
    error: error || undefined,
  });
};
