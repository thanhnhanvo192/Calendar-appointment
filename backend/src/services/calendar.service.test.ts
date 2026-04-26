import { jest } from "@jest/globals";
import { PrismaClient } from "@prisma/client";
import type { CreateAppointmentDTO } from "@calendar/shared";
import { CalendarService } from "./calendarService.js";

type MockAppointmentRecord = {
  id: string;
  name: string;
  location: string | null;
  startTime: Date;
  endTime: Date;
  duration: number;
  createdAt: Date;
  reminders: Array<{
    id: string;
    appointmentId: string;
    time: Date;
    message: string;
  }>;
  groupMeeting: { id: string } | null;
};

const mockPrisma = {
  groupMeeting: {
    findFirst: jest.fn(),
    findUnique: jest.fn(),
  },
  appointment: {
    findFirst: jest.fn(),
  },
  $transaction: jest.fn(),
};

const mockTx = {
  appointment: {
    create: jest.fn(),
  },
};

jest.mock("@prisma/client", () => ({
  PrismaClient: jest.fn(() => mockPrisma),
}));

function buildAppointmentRecord(
  overrides: Partial<MockAppointmentRecord> = {},
): MockAppointmentRecord {
  return {
    id: "appointment-1",
    name: "Planning Session",
    location: "Room A",
    startTime: new Date("2026-04-27T09:00:00.000Z"),
    endTime: new Date("2026-04-27T09:30:00.000Z"),
    duration: 30,
    createdAt: new Date("2026-04-27T08:00:00.000Z"),
    reminders: [],
    groupMeeting: null,
    ...overrides,
  };
}

function buildCreateDto(
  overrides: Partial<CreateAppointmentDTO> = {},
): CreateAppointmentDTO {
  return {
    name: "Planning Session",
    location: "Room A",
    startTime: "2026-04-27T09:00:00.000Z",
    endTime: "2026-04-27T09:30:00.000Z",
    duration: 30,
    hasReminder: false,
    ...overrides,
  };
}

describe("CalendarService", () => {
  let service: CalendarService;

  beforeEach(() => {
    jest.clearAllMocks();
    mockPrisma.$transaction.mockImplementation(async (callback) =>
      callback(mockTx),
    );
    service = new CalendarService(
      new PrismaClient() as unknown as PrismaClient,
    );
  });

  describe("checkGroupMeetingMatch", () => {
    it("returns matched: false when no group meeting found", async () => {
      mockPrisma.groupMeeting.findFirst.mockResolvedValueOnce(null);

      const result = await service.checkGroupMeetingMatch(
        "Weekly Team Sync",
        60,
      );

      expect(result).toEqual({ matched: false });
    });

    it("returns matched: true with groupMeeting when name and duration match", async () => {
      mockPrisma.groupMeeting.findFirst.mockResolvedValueOnce({
        id: "group-meeting-1",
        appointmentId: "appointment-3",
        participants: [
          {
            groupMeetingId: "group-meeting-1",
            userId: "user-1",
            user: { id: "user-1", name: "Nguyen Van A" },
          },
          {
            groupMeetingId: "group-meeting-1",
            userId: "user-2",
            user: { id: "user-2", name: "Le Thi B" },
          },
        ],
      });

      const result = await service.checkGroupMeetingMatch(
        "Weekly Team Sync",
        60,
      );

      expect(result).toEqual({
        matched: true,
        groupMeeting: {
          id: "group-meeting-1",
          appointmentId: "appointment-3",
          participants: [
            { id: "user-1", name: "Nguyen Van A" },
            { id: "user-2", name: "Le Thi B" },
          ],
        },
      });
    });

    it("is case-insensitive for name matching", async () => {
      mockPrisma.groupMeeting.findFirst.mockResolvedValueOnce(null);

      await service.checkGroupMeetingMatch("weekly team sync", 60);

      expect(mockPrisma.groupMeeting.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            appointment: {
              name: {
                equals: "weekly team sync",
                mode: "insensitive",
              },
              duration: 60,
            },
          },
        }),
      );
    });
  });

  describe("checkTimeConflict", () => {
    it("returns hasConflict: false when no overlapping appointments", async () => {
      mockPrisma.appointment.findFirst.mockResolvedValueOnce(null);

      const result = await service.checkTimeConflict(
        new Date("2026-04-27T12:00:00.000Z"),
        new Date("2026-04-27T13:00:00.000Z"),
      );

      expect(result).toEqual({ hasConflict: false });
    });

    it("returns hasConflict: true when new appointment overlaps existing start", async () => {
      mockPrisma.appointment.findFirst.mockResolvedValueOnce(
        buildAppointmentRecord({
          id: "appointment-overlap-start",
          name: "Overlap Start",
          startTime: new Date("2026-04-27T09:00:00.000Z"),
          endTime: new Date("2026-04-27T10:00:00.000Z"),
          duration: 60,
        }),
      );

      const result = await service.checkTimeConflict(
        new Date("2026-04-27T08:30:00.000Z"),
        new Date("2026-04-27T09:15:00.000Z"),
      );

      expect(result.hasConflict).toBe(true);
      expect(result.conflictingAppointment?.id).toBe(
        "appointment-overlap-start",
      );
    });

    it("returns hasConflict: true when existing appointment is fully inside new one", async () => {
      mockPrisma.appointment.findFirst.mockResolvedValueOnce(
        buildAppointmentRecord({
          id: "appointment-inside",
          name: "Existing Inside",
          startTime: new Date("2026-04-27T10:15:00.000Z"),
          endTime: new Date("2026-04-27T10:45:00.000Z"),
          duration: 30,
        }),
      );

      const result = await service.checkTimeConflict(
        new Date("2026-04-27T10:00:00.000Z"),
        new Date("2026-04-27T11:00:00.000Z"),
      );

      expect(result.hasConflict).toBe(true);
      expect(result.conflictingAppointment?.id).toBe("appointment-inside");
    });

    it("excludes appointment by excludeId when checking conflict", async () => {
      mockPrisma.appointment.findFirst.mockResolvedValueOnce(null);

      await service.checkTimeConflict(
        new Date("2026-04-27T09:00:00.000Z"),
        new Date("2026-04-27T10:00:00.000Z"),
        "appointment-1",
      );

      expect(mockPrisma.appointment.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            id: { not: "appointment-1" },
          }),
        }),
      );
    });
  });

  describe("addAppointment", () => {
    it("creates appointment without reminder when hasReminder is false", async () => {
      const dto = buildCreateDto({ hasReminder: false });
      mockTx.appointment.create.mockResolvedValueOnce(
        buildAppointmentRecord({
          id: "appointment-no-reminder",
          name: dto.name,
          startTime: new Date(dto.startTime),
          endTime: new Date(dto.endTime),
          duration: dto.duration,
          reminders: [],
          groupMeeting: null,
        }),
      );

      const result = await service.addAppointment(dto);

      expect(mockPrisma.$transaction).toHaveBeenCalledTimes(1);
      expect(mockTx.appointment.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            name: dto.name,
            duration: dto.duration,
            reminders: undefined,
          }),
        }),
      );
      expect(result.id).toBe("appointment-no-reminder");
      expect(result.reminders).toEqual([]);
    });

    it("creates appointment and reminder in transaction when hasReminder is true", async () => {
      const dto = buildCreateDto({
        name: "Reminder Appointment",
        duration: 60,
        hasReminder: true,
        reminderTime: "2026-04-30T13:45:00.000Z",
        reminderMessage: "Meeting starts in 15 minutes",
      });

      mockTx.appointment.create.mockResolvedValueOnce(
        buildAppointmentRecord({
          id: "appointment-with-reminder",
          name: dto.name,
          startTime: new Date(dto.startTime),
          endTime: new Date(dto.endTime),
          duration: dto.duration,
          reminders: [
            {
              id: "reminder-1",
              appointmentId: "appointment-with-reminder",
              time: new Date("2026-04-30T13:45:00.000Z"),
              message: "Meeting starts in 15 minutes",
            },
          ],
          groupMeeting: null,
        }),
      );

      const result = await service.addAppointment(dto);

      expect(mockPrisma.$transaction).toHaveBeenCalledTimes(1);
      expect(mockTx.appointment.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            reminders: {
              create: {
                time: new Date("2026-04-30T13:45:00.000Z"),
                message: "Meeting starts in 15 minutes",
              },
            },
          }),
        }),
      );
      expect(result.id).toBe("appointment-with-reminder");
      expect(result.reminders?.[0]?.message).toBe(
        "Meeting starts in 15 minutes",
      );
    });
  });
});
