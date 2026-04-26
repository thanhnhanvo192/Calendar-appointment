import type { Request, Response } from "express";
import type { CreateAppointmentDTO } from "@calendar/shared";
import type { CalendarService } from "../services/calendarService.js";

type JoinGroupBody = {
  userId?: string;
  groupMeetingId?: string;
};

type ResolveConflictBody = {
  action?: "REPLACE" | "KEEP_BOTH";
  conflictingAppointmentId?: string;
  newAppointment?: CreateAppointmentDTO;
};

type AddReminderBody = {
  time?: string;
  message?: string;
};

export class AppointmentController {
  constructor(private readonly calendarService: CalendarService) {}

  async create(req: Request, res: Response): Promise<void> {
    const dto = req.body as CreateAppointmentDTO;

    if (!dto?.name || dto.name.trim().length === 0) {
      res.status(400).json({ message: "Name is required" });
      return;
    }

    if (typeof dto.duration !== "number" || dto.duration <= 0) {
      res.status(400).json({ message: "Duration must be greater than 0" });
      return;
    }

    const groupMeetingMatch = await this.calendarService.checkGroupMeetingMatch(
      dto.name,
      dto.duration,
    );

    if (groupMeetingMatch.matched && groupMeetingMatch.groupMeeting) {
      res.status(200).json({
        action: "GROUP_MATCH",
        groupMeeting: groupMeetingMatch.groupMeeting,
      });
      return;
    }

    const startTime = new Date(dto.startTime);
    const endTime = new Date(dto.endTime);

    if (Number.isNaN(startTime.getTime()) || Number.isNaN(endTime.getTime())) {
      res.status(400).json({
        message: "startTime and endTime must be valid ISO dates",
      });
      return;
    }

    const conflict = await this.calendarService.checkTimeConflict(
      startTime,
      endTime,
    );

    if (conflict.hasConflict && conflict.conflictingAppointment) {
      res.status(409).json({
        action: "TIME_CONFLICT",
        conflictingAppointment: conflict.conflictingAppointment,
      });
      return;
    }

    const appointment = await this.calendarService.addAppointment(dto);
    res.status(201).json(appointment);
  }

  async joinGroup(req: Request, res: Response): Promise<void> {
    const body = req.body as JoinGroupBody;

    if (!body?.userId || !body.groupMeetingId) {
      res
        .status(400)
        .json({ message: "userId and groupMeetingId are required" });
      return;
    }

    const groupMeeting = await this.calendarService.joinGroupMeeting(
      body.groupMeetingId,
      body.userId,
    );

    if (!groupMeeting) {
      res.status(404).json({ message: "Group meeting not found" });
      return;
    }

    res.status(200).json(groupMeeting);
  }

  async remove(req: Request, res: Response): Promise<void> {
    const appointmentId = String(req.params.id);
    await this.calendarService.removeAppointment(appointmentId);
    res.status(204).send();
  }

  async resolveConflict(req: Request, res: Response): Promise<void> {
    const body = req.body as ResolveConflictBody;

    if (
      !body?.newAppointment ||
      !body.action ||
      !body.conflictingAppointmentId
    ) {
      res.status(400).json({
        message:
          "action, conflictingAppointmentId, and newAppointment are required",
      });
      return;
    }

    if (body.action === "REPLACE") {
      await this.calendarService.removeAppointment(
        body.conflictingAppointmentId,
      );
    }

    const appointment = await this.calendarService.addAppointment(
      body.newAppointment,
    );
    res.status(201).json(appointment);
  }

  async list(req: Request, res: Response): Promise<void> {
    const { start, end } = req.query;

    if (typeof start !== "string" || typeof end !== "string") {
      res
        .status(400)
        .json({ message: "start and end query parameters are required" });
      return;
    }

    const startDate = new Date(start);
    const endDate = new Date(end);

    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
      res
        .status(400)
        .json({ message: "start and end must be valid ISO dates" });
      return;
    }

    const appointments = await this.calendarService.listAppointmentsBetween(
      startDate,
      endDate,
    );
    res.status(200).json(appointments);
  }

  async addReminder(req: Request, res: Response): Promise<void> {
    const appointmentId = String(req.params.id);
    const body = req.body as AddReminderBody;

    if (!body?.time || !body.message?.trim()) {
      res.status(400).json({ message: "time and message are required" });
      return;
    }

    const reminderTime = new Date(body.time);
    if (Number.isNaN(reminderTime.getTime())) {
      res.status(400).json({ message: "time must be a valid ISO date" });
      return;
    }

    const reminder = await this.calendarService.addReminder(
      appointmentId,
      reminderTime,
      body.message.trim(),
    );
    res.status(201).json(reminder);
  }
}
