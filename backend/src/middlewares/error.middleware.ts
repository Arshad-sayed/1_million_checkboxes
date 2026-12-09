import type { ErrorRequestHandler } from "express";

const errorMiddleware: ErrorRequestHandler = (err, req, res, next) => {
  return res.status(500).json({
    success: false,
    message: err instanceof Error ? err.message : "Internal server Error",
  });
};

export default errorMiddleware;
