import { NextResponse } from "next/server";
import { getPool } from "@/lib/db";
import { isAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

// CRM: агрегаты по клиентам (без отменённых броней)
export async function GET() {
  if (!isAdmin()) return NextResponse.json({ error: "Нет доступа" }, { status: 401 });
  const pool = getPool();
  const { rows } = await pool.query(
    `SELECT client_name, client_phone,
            COUNT(*)::int AS bookings,
            COUNT(*) FILTER (WHERE status = 'pending')::int AS pending,
            SUM(end_hour - start_hour)::int AS hours,
            COALESCE(SUM(price_total) FILTER (WHERE paid), 0)::int AS paid_amount,
            COALESCE(SUM(price_total) FILTER (WHERE NOT paid), 0)::int AS unpaid_amount,
            MAX(date) AS last_date,
            MIN(date) AS first_date
     FROM cw_bookings
     WHERE status <> 'cancelled'
     GROUP BY client_name, client_phone
     ORDER BY paid_amount DESC, last_date DESC`
  );
  return NextResponse.json(rows);
}
