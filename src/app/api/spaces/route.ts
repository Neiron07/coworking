import { NextRequest, NextResponse } from "next/server";
import { getPool } from "@/lib/db";
import { isAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

const SPACE_FIELDS =
  "id, name, type, capacity, price_per_hour, active, sort, photos, description, badge, floor, location, amenities";

export async function GET(req: NextRequest) {
  const type = req.nextUrl.searchParams.get("type");
  const admin = isAdmin();
  const pool = getPool();
  const params: string[] = [];
  let where = admin ? "TRUE" : "active = TRUE";
  if (type === "room" || type === "seat") {
    params.push(type);
    where += ` AND type = $${params.length}`;
  }
  const { rows } = await pool.query(
    `SELECT ${SPACE_FIELDS} FROM cw_spaces WHERE ${where} ORDER BY sort, id`,
    params
  );
  return NextResponse.json(rows);
}

export async function POST(req: NextRequest) {
  if (!isAdmin()) return NextResponse.json({ error: "Нет доступа" }, { status: 401 });
  const body = await req.json().catch(() => null);
  if (!body?.name || !["room", "seat"].includes(body?.type)) {
    return NextResponse.json({ error: "Укажите название и тип (room/seat)" }, { status: 400 });
  }
  const capacity = Number(body.capacity) > 0 ? Number(body.capacity) : 1;
  const pricePerHour = Number(body.price_per_hour) >= 0 ? Number(body.price_per_hour) : 0;
  const pool = getPool();
  const { rows } = await pool.query(
    `INSERT INTO cw_spaces (name, type, capacity, price_per_hour, sort)
     VALUES ($1, $2, $3, $4, COALESCE((SELECT MAX(sort) + 1 FROM cw_spaces), 1))
     RETURNING ${SPACE_FIELDS}`,
    [String(body.name).trim(), body.type, capacity, pricePerHour]
  );
  return NextResponse.json(rows[0], { status: 201 });
}
