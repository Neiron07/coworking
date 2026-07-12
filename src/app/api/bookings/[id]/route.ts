import { NextRequest, NextResponse } from "next/server";
import { getPool } from "@/lib/db";
import { isAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

const STATUSES = ["pending", "confirmed", "cancelled"];

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  if (!isAdmin()) return NextResponse.json({ error: "Нет доступа" }, { status: 401 });
  const body = await req.json().catch(() => ({}));

  if (body.status !== undefined && !STATUSES.includes(body.status)) {
    return NextResponse.json({ error: "status: pending | confirmed | cancelled" }, { status: 400 });
  }
  if (body.status === undefined && body.paid === undefined) {
    return NextResponse.json({ error: "Нечего обновлять" }, { status: 400 });
  }

  const pool = getPool();
  const { rows } = await pool.query(
    `UPDATE cw_bookings SET
       status = COALESCE($2, status),
       paid = COALESCE($3, paid)
     WHERE id = $1
     RETURNING id, status, paid`,
    [
      Number(params.id),
      body.status !== undefined ? body.status : null,
      body.paid !== undefined ? Boolean(body.paid) : null,
    ]
  );
  if (!rows[0]) return NextResponse.json({ error: "Не найдено" }, { status: 404 });
  return NextResponse.json(rows[0]);
}
