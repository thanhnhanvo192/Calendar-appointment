import type {
  Appointment,
  AppointmentApiResponse,
  CreateAppointmentDTO,
  GroupMeeting,
  Reminder,
  ResolveConflictDTO,
} from "@calendar/shared";

const BASE_URL = "http://localhost:4000/api";

async function parseErrorMessage(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as {
      message?: string;
      error?: string;
    };
    return (
      body.message ??
      body.error ??
      `Request failed with status ${response.status}`
    );
  } catch {
    return `Request failed with status ${response.status}`;
  }
}

export async function getAppointments(
  start: string,
  end: string,
): Promise<Appointment[]> {
  const query = new URLSearchParams({ start, end });
  const response = await fetch(`${BASE_URL}/appointments?${query.toString()}`);

  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }

  return response.json() as Promise<Appointment[]>;
}

export async function createAppointment(
  dto: CreateAppointmentDTO,
): Promise<AppointmentApiResponse> {
  const response = await fetch(`${BASE_URL}/appointments`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(dto),
  });

  if (response.status === 201) {
    const appointment = (await response.json()) as Appointment;
    return { type: "CREATED", appointment };
  }

  if (response.status === 200) {
    const body = (await response.json()) as {
      action: "GROUP_MATCH";
      groupMeeting: GroupMeeting;
    };
    return { type: "GROUP_MATCH", groupMeeting: body.groupMeeting };
  }

  if (response.status === 409) {
    const body = (await response.json()) as {
      action: "TIME_CONFLICT";
      conflictingAppointment: Appointment;
    };
    return {
      type: "TIME_CONFLICT",
      conflictingAppointment: body.conflictingAppointment,
    };
  }

  throw new Error(await parseErrorMessage(response));
}

export async function joinGroupMeeting(
  appointmentId: string,
  userId: string,
  groupMeetingId: string,
): Promise<GroupMeeting> {
  const response = await fetch(
    `${BASE_URL}/appointments/${appointmentId}/join-group`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ userId, groupMeetingId }),
    },
  );

  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }

  return response.json() as Promise<GroupMeeting>;
}

export async function resolveConflict(
  payload: ResolveConflictDTO,
): Promise<Appointment> {
  const response = await fetch(
    `${BASE_URL}/appointments/${payload.conflictingAppointmentId}/resolve-conflict`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    },
  );

  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }

  return response.json() as Promise<Appointment>;
}

export async function deleteAppointment(id: string): Promise<void> {
  const response = await fetch(`${BASE_URL}/appointments/${id}`, {
    method: "DELETE",
  });

  if (!response.ok && response.status !== 204) {
    throw new Error(await parseErrorMessage(response));
  }
}

export async function addReminder(
  appointmentId: string,
  time: string,
  message: string,
): Promise<Reminder> {
  const response = await fetch(
    `${BASE_URL}/appointments/${appointmentId}/reminders`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ time, message }),
    },
  );

  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }

  return response.json() as Promise<Reminder>;
}
