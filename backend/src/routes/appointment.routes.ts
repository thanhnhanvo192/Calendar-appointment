import { Router } from "express";
import type { NextFunction, Request, Response } from "express";
import { AppointmentController } from "../controllers/appointmentController.js";
import type { CalendarService } from "../services/calendarService.js";

type AsyncRouteHandler = (
  req: Request,
  res: Response,
  next: NextFunction,
) => Promise<void>;

function asyncHandler(handler: AsyncRouteHandler) {
  return (req: Request, res: Response, next: NextFunction) => {
    void handler(req, res, next).catch(next);
  };
}

export function createAppointmentRouter(
  calendarService: CalendarService,
): Router {
  const router = Router();
  const controller = new AppointmentController(calendarService);

  router.get(
    "/",
    asyncHandler(async (req, res) => controller.list(req, res)),
  );
  router.post(
    "/",
    asyncHandler(async (req, res) => controller.create(req, res)),
  );
  router.post(
    "/:id/join-group",
    asyncHandler(async (req, res) => controller.joinGroup(req, res)),
  );
  router.post(
    "/:id/resolve-conflict",
    asyncHandler(async (req, res) => controller.resolveConflict(req, res)),
  );
  router.post(
    "/:id/reminders",
    asyncHandler(async (req, res) => controller.addReminder(req, res)),
  );
  router.delete(
    "/:id",
    asyncHandler(async (req, res) => controller.remove(req, res)),
  );

  return router;
}
