import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { Appointment } from "@calendar/shared";
import AddAppointmentModal from "./components/AddAppointmentModal";
import WeekView from "./components/WeekView";
import { getAppointments } from "./services/appointmentApi";

function startOfWeek(date: Date): Date {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  result.setDate(result.getDate() - result.getDay());
  return result;
}

function endOfWeek(date: Date): Date {
  const result = startOfWeek(date);
  result.setDate(result.getDate() + 6);
  result.setHours(23, 59, 59, 999);
  return result;
}

function startOfMonth(date: Date): Date {
  const result = new Date(date.getFullYear(), date.getMonth(), 1);
  result.setHours(0, 0, 0, 0);
  return result;
}

function sameDay(left: Date, right: Date): boolean {
  return (
    left.getFullYear() === right.getFullYear() &&
    left.getMonth() === right.getMonth() &&
    left.getDate() === right.getDate()
  );
}

export default function App() {
  const queryClient = useQueryClient();
  const [activeDate, setActiveDate] = useState(new Date());
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedDateTime, setSelectedDateTime] = useState<Date | null>(null);

  const weekStart = useMemo(() => startOfWeek(activeDate), [activeDate]);
  const weekEnd = useMemo(() => endOfWeek(activeDate), [activeDate]);

  const {
    data: appointments = [],
    isLoading,
    error,
  } = useQuery({
    queryKey: ["appointments", weekStart.toISOString(), weekEnd.toISOString()],
    queryFn: () =>
      getAppointments(weekStart.toISOString(), weekEnd.toISOString()),
  });

  const reminderItems = useMemo(() => {
    const now = new Date();
    return appointments
      .flatMap((appointment) =>
        (appointment.reminders ?? []).map((reminder) => ({
          id: reminder.id,
          appointmentName: appointment.name,
          time: reminder.time,
          date: new Date(reminder.time),
          message: reminder.message,
        })),
      )
      .filter((item) => !Number.isNaN(item.date.getTime()) && item.date >= now)
      .sort((left, right) => left.date.getTime() - right.date.getTime())
      .slice(0, 8);
  }, [appointments]);

  const monthStart = useMemo(() => startOfMonth(activeDate), [activeDate]);
  const monthLabel = monthStart.toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });

  const monthGridDays = useMemo(() => {
    const firstDayOffset = monthStart.getDay();
    const daysInMonth = new Date(
      monthStart.getFullYear(),
      monthStart.getMonth() + 1,
      0,
    ).getDate();

    const leadingDays = Array.from({ length: firstDayOffset }, (_, index) => {
      const date = new Date(monthStart);
      date.setDate(index - firstDayOffset + 1);
      return { date, inMonth: false };
    });

    const currentMonthDays = Array.from({ length: daysInMonth }, (_, index) => {
      const date = new Date(monthStart);
      date.setDate(index + 1);
      return { date, inMonth: true };
    });

    const totalSoFar = leadingDays.length + currentMonthDays.length;
    const trailingCount = (7 - (totalSoFar % 7)) % 7;
    const trailingDays = Array.from({ length: trailingCount }, (_, index) => {
      const date = new Date(monthStart);
      date.setMonth(date.getMonth() + 1);
      date.setDate(index + 1);
      return { date, inMonth: false };
    });

    return [...leadingDays, ...currentMonthDays, ...trailingDays];
  }, [monthStart]);

  return (
    <main className="min-h-screen bg-slate-950 text-slate-50">
      <section className="mx-auto max-w-[1400px] px-6 py-8">
        <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-cyan-300">
              Calendar Appointments
            </p>
            <h1 className="mt-1 text-3xl font-semibold">Weekly Planner</h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const previous = new Date(activeDate);
                previous.setDate(previous.getDate() - 7);
                setActiveDate(previous);
              }}
              className="rounded-lg border border-white/20 px-3 py-2 text-sm hover:bg-white/10"
            >
              Previous Week
            </button>
            <button
              type="button"
              onClick={() => setActiveDate(new Date())}
              className="rounded-lg border border-white/20 px-3 py-2 text-sm hover:bg-white/10"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => {
                const next = new Date(activeDate);
                next.setDate(next.getDate() + 7);
                setActiveDate(next);
              }}
              className="rounded-lg border border-white/20 px-3 py-2 text-sm hover:bg-white/10"
            >
              Next Week
            </button>
          </div>
        </header>

        <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
          <aside className="space-y-6">
            <div className="rounded-2xl border border-white/10 bg-slate-900/70 p-4">
              <div className="mb-3 flex items-center justify-between">
                <p className="text-sm font-medium text-slate-200">
                  {monthLabel}
                </p>
              </div>
              <div className="grid grid-cols-7 gap-1 text-center text-xs text-slate-400">
                {"SMTWTFS".split("").map((day) => (
                  <span key={day}>{day}</span>
                ))}
              </div>
              <div className="mt-2 grid grid-cols-7 gap-1">
                {monthGridDays.map(({ date, inMonth }) => {
                  const isToday = sameDay(date, new Date());
                  const isActive = sameDay(date, activeDate);
                  return (
                    <button
                      key={date.toISOString()}
                      type="button"
                      onClick={() => setActiveDate(date)}
                      className={`h-8 rounded-md text-xs transition ${
                        isActive
                          ? "bg-cyan-500 text-slate-950"
                          : isToday
                            ? "bg-cyan-500/20 text-cyan-200"
                            : inMonth
                              ? "text-slate-200 hover:bg-white/10"
                              : "text-slate-500 hover:bg-white/5"
                      }`}
                    >
                      {date.getDate()}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-slate-900/70 p-4">
              <h2 className="mb-3 text-sm font-medium text-slate-200">
                Upcoming reminders
              </h2>
              {reminderItems.length === 0 ? (
                <p className="text-sm text-slate-400">
                  No upcoming reminders this week.
                </p>
              ) : (
                <ul className="space-y-3">
                  {reminderItems.map((item) => (
                    <li
                      key={item.id}
                      className="rounded-lg border border-white/10 bg-slate-800/70 p-3"
                    >
                      <p className="text-sm font-medium text-slate-100">
                        {item.appointmentName}
                      </p>
                      <p className="mt-1 text-xs text-cyan-300">
                        {item.date.toLocaleString([], {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                      <p className="mt-1 text-xs text-slate-300">
                        {item.message}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </aside>

          <section className="space-y-3">
            <div className="rounded-2xl border border-white/10 bg-slate-900/70 p-3">
              {selectedDateTime ? (
                <p className="text-sm text-slate-300">
                  Selected slot: {selectedDateTime.toLocaleString()}
                </p>
              ) : (
                <p className="text-sm text-slate-400">
                  Click any slot to add an appointment.
                </p>
              )}
            </div>

            {isLoading ? (
              <p className="text-slate-300">Loading week appointments...</p>
            ) : null}
            {error instanceof Error ? (
              <p className="text-red-300">{error.message}</p>
            ) : null}

            <WeekView
              activeDate={activeDate}
              appointments={appointments}
              onAddClick={(dateTime) => {
                setSelectedDateTime(dateTime);
                setIsModalOpen(true);
              }}
              onAppointmentClick={(appointment) => {
                setSelectedDateTime(new Date(appointment.startTime));
              }}
            />
          </section>
        </div>
      </section>

      <AddAppointmentModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={() => {
          void queryClient.invalidateQueries({ queryKey: ["appointments"] });
        }}
      />
    </main>
  );
}
