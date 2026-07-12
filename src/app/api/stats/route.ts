import { NextRequest, NextResponse } from "next/server";
import { getPool } from "@/lib/db";
import { isAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

const OCCUPYING_STATUSES = ["pending", "confirmed"];

export async function GET(req: NextRequest) {
  if (!isAdmin()) return NextResponse.json({ error: "Нет доступа" }, { status: 401 });
  const date = req.nextUrl.searchParams.get("date") || new Date().toISOString().slice(0, 10);
  const pool = getPool();

  const [byDay, pending, roomLoad, seatsBusy] = await Promise.all([
    pool.query(
      "SELECT COUNT(*)::int AS n FROM cw_bookings WHERE date = $1 AND status = ANY($2)",
      [date, OCCUPYING_STATUSES]
    ),
    pool.query(
      "SELECT COUNT(*)::int AS n FROM cw_bookings WHERE date = $1 AND status = 'pending'",
      [date]
    ),
    pool.query(
      `SELECT COALESCE(SUM(b.end_hour - b.start_hour), 0)::int AS booked,
              (SELECT COUNT(*)::int FROM cw_spaces WHERE type = 'room' AND active) AS rooms
       FROM cw_bookings b
       JOIN cw_spaces s ON s.id = b.space_id
       WHERE b.date = $1 AND b.status = ANY($2) AND s.type = 'room'`,
      [date, OCCUPYING_STATUSES]
    ),
    pool.query(
      `SELECT COALESCE(COUNT(*), 0)::int AS busy,
              (SELECT COALESCE(SUM(capacity), 0)::int FROM cw_spaces WHERE type = 'seat' AND active) AS total
       FROM cw_bookings b
       JOIN cw_spaces s ON s.id = b.space_id
       WHERE b.date = $1 AND b.status = ANY($2) AND s.type = 'seat'`,
      [date, OCCUPYING_STATUSES]
    ),
  ]);

  const rooms = roomLoad.rows[0].rooms || 0;
  const roomHoursTotal = rooms * 12; // 09:00–21:00
  return NextResponse.json({
    date,
    bookingsToday: byDay.rows[0].n,
    pendingToday: pending.rows[0].n,
    roomLoadPercent: roomHoursTotal
      ? Math.round((roomLoad.rows[0].booked / roomHoursTotal) * 100)
      : 0,
    seatsBusy: seatsBusy.rows[0].busy,
    seatsTotal: seatsBusy.rows[0].total,
  });
}
