import type { Appointment } from "@calendar/shared";

type WeekViewProps = {
  activeDate: Date;
  appointments: Appointment[];
  onAddClick: (dateTime: Date) => void;
  onAppointmentClick: (appointment: Appointment) => void;
};

const START_HOUR = 7;
const END_HOUR = 20;
const HOUR_HEIGHT = 48;
const HOURS = Array.from(
  { length: END_HOUR - START_HOUR + 1 },
  (_, index) => START_HOUR + index,
);

function startOfWeek(date: Date): Date {
  const result = new Date(date);
  const day = result.getDay();
  result.setDate(result.getDate() - day);
  result.setHours(0, 0, 0, 0);
  return result;
}

function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

function sameDay(left: Date, right: Date): boolean {
  return (
    left.getFullYear() === right.getFullYear() &&
    left.getMonth() === right.getMonth() &&
    left.getDate() === right.getDate()
  );
}

function formatDayName(date: Date): string {
  return date.toLocaleDateString(undefined, { weekday: "short" });
}

function formatDayNumber(date: Date): string {
  return date.toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

function formatHour(hour: number): string {
  return `${String(hour).padStart(2, "0")}:00`;
}

function formatStartTime(date: Date): string {
  return date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

function appointmentColorClass(appointment: Appointment): string {
  if (appointment.groupMeetingId) {
    return "bg-purple-500/90 hover:bg-purple-400";
  }

  if (appointment.reminders?.length) {
    return "bg-teal-500/90 hover:bg-teal-400";
  }

  return "bg-blue-500/90 hover:bg-blue-400";
}

export default function WeekView({
  activeDate,
  appointments,
  onAddClick,
  onAppointmentClick,
}: WeekViewProps) {
  const weekStart = startOfWeek(activeDate);
  const weekDays = Array.from({ length: 7 }, (_, index) =>
    addDays(weekStart, index),
  );
  const today = new Date();
  const totalHeight = HOURS.length * HOUR_HEIGHT;

  return (
    <div className="overflow-auto rounded-2xl border border-white/10 bg-slate-900/70">
      <div className="min-w-[960px]">
        <div className="sticky top-0 z-20 grid grid-cols-[80px_repeat(7,minmax(0,1fr))] border-b border-white/10 bg-slate-950/95 backdrop-blur">
          <div className="border-r border-white/10 px-2 py-3 text-xs uppercase tracking-wide text-slate-400">
            Time
          </div>
          {weekDays.map((day) => {
            const isToday = sameDay(day, today);

            return (
              <div
                key={day.toISOString()}
                className={`border-r border-white/10 px-2 py-3 text-center last:border-r-0 ${isToday ? "bg-cyan-500/10" : ""}`}
              >
                <p className="text-xs uppercase tracking-wide text-slate-400">
                  {formatDayName(day)}
                </p>
                <p
                  className={`text-sm font-semibold ${isToday ? "text-cyan-300" : "text-slate-100"}`}
                >
                  {formatDayNumber(day)}
                </p>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-[80px_repeat(7,minmax(0,1fr))]">
          <div className="border-r border-white/10">
            {HOURS.map((hour) => (
              <div
                key={hour}
                className="h-12 border-b border-white/10 px-2 py-1 text-xs text-slate-400"
              >
                {formatHour(hour)}
              </div>
            ))}
          </div>

          {weekDays.map((day) => {
            const isToday = sameDay(day, today);

            const dayAppointments = appointments.filter((appointment) =>
              sameDay(new Date(appointment.startTime), day),
            );

            return (
              <div
                key={day.toISOString()}
                className={`relative border-r border-white/10 last:border-r-0 ${isToday ? "bg-cyan-500/5" : ""}`}
                style={{ height: `${totalHeight}px` }}
              >
                {HOURS.map((hour) => (
                  <button
                    key={hour}
                    type="button"
                    onClick={() => {
                      const slotDate = new Date(day);
                      slotDate.setHours(hour, 0, 0, 0);
                      onAddClick(slotDate);
                    }}
                    className="absolute left-0 right-0 border-b border-white/10 text-left"
                    style={{
                      top: `${(hour - START_HOUR) * HOUR_HEIGHT}px`,
                      height: `${HOUR_HEIGHT}px`,
                    }}
                    aria-label={`Add appointment on ${day.toDateString()} at ${formatHour(hour)}`}
                  />
                ))}

                {dayAppointments.map((appointment) => {
                  const start = new Date(appointment.startTime);
                  const startHour = start.getHours();
                  const startMinutes = start.getMinutes();
                  const top =
                    (startHour - START_HOUR) * HOUR_HEIGHT +
                    (startMinutes / 60) * HOUR_HEIGHT;
                  const rawHeight = (appointment.duration / 60) * HOUR_HEIGHT;
                  const height = Math.max(rawHeight, 24);

                  return (
                    <button
                      key={appointment.id}
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        onAppointmentClick(appointment);
                      }}
                      className={`absolute left-1 right-1 rounded-md px-2 py-1 text-left text-xs text-white shadow ${appointmentColorClass(appointment)}`}
                      style={{
                        top: `${top}px`,
                        height: `${height}px`,
                      }}
                    >
                      <p className="truncate font-semibold">
                        {appointment.name}
                      </p>
                      <p className="truncate text-[11px] text-white/90">
                        {formatStartTime(start)}
                      </p>
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
