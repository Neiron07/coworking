import { NextRequest, NextResponse } from "next/server";
import { getPool } from "@/lib/db";
import { isAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

function fmt(d: Date) {
  return d.toISOString().slice(0, 10);
}
function dateRange(start: string, end: string) {
  const out: string[] = [];
  const cur = new Date(start + "T00:00:00Z");
  const last = new Date(end + "T00:00:00Z");
  while (cur <= last) {
    out.push(fmt(cur));
    cur.setUTCDate(cur.getUTCDate() + 1);
  }
  return out;
}

export async function GET(req: NextRequest) {
  if (!isAdmin()) return NextResponse.json({ error: "Нет доступа" }, { status: 401 });
  const days = Math.min(90, Math.max(7, Number(req.nextUrl.searchParams.get("days")) || 30));

  const endDate = new Date();
  const startDate = new Date(endDate);
  startDate.setUTCDate(startDate.getUTCDate() - (days - 1));
  const prevEndDate = new Date(startDate);
  prevEndDate.setUTCDate(prevEndDate.getUTCDate() - 1);
  const prevStartDate = new Date(prevEndDate);
  prevStartDate.setUTCDate(prevStartDate.getUTCDate() - (days - 1));

  const start = fmt(startDate);
  const end = fmt(endDate);
  const prevStart = fmt(prevStartDate);
  const prevEnd = fmt(prevEndDate);

  const pool = getPool();
  const [current, previous, revenueByDay, roomBookedByDay, roomsCount, topSpaces, newClients, totalClients] =
    await Promise.all([
      pool.query(
        `SELECT COUNT(*) FILTER (WHERE status <> 'cancelled')::int AS bookings,
                COALESCE(SUM(price_total) FILTER (WHERE status = 'confirmed' AND paid), 0)::int AS revenue
         FROM cw_bookings WHERE date BETWEEN $1 AND $2`,
        [start, end]
      ),
      pool.query(
        `SELECT COUNT(*) FILTER (WHERE status <> 'cancelled')::int AS bookings,
                COALESCE(SUM(price_total) FILTER (WHERE status = 'confirmed' AND paid), 0)::int AS revenue
         FROM cw_bookings WHERE date BETWEEN $1 AND $2`,
        [prevStart, prevEnd]
      ),
      pool.query(
        `SELECT date, COALESCE(SUM(price_total) FILTER (WHERE status = 'confirmed' AND paid), 0)::int AS revenue
         FROM cw_bookings WHERE date BETWEEN $1 AND $2 GROUP BY date`,
        [start, end]
      ),
      pool.query(
        `SELECT b.date, COALESCE(SUM(b.end_hour - b.start_hour), 0)::int AS booked
         FROM cw_bookings b JOIN cw_spaces s ON s.id = b.space_id
         WHERE b.date BETWEEN $1 AND $2 AND b.status IN ('pending','confirmed') AND s.type = 'room'
         GROUP BY b.date`,
        [start, end]
      ),
      pool.query("SELECT COUNT(*)::int AS n FROM cw_spaces WHERE type = 'room' AND active"),
      pool.query(
        `SELECT s.id, s.name, s.type,
                COUNT(b.id) FILTER (WHERE b.status <> 'cancelled')::int AS bookings,
                COALESCE(SUM(b.price_total) FILTER (WHERE b.status = 'confirmed' AND b.paid), 0)::int AS revenue
         FROM cw_spaces s
         LEFT JOIN cw_bookings b ON b.space_id = s.id AND b.date BETWEEN $1 AND $2
         GROUP BY s.id, s.name, s.type
         ORDER BY revenue DESC, bookings DESC
         LIMIT 6`,
        [start, end]
      ),
      pool.query(
        `WITH first_seen AS (
           SELECT client_phone, MIN(date) AS first_date FROM cw_bookings
           WHERE status <> 'cancelled' GROUP BY client_phone
         )
         SELECT COUNT(*)::int AS n FROM first_seen WHERE first_date BETWEEN $1 AND $2`,
        [start, end]
      ),
      pool.query(
        `SELECT COUNT(DISTINCT client_phone)::int AS n FROM cw_bookings WHERE status <> 'cancelled'`
      ),
    ]);

  const revenueMap: Record<string, number> = {};
  revenueByDay.rows.forEach((r) => (revenueMap[r.date] = r.revenue));
  const bookedMap: Record<string, number> = {};
  roomBookedByDay.rows.forEach((r) => (bookedMap[r.date] = r.booked));

  const rooms = roomsCount.rows[0].n || 0;
  const roomHoursPerDay = rooms * 12; // 09:00–21:00

  const days_ = dateRange(start, end);
  const revenueSeries = days_.map((d) => ({ date: d, value: revenueMap[d] || 0 }));
  const occupancySeries = days_.map((d) => ({
    date: d,
    value: roomHoursPerDay ? Math.round(((bookedMap[d] || 0) / roomHoursPerDay) * 100) : 0,
  }));
  const avgOccupancy = occupancySeries.length
    ? Math.round(occupancySeries.reduce((s, d) => s + d.value, 0) / occupancySeries.length)
    : 0;

  function delta(cur: number, prev: number) {
    if (prev === 0) return cur > 0 ? 100 : 0;
    return Math.round(((cur - prev) / prev) * 100);
  }

  return NextResponse.json({
    period: { start, end, days },
    revenue: current.rows[0].revenue,
    revenueDeltaPercent: delta(current.rows[0].revenue, previous.rows[0].revenue),
    bookings: current.rows[0].bookings,
    bookingsDeltaPercent: delta(current.rows[0].bookings, previous.rows[0].bookings),
    avgOccupancyPercent: avgOccupancy,
    newClients: newClients.rows[0].n,
    totalClients: totalClients.rows[0].n,
    revenueSeries,
    occupancySeries,
    topSpaces: topSpaces.rows,
  });
}
