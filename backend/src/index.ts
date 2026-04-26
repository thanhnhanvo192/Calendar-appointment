import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import type { ErrorRequestHandler } from "express";
import { PrismaClient } from "@prisma/client";
import { CalendarService } from "./services/calendarService.js";
import { createAppointmentRouter } from "./routes/appointment.routes.js";

dotenv.config();

const app = express();
const port = Number(process.env.PORT ?? 4000);
const prisma = new PrismaClient();
const calendarService = new CalendarService(prisma);
const apiRouter = express.Router();

app.use(
  cors({
    origin: ["http://localhost:3000", "http://localhost:5173"],
  }),
);
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

apiRouter.use("/appointments", createAppointmentRouter(calendarService));
app.use("/api", apiRouter);

const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  const statusCode =
    typeof (error as { statusCode?: unknown })?.statusCode === "number"
      ? (error as { statusCode: number }).statusCode
      : 500;

  const message =
    error instanceof Error ? error.message : "Internal Server Error";

  res.status(statusCode).json({ error: message, statusCode });
};

app.use(errorHandler);

app.listen(port, () => {
  console.log(`Backend listening on port ${port}`);
});
