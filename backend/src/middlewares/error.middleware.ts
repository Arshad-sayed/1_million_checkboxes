import type { ErrorRequestHandler } from "express";

const errorMiddleware: ErrorRequestHandler = (err, req, res, next) => {
  const statusCode = err instanceof SyntaxError ? 400 : 500;
  return res.status(statusCode).json({
    success: false,
    message: err instanceof Error ? err.message : "Internal server Error",
  });
};

export default errorMiddleware;
