import { Prisma } from "@prisma/client";
import type { PrismaClient } from "@prisma/client";
import type {
  Appointment,
  AppointmentConflictResult,
  CreateAppointmentDTO,
  GroupMeeting,
  GroupMeetingMatchResult,
  Reminder,
  User,
} from "@calendar/shared";

type AppointmentWithRelations = Prisma.AppointmentGetPayload<{
  include: {
    reminders: true;
    groupMeeting: true;
  };
}>;

type GroupMeetingWithParticipants = Prisma.GroupMeetingGetPayload<{
  include: {
    participants: {
      include: {
        user: true;
      };
    };
  };
}>;

export class CalendarService {
  constructor(private readonly prismaClient: PrismaClient) {}

  private mapUser(user: { id: string; name: string }): User {
    return {
      id: user.id,
      name: user.name,
    };
  }

  private mapReminder(reminder: {
    id: string;
    appointmentId: string;
    time: Date;
    message: string;
  }): Reminder {
    return {
      id: reminder.id,
      appointmentId: reminder.appointmentId,
      time: reminder.time.toISOString(),
      message: reminder.message,
    };
  }

  private mapGroupMeeting(record: GroupMeetingWithParticipants): GroupMeeting {
    return {
      id: record.id,
      appointmentId: record.appointmentId,
      participants: record.participants.map((participant) =>
        this.mapUser(participant.user),
      ),
    };
  }

  private async loadGroupMeeting(
    groupMeetingId: string,
  ): Promise<GroupMeeting | null> {
    const groupMeeting = await this.prismaClient.groupMeeting.findUnique({
      where: { id: groupMeetingId },
      include: {
        participants: {
          include: {
            user: true,
          },
        },
      },
    });

    return groupMeeting ? this.mapGroupMeeting(groupMeeting) : null;
  }

  private mapAppointment(record: AppointmentWithRelations): Appointment {
    return {
      id: record.id,
      name: record.name,
      location: record.location ?? undefined,
      startTime: record.startTime.toISOString(),
      endTime: record.endTime.toISOString(),
      duration: record.duration,
      reminders: record.reminders?.map((reminder) =>
        this.mapReminder(reminder),
      ),
      groupMeetingId: record.groupMeeting?.id,
    };
  }

  async checkGroupMeetingMatch(
    name: string,
    duration: number,
  ): Promise<GroupMeetingMatchResult> {
    const groupMeeting = await this.prismaClient.groupMeeting.findFirst({
      where: {
        appointment: {
          name,
          duration,
        },
      },
      include: {
        participants: {
          include: {
            user: true,
          },
        },
      },
    });

    if (!groupMeeting) {
      return { matched: false };
    }

    return {
      matched: true,
      groupMeeting: this.mapGroupMeeting(groupMeeting),
    };
  }

  async checkTimeConflict(
    startTime: Date,
    endTime: Date,
    excludeId?: string,
  ): Promise<AppointmentConflictResult> {
    const conflictingAppointment =
      await this.prismaClient.appointment.findFirst({
        where: {
          startTime: {
            lt: endTime,
          },
          endTime: {
            gt: startTime,
          },
          ...(excludeId ? { id: { not: excludeId } } : {}),
        },
        include: {
          reminders: true,
          groupMeeting: true,
        },
        orderBy: {
          startTime: "asc",
        },
      });

    if (!conflictingAppointment) {
      return { hasConflict: false };
    }

    return {
      hasConflict: true,
      conflictingAppointment: this.mapAppointment(conflictingAppointment),
    };
  }

  async addAppointment(dto: CreateAppointmentDTO): Promise<Appointment> {
    const createdAppointment = await this.prismaClient.$transaction(
      async (tx) => {
        const appointment = await tx.appointment.create({
          data: {
            name: dto.name,
            location: dto.location,
            startTime: new Date(dto.startTime),
            endTime: new Date(dto.endTime),
            duration: dto.duration,
            reminders:
              dto.hasReminder && dto.reminderTime && dto.reminderMessage
                ? {
                    create: {
                      time: new Date(dto.reminderTime),
                      message: dto.reminderMessage,
                    },
                  }
                : undefined,
          },
          include: {
            reminders: true,
            groupMeeting: true,
          },
        });

        return appointment;
      },
    );

    return this.mapAppointment(createdAppointment);
  }

  async removeAppointment(id: string): Promise<void> {
    await this.prismaClient.appointment.delete({
      where: { id },
    });
  }

  async addReminder(
    appointmentId: string,
    time: Date,
    message: string,
  ): Promise<Reminder> {
    const reminder = await this.prismaClient.reminder.create({
      data: {
        appointmentId,
        time,
        message,
      },
    });

    return this.mapReminder(reminder);
  }

  async joinGroupMeeting(
    groupMeetingId: string,
    userId: string,
  ): Promise<GroupMeeting | null> {
    try {
      await this.prismaClient.groupMeetingParticipant.upsert({
        where: {
          groupMeetingId_userId: {
            groupMeetingId,
            userId,
          },
        },
        create: {
          groupMeetingId,
          userId,
        },
        update: {},
      });
    } catch {
      return null;
    }

    return this.loadGroupMeeting(groupMeetingId);
  }

  async listAppointmentsBetween(
    start: Date,
    end: Date,
  ): Promise<Appointment[]> {
    const appointments = await this.prismaClient.appointment.findMany({
      where: {
        startTime: {
          lt: end,
        },
        endTime: {
          gt: start,
        },
      },
      orderBy: {
        startTime: "asc",
      },
      include: {
        reminders: true,
        groupMeeting: true,
      },
    });

    return appointments.map((appointment) => this.mapAppointment(appointment));
  }

  async listAppointments(): Promise<Appointment[]> {
    const appointments = await this.prismaClient.appointment.findMany({
      orderBy: {
        startTime: "asc",
      },
      include: {
        reminders: true,
        groupMeeting: true,
      },
    });

    return appointments.map((appointment) => this.mapAppointment(appointment));
  }

  async updateAppointment(
    id: string,
    input: Partial<CreateAppointmentDTO>,
  ): Promise<Appointment | null> {
    try {
      const appointment = await this.prismaClient.appointment.update({
        where: { id },
        data: {
          name: input.name,
          location: input.location,
          startTime: input.startTime ? new Date(input.startTime) : undefined,
          endTime: input.endTime ? new Date(input.endTime) : undefined,
          duration:
            typeof input.duration === "number" ? input.duration : undefined,
        },
        include: {
          reminders: true,
          groupMeeting: true,
        },
      });

      return this.mapAppointment(appointment);
    } catch {
      return null;
    }
  }
}
