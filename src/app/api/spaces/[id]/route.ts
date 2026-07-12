import { NextRequest, NextResponse } from "next/server";
import { getPool } from "@/lib/db";
import { isAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

const SPACE_FIELDS =
  "id, name, type, capacity, price_per_hour, active, sort, photos, description, badge, floor, location, amenities";

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  if (!isAdmin()) return NextResponse.json({ error: "Нет доступа" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const pool = getPool();
  const { rows } = await pool.query(
    `UPDATE cw_spaces SET
       name = COALESCE($2, name),
       capacity = COALESCE($3, capacity),
       active = COALESCE($4, active),
       price_per_hour = COALESCE($5, price_per_hour),
       photos = COALESCE($6, photos),
       description = COALESCE($7, description),
       badge = COALESCE($8, badge),
       floor = COALESCE($9, floor),
       location = COALESCE($10, location),
       amenities = COALESCE($11, amenities)
     WHERE id = $1
     RETURNING ${SPACE_FIELDS}`,
    [
      Number(params.id),
      body.name !== undefined ? String(body.name).trim() : null,
      body.capacity !== undefined ? Number(body.capacity) : null,
      body.active !== undefined ? Boolean(body.active) : null,
      body.price_per_hour !== undefined ? Number(body.price_per_hour) : null,
      body.photos !== undefined ? body.photos.map((p: string) => String(p).trim()).filter(Boolean) : null,
      body.description !== undefined ? String(body.description).trim() : null,
      body.badge !== undefined ? String(body.badge).trim() : null,
      body.floor !== undefined ? String(body.floor).trim() : null,
      body.location !== undefined ? String(body.location).trim() : null,
      body.amenities !== undefined ? body.amenities.map((a: string) => String(a).trim()).filter(Boolean) : null,
    ]
  );
  if (!rows[0]) return NextResponse.json({ error: "Не найдено" }, { status: 404 });
  return NextResponse.json(rows[0]);
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  if (!isAdmin()) return NextResponse.json({ error: "Нет доступа" }, { status: 401 });
  const pool = getPool();
  await pool.query("DELETE FROM cw_spaces WHERE id = $1", [Number(params.id)]);
  return NextResponse.json({ ok: true });
}
