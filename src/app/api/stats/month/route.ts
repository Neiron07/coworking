import { NextRequest, NextResponse } from "next/server";
import { getPool } from "@/lib/db";
import { isAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

const MONTH_RE = /^\d{4}-\d{2}$/;

// Сводка по дням месяца для мини-календаря админки: сколько броней и есть ли неподтверждённые
export async function GET(req: NextRequest) {
  if (!isAdmin()) return NextResponse.json({ error: "Нет доступа" }, { status: 401 });
  const month = req.nextUrl.searchParams.get("month");
  if (!month || !MONTH_RE.test(month)) {
    return NextResponse.json({ error: "Нужен месяц в формате YYYY-MM" }, { status: 400 });
  }
  const pool = getPool();
  const { rows } = await pool.query(
    `SELECT date,
            COUNT(*)::int AS total,
            COUNT(*) FILTER (WHERE status = 'pending')::int AS pending
     FROM cw_bookings
     WHERE date LIKE $1 AND status <> 'cancelled'
     GROUP BY date`,
    [`${month}-%`]
  );
  return NextResponse.json(rows);
}
