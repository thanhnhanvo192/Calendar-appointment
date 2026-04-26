import type {
  Appointment,
  CreateAppointmentDTO,
  UpdateAppointmentInput,
} from "@calendar/shared";
import type { CalendarService } from "./calendarService.js";

export function createAppointmentService(calendarService: CalendarService) {
  return {
    listAppointments(): Promise<Appointment[]> {
      return calendarService.listAppointments();
    },
    createAppointment(input: CreateAppointmentDTO): Promise<Appointment> {
      return calendarService.addAppointment(input);
    },
    updateAppointment(
      id: string,
      input: UpdateAppointmentInput,
    ): Promise<Appointment | null> {
      return calendarService.updateAppointment(id, input);
    },
    async deleteAppointment(id: string): Promise<boolean> {
      try {
        await calendarService.removeAppointment(id);
        return true;
      } catch {
        return false;
      }
    },
  };
}
