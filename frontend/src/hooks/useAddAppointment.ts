import { useCallback, useState } from "react";
import type {
  Appointment,
  AppointmentConflictResult,
  CreateAppointmentDTO,
  GroupMeetingMatchResult,
  ResolveConflictDTO,
} from "@calendar/shared";
import {
  addReminder,
  createAppointment,
  joinGroupMeeting,
  resolveConflict as resolveConflictApi,
} from "../services/appointmentApi";

type AddAppointmentStep =
  | "INPUT"
  | "GROUP_MATCH"
  | "CONFLICT"
  | "REMINDER"
  | "SUCCESS";

type ValidationResult = {
  valid: boolean;
  error?: string;
};

type UseAddAppointmentResult = {
  step: AddAppointmentStep;
  formData: CreateAppointmentDTO;
  setFormData: React.Dispatch<React.SetStateAction<CreateAppointmentDTO>>;
  groupMatchResult: GroupMeetingMatchResult | null;
  conflictResult: AppointmentConflictResult | null;
  validate: () => ValidationResult;
  checkGroupMeeting: () => Promise<void>;
  joinGroup: (userId: string, groupMeetingId: string) => Promise<void>;
  resolveConflict: (action: "REPLACE" | "KEEP_BOTH") => Promise<void>;
  saveWithReminder: () => Promise<void>;
  skipReminder: () => void;
  reset: () => void;
  error: string | null;
  isLoading: boolean;
};

const INITIAL_FORM_DATA: CreateAppointmentDTO = {
  name: "",
  location: "",
  startTime: "",
  endTime: "",
  duration: 0,
  hasReminder: false,
  reminderTime: "",
  reminderMessage: "",
};

export function useAddAppointment(): UseAddAppointmentResult {
  const [step, setStep] = useState<AddAppointmentStep>("INPUT");
  const [formData, setFormData] =
    useState<CreateAppointmentDTO>(INITIAL_FORM_DATA);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [groupMatchResult, setGroupMatchResult] =
    useState<GroupMeetingMatchResult | null>(null);
  const [conflictResult, setConflictResult] =
    useState<AppointmentConflictResult | null>(null);
  const [createdAppointment, setCreatedAppointment] =
    useState<Appointment | null>(null);

  const validate = useCallback((): ValidationResult => {
    if (!formData.name.trim()) {
      return { valid: false, error: "Name is required" };
    }

    if (formData.duration <= 0) {
      return { valid: false, error: "Duration must be greater than 0" };
    }

    return { valid: true };
  }, [formData.duration, formData.name]);

  const checkGroupMeeting = useCallback(async () => {
    const validation = validate();

    if (!validation.valid) {
      setError(validation.error ?? "Validation failed");
      return;
    }

    setError(null);
    setIsLoading(true);

    try {
      const result = await createAppointment(formData);

      if (result.type === "GROUP_MATCH") {
        setGroupMatchResult({
          matched: true,
          groupMeeting: result.groupMeeting,
        });
        setConflictResult(null);
        setCreatedAppointment(null);
        setStep("GROUP_MATCH");
        return;
      }

      if (result.type === "TIME_CONFLICT") {
        setConflictResult({
          hasConflict: true,
          conflictingAppointment: result.conflictingAppointment,
        });
        setGroupMatchResult(null);
        setCreatedAppointment(null);
        setStep("CONFLICT");
        return;
      }

      setCreatedAppointment(result.appointment);
      setGroupMatchResult(null);
      setConflictResult(null);
      setStep("REMINDER");
    } catch (unknownError) {
      const message =
        unknownError instanceof Error
          ? unknownError.message
          : "Failed to create appointment";
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, [formData, validate]);

  const joinGroup = useCallback(
    async (userId: string, groupMeetingId: string) => {
      setError(null);
      setIsLoading(true);

      try {
        const appointmentId =
          createdAppointment?.id ??
          groupMatchResult?.groupMeeting?.appointmentId;

        if (!appointmentId) {
          setError("No appointment is available for group joining");
          return;
        }

        await joinGroupMeeting(appointmentId, userId, groupMeetingId);
        setStep("SUCCESS");
      } catch (unknownError) {
        const message =
          unknownError instanceof Error
            ? unknownError.message
            : "Failed to join group meeting";
        setError(message);
      } finally {
        setIsLoading(false);
      }
    },
    [createdAppointment, groupMatchResult],
  );

  const resolveConflict = useCallback(
    async (action: "REPLACE" | "KEEP_BOTH") => {
      const fallbackConflictId = groupMatchResult?.groupMeeting?.appointmentId;
      const conflictingAppointmentId =
        conflictResult?.conflictingAppointment?.id ?? fallbackConflictId;

      if (!conflictingAppointmentId) {
        setError("No conflicting or matching appointment is available");
        return;
      }

      setError(null);
      setIsLoading(true);

      try {
        const payload: ResolveConflictDTO = {
          action,
          conflictingAppointmentId,
          newAppointment: formData,
        };

        const appointment = await resolveConflictApi(payload);
        setCreatedAppointment(appointment);
        setConflictResult(null);
        setGroupMatchResult(null);
        setStep("REMINDER");
      } catch (unknownError) {
        const message =
          unknownError instanceof Error
            ? unknownError.message
            : "Failed to resolve conflict";
        setError(message);
      } finally {
        setIsLoading(false);
      }
    },
    [conflictResult, formData, groupMatchResult],
  );

  const saveWithReminder = useCallback(async () => {
    if (!createdAppointment) {
      setError("No appointment is available for reminder creation");
      return;
    }

    if (!formData.hasReminder) {
      setStep("SUCCESS");
      return;
    }

    if (!formData.reminderTime || !formData.reminderMessage) {
      setError("Reminder time and message are required");
      return;
    }

    setError(null);
    setIsLoading(true);

    try {
      const baseStartTime = new Date(formData.startTime);
      if (Number.isNaN(baseStartTime.getTime())) {
        setError("Invalid appointment start time");
        return;
      }

      const [hoursText, minutesText] = formData.reminderTime.split(":");
      const hours = Number(hoursText);
      const minutes = Number(minutesText);
      if (
        Number.isNaN(hours) ||
        Number.isNaN(minutes) ||
        hours < 0 ||
        hours > 23 ||
        minutes < 0 ||
        minutes > 59
      ) {
        setError("Reminder time must be in HH:mm format");
        return;
      }

      const reminderDateTime = new Date(baseStartTime);
      reminderDateTime.setHours(hours, minutes, 0, 0);

      await addReminder(
        createdAppointment.id,
        reminderDateTime.toISOString(),
        formData.reminderMessage,
      );
      setStep("SUCCESS");
    } catch (unknownError) {
      const message =
        unknownError instanceof Error
          ? unknownError.message
          : "Failed to save reminder";
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, [
    createdAppointment,
    formData.hasReminder,
    formData.reminderMessage,
    formData.reminderTime,
  ]);

  const skipReminder = useCallback(() => {
    setStep("SUCCESS");
  }, []);

  const reset = useCallback(() => {
    setStep("INPUT");
    setFormData(INITIAL_FORM_DATA);
    setError(null);
    setIsLoading(false);
    setGroupMatchResult(null);
    setConflictResult(null);
    setCreatedAppointment(null);
  }, []);

  return {
    step,
    formData,
    setFormData,
    groupMatchResult,
    conflictResult,
    validate,
    checkGroupMeeting,
    joinGroup,
    resolveConflict,
    saveWithReminder,
    skipReminder,
    reset,
    error,
    isLoading,
  };
}
