import { useEffect, useState } from "react";
import { useAddAppointment } from "../hooks/useAddAppointment";

type AddAppointmentModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return "?";
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function stepNumber(step: string): number {
  if (step === "INPUT") {
    return 1;
  }
  if (step === "GROUP_MATCH" || step === "CONFLICT") {
    return 2;
  }
  if (step === "REMINDER" || step === "SUCCESS") {
    return 3;
  }
  return 1;
}

export default function AddAppointmentModal({
  isOpen,
  onClose,
  onSuccess,
}: AddAppointmentModalProps) {
  const {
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
  } = useAddAppointment();

  const [inlineError, setInlineError] = useState<string | null>(null);
  const [groupUserId, setGroupUserId] = useState("");

  useEffect(() => {
    if (step === "SUCCESS") {
      onSuccess();
      reset();
      onClose();
    }
  }, [onClose, onSuccess, reset, step]);

  useEffect(() => {
    if (isOpen) {
      reset();
      setInlineError(null);
      setGroupUserId("");
    }
  }, [isOpen, reset]);

  if (!isOpen) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4">
      <div className="w-full max-w-2xl rounded-2xl border border-white/10 bg-slate-900 p-6 shadow-2xl">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-semibold text-white">
              Add Appointment
            </h2>
            <p className="mt-1 text-sm text-slate-300">
              Step {stepNumber(step)} / 3
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-white/20 px-3 py-1.5 text-sm text-slate-200 hover:bg-white/10"
          >
            Close
          </button>
        </div>

        {step === "INPUT" ? (
          <section className="space-y-4">
            <h3 className="text-lg font-medium text-white">Enter details</h3>

            <div className="grid gap-4 md:grid-cols-2">
              <label className="space-y-1 md:col-span-2">
                <span className="text-sm text-slate-300">Name *</span>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(event) =>
                    setFormData((previous) => ({
                      ...previous,
                      name: event.target.value,
                    }))
                  }
                  className="w-full rounded-lg border border-white/20 bg-slate-800 px-3 py-2 text-white outline-none focus:border-cyan-400"
                />
              </label>

              <label className="space-y-1 md:col-span-2">
                <span className="text-sm text-slate-300">Location</span>
                <input
                  type="text"
                  value={formData.location ?? ""}
                  onChange={(event) =>
                    setFormData((previous) => ({
                      ...previous,
                      location: event.target.value,
                    }))
                  }
                  className="w-full rounded-lg border border-white/20 bg-slate-800 px-3 py-2 text-white outline-none focus:border-cyan-400"
                />
              </label>

              <label className="space-y-1">
                <span className="text-sm text-slate-300">Start time</span>
                <input
                  type="datetime-local"
                  value={formData.startTime}
                  onChange={(event) =>
                    setFormData((previous) => ({
                      ...previous,
                      startTime: event.target.value,
                    }))
                  }
                  className="w-full rounded-lg border border-white/20 bg-slate-800 px-3 py-2 text-white outline-none focus:border-cyan-400"
                />
              </label>

              <label className="space-y-1">
                <span className="text-sm text-slate-300">End time</span>
                <input
                  type="datetime-local"
                  value={formData.endTime}
                  onChange={(event) =>
                    setFormData((previous) => ({
                      ...previous,
                      endTime: event.target.value,
                    }))
                  }
                  className="w-full rounded-lg border border-white/20 bg-slate-800 px-3 py-2 text-white outline-none focus:border-cyan-400"
                />
              </label>

              <label className="space-y-1 md:col-span-2">
                <span className="text-sm text-slate-300">
                  Duration (minutes) *
                </span>
                <input
                  type="number"
                  min={1}
                  value={formData.duration}
                  onChange={(event) =>
                    setFormData((previous) => ({
                      ...previous,
                      duration: Number(event.target.value),
                    }))
                  }
                  className="w-full rounded-lg border border-white/20 bg-slate-800 px-3 py-2 text-white outline-none focus:border-cyan-400"
                />
              </label>
            </div>

            {inlineError ? (
              <p className="text-sm text-red-300">{inlineError}</p>
            ) : null}
            {error ? <p className="text-sm text-red-300">{error}</p> : null}

            <button
              type="button"
              onClick={async () => {
                const result = validate();
                if (!result.valid) {
                  setInlineError(result.error ?? "Validation failed");
                  return;
                }

                setInlineError(null);
                await checkGroupMeeting();
              }}
              disabled={isLoading}
              className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-4 py-2 font-medium text-slate-950 hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isLoading ? (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-900 border-t-transparent" />
              ) : null}
              Next
            </button>
          </section>
        ) : null}

        {step === "GROUP_MATCH" ? (
          <section className="space-y-4">
            <h3 className="text-lg font-medium text-white">
              Group Meeting Match
            </h3>
            <p className="text-slate-300">
              A group meeting with matching name and duration was found.
            </p>

            <div className="space-y-2">
              <p className="text-sm uppercase tracking-wide text-slate-400">
                Participants
              </p>
              <div className="flex flex-wrap gap-2">
                {groupMatchResult?.groupMeeting?.participants?.map(
                  (participant) => (
                    <div
                      key={participant.id}
                      className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-slate-800 px-3 py-1"
                    >
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-cyan-500/20 text-xs font-semibold text-cyan-200">
                        {getInitials(participant.name)}
                      </span>
                      <span className="text-sm text-slate-200">
                        {participant.name}
                      </span>
                    </div>
                  ),
                )}
                {!groupMatchResult?.groupMeeting?.participants?.length ? (
                  <p className="text-sm text-slate-400">
                    No participants listed.
                  </p>
                ) : null}
              </div>
            </div>

            <label className="block space-y-1">
              <span className="text-sm text-slate-300">Your user ID</span>
              <input
                type="text"
                value={groupUserId}
                onChange={(event) => setGroupUserId(event.target.value)}
                className="w-full rounded-lg border border-white/20 bg-slate-800 px-3 py-2 text-white outline-none focus:border-cyan-400"
              />
            </label>

            {error ? <p className="text-sm text-red-300">{error}</p> : null}

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => {
                  const groupMeetingId = groupMatchResult?.groupMeeting?.id;
                  if (!groupUserId.trim() || !groupMeetingId) {
                    return;
                  }
                  void joinGroup(groupUserId.trim(), groupMeetingId);
                }}
                disabled={
                  isLoading ||
                  !groupUserId.trim() ||
                  !groupMatchResult?.groupMeeting?.id
                }
                className="rounded-lg bg-cyan-500 px-4 py-2 font-medium text-slate-950 hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-70"
              >
                Join group
              </button>
              <button
                type="button"
                onClick={() => void resolveConflict("KEEP_BOTH")}
                disabled={isLoading}
                className="rounded-lg border border-white/20 px-4 py-2 text-slate-200 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-70"
              >
                Create separately
              </button>
            </div>
          </section>
        ) : null}

        {step === "CONFLICT" ? (
          <section className="space-y-4">
            <h3 className="text-lg font-medium text-white">Time Conflict</h3>
            <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-amber-200">
              Time conflict detected with{" "}
              {conflictResult?.conflictingAppointment?.name ??
                "another appointment"}
            </p>
            {error ? <p className="text-sm text-red-300">{error}</p> : null}
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => void resolveConflict("REPLACE")}
                disabled={isLoading}
                className="rounded-lg bg-red-500 px-4 py-2 font-medium text-white hover:bg-red-400 disabled:cursor-not-allowed disabled:opacity-70"
              >
                Replace existing
              </button>
              <button
                type="button"
                onClick={() => void resolveConflict("KEEP_BOTH")}
                disabled={isLoading}
                className="rounded-lg border border-white/20 px-4 py-2 text-slate-200 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-70"
              >
                Keep both
              </button>
            </div>
          </section>
        ) : null}

        {step === "REMINDER" ? (
          <section className="space-y-4">
            <h3 className="text-lg font-medium text-white">Add Reminder</h3>

            <label className="inline-flex items-center gap-2 text-slate-200">
              <input
                type="checkbox"
                checked={Boolean(formData.hasReminder)}
                onChange={(event) =>
                  setFormData((previous) => ({
                    ...previous,
                    hasReminder: event.target.checked,
                  }))
                }
                className="h-4 w-4 rounded border-white/30 bg-slate-800 text-cyan-500"
              />
              Add a reminder
            </label>

            {formData.hasReminder ? (
              <div className="grid gap-4 md:grid-cols-2">
                <label className="space-y-1">
                  <span className="text-sm text-slate-300">Reminder time</span>
                  <input
                    type="time"
                    value={formData.reminderTime ?? ""}
                    onChange={(event) =>
                      setFormData((previous) => ({
                        ...previous,
                        reminderTime: event.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-white/20 bg-slate-800 px-3 py-2 text-white outline-none focus:border-cyan-400"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-sm text-slate-300">
                    Reminder message
                  </span>
                  <input
                    type="text"
                    value={formData.reminderMessage ?? ""}
                    onChange={(event) =>
                      setFormData((previous) => ({
                        ...previous,
                        reminderMessage: event.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-white/20 bg-slate-800 px-3 py-2 text-white outline-none focus:border-cyan-400"
                  />
                </label>
              </div>
            ) : null}

            {error ? <p className="text-sm text-red-300">{error}</p> : null}

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => void saveWithReminder()}
                disabled={isLoading}
                className="rounded-lg bg-cyan-500 px-4 py-2 font-medium text-slate-950 hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-70"
              >
                Save appointment
              </button>
              <button
                type="button"
                onClick={skipReminder}
                disabled={isLoading}
                className="rounded-lg border border-white/20 px-4 py-2 text-slate-200 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-70"
              >
                Skip
              </button>
            </div>
          </section>
        ) : null}
      </div>
    </div>
  );
}
