import { Prisma } from "@prisma/client";
import type { ErrorRequestHandler } from "express";

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2025") {
      res.status(404).json({ error: "Resource not found", statusCode: 404 });
      return;
    }

    if (error.code === "P2002") {
      res
        .status(409)
        .json({ error: "Unique constraint violation", statusCode: 409 });
      return;
    }
  }

  const statusCode = 500;
  const message =
    error instanceof Error ? error.message : "Internal Server Error";

  res.status(statusCode).json({ error: message, statusCode });
};
