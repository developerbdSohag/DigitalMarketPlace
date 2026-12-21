import { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";
import { AppError } from "../utils/errors.js";
import { env } from "../config/env.js";

export function notFoundHandler(req: Request, res: Response) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
    code: "NOT_FOUND",
  });
}

export function errorHandler(err: any, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ZodError) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      code: "VALIDATION_ERROR",
      errors: err.errors.map((e) => ({
        field: e.path.join("."),
        message: e.message,
      })),
    });
  }

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
      code: err.code || "APP_ERROR",
    });
  }

  if (err?.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || "field";
    return res.status(409).json({
      success: false,
      message: `A record with this ${field} already exists.`,
      code: "DUPLICATE_KEY",
    });
  }

  if (err?.name === "MulterError") {
    return res.status(400).json({
      success: false,
      message: err.message || "File upload error.",
      code: "UPLOAD_ERROR",
    });
  }

  if (
    err?.name === "MongoServerSelectionError" ||
    err?.name === "MongoNetworkError" ||
    err?.name === "MongoParseError"
  ) {
    return res.status(503).json({
      success: false,
      message:
        "Database temporarily unavailable. Please verify MONGODB_URI and MongoDB Atlas Network Access.",
      code: "DB_CONNECTION_FAILED",
    });
  }

  console.error("[Server Error]", err);
  res.status(err?.statusCode || 500).json({
    success: false,
    message: env.isProd ? "Internal server error" : err?.message || "Internal server error",
    code: "INTERNAL_ERROR",
  });
}
