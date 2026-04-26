import type { Appointment } from "@calendar/shared";

export async function fetchAppointments(): Promise<Appointment[]> {
  const response = await fetch("http://localhost:4000/appointments");
  if (!response.ok) {
    throw new Error("Failed to load appointments");
  }
  return response.json();
}
