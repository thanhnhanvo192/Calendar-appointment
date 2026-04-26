export type ISODateTimeString = string;

export interface User {
  id: string;
  name: string;
}

export interface Reminder {
  id: string;
  appointmentId: string;
  time: ISODateTimeString;
  message: string;
}

export interface GroupMeeting {
  id: string;
  appointmentId: string;
  participants: User[];
}

export interface Appointment {
  id: string;
  name: string;
  location?: string;
  startTime: ISODateTimeString;
  endTime: ISODateTimeString;
  duration: number;
  reminders?: Reminder[];
  groupMeetingId?: string;
}

export interface CreateAppointmentDTO {
  name: string;
  location?: string;
  startTime: ISODateTimeString;
  endTime: ISODateTimeString;
  duration: number;
  hasReminder?: boolean;
  reminderTime?: ISODateTimeString;
  reminderMessage?: string;
}

export interface AppointmentConflictResult {
  hasConflict: boolean;
  conflictingAppointment?: Appointment;
}

export interface GroupMeetingMatchResult {
  matched: boolean;
  groupMeeting?: GroupMeeting;
}

export interface ResolveConflictDTO {
  action: "REPLACE" | "KEEP_BOTH";
  conflictingAppointmentId: string;
  newAppointment: CreateAppointmentDTO;
}

export type AppointmentApiResponse =
  | {
      type: "CREATED";
      appointment: Appointment;
    }
  | {
      type: "GROUP_MATCH";
      groupMeeting: GroupMeeting;
    }
  | {
      type: "TIME_CONFLICT";
      conflictingAppointment: Appointment;
    };

export type AppointmentStatus = never;

export type CreateAppointmentInput = CreateAppointmentDTO;
export type UpdateAppointmentInput = Partial<CreateAppointmentDTO>;
