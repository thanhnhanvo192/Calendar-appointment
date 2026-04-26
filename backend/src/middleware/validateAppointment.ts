import type { NextFunction, Request, Response } from "express";
import { z } from "zod";

const createAppointmentSchema = z
  .object({
    name: z.string().trim().min(1, "Appointment name is required"),
    duration: z
      .number({ invalid_type_error: "Duration must be greater than 0" })
      .int("Duration must be greater than 0")
      .positive("Duration must be greater than 0"),
    startTime: z.string().datetime(),
    endTime: z.string().datetime(),
    location: z.string().optional(),
    hasReminder: z.boolean().optional(),
    reminderTime: z.string().datetime().optional(),
    reminderMessage: z.string().optional(),
  })
  .superRefine((value, context) => {
    const start = new Date(value.startTime);
    const end = new Date(value.endTime);

    if (end <= start) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["endTime"],
        message: "End time must be after start time",
      });
    }

    if (value.hasReminder && !value.reminderTime) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["reminderTime"],
        message: "reminderTime is required when hasReminder is true",
      });
    }
  });

export function validateAppointment(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const result = createAppointmentSchema.safeParse(req.body);

  if (!result.success) {
    res.status(400).json({
      errors: result.error.issues.map((issue) => ({
        field: issue.path.join(".") || "body",
        message: issue.message,
      })),
    });
    return;
  }

  req.body = result.data;
  next();
}
