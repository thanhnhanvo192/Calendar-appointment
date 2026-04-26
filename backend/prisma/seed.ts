import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database...");

  // Tạo 2 users
  const user1 = await prisma.user.create({
    data: { id: "user-1", name: "Nguyen Van A" },
  });
  const user2 = await prisma.user.create({
    data: { id: "user-2", name: "Le Thi B" },
  });

  // Lấy ngày đầu tuần hiện tại (thứ 2)
  const now = new Date();
  const monday = new Date(now);
  monday.setDate(now.getDate() - now.getDay() + 1);
  monday.setHours(0, 0, 0, 0);

  const wednesday = new Date(monday);
  wednesday.setDate(monday.getDate() + 2);

  const friday = new Date(monday);
  friday.setDate(monday.getDate() + 4);

  // Appointment 1 — Regular (thứ 2, 9:00–9:30)
  await prisma.appointment.create({
    data: {
      name: "Team Standup",
      location: "Zoom",
      startTime: new Date(monday.setHours(9, 0, 0, 0)),
      endTime: new Date(monday.setHours(9, 30, 0, 0)),
      duration: 30,
    },
  });

  // Appointment 2 — Có Reminder (thứ 4, 2:00–3:00)
  const appt2 = await prisma.appointment.create({
    data: {
      name: "Q2 Planning Review",
      location: "Room 3B",
      startTime: new Date(wednesday.setHours(14, 0, 0, 0)),
      endTime: new Date(wednesday.setHours(15, 0, 0, 0)),
      duration: 60,
      reminders: {
        create: {
          time: new Date(wednesday.setHours(13, 45, 0, 0)),
          message: "Chuẩn bị tài liệu Q2 trước 15 phút",
        },
      },
    },
  });

  // Appointment 3 — Group Meeting (thứ 6, 10:00–11:00)
  const appt3 = await prisma.appointment.create({
    data: {
      name: "Sprint Retrospective",
      location: "Meeting Room A",
      startTime: new Date(friday.setHours(10, 0, 0, 0)),
      endTime: new Date(friday.setHours(11, 0, 0, 0)),
      duration: 60,
      groupMeeting: {
        create: {
          participants: {
            create: [{ userId: user1.id }, { userId: user2.id }],
          },
        },
      },
    },
  });

  console.log("✔ Created 2 users");
  console.log("✔ Created 3 appointments");
  console.log("✔ Created 1 reminder");
  console.log("✔ Created 1 group meeting with 2 participants");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
