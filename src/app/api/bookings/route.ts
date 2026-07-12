import { NextRequest, NextResponse } from "next/server";
import { getPool } from "@/lib/db";
import { isAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const OPEN_HOUR = 9;
const CLOSE_HOUR = 21;
// Бронь блокирует время сразу, ещё до подтверждения администратором
const OCCUPYING_STATUSES = ["pending", "confirmed"];

export async function GET(req: NextRequest) {
  const date = req.nextUrl.searchParams.get("date");
  if (!date || !DATE_RE.test(date)) {
    return NextResponse.json({ error: "Нужна дата в формате YYYY-MM-DD" }, { status: 400 });
  }
  const admin = isAdmin();
  const pool = getPool();
  const { rows } = await pool.query(
    `SELECT b.id, b.space_id, b.date, b.start_hour, b.end_hour, b.status,
            b.client_name, b.client_phone, b.price_total, b.paid, b.created_at,
            s.name AS space_name, s.type AS space_type
     FROM cw_bookings b
     JOIN cw_spaces s ON s.id = b.space_id
     WHERE b.date = $1 AND b.status = ANY($2)
     ORDER BY b.start_hour, s.sort`,
    [date, admin ? [...OCCUPYING_STATUSES, "cancelled"] : OCCUPYING_STATUSES]
  );
  if (admin) return NextResponse.json(rows);
  // Публичная версия — без персональных данных и без отменённых
  return NextResponse.json(
    rows.map((r) => ({
      id: r.id,
      space_id: r.space_id,
      date: r.date,
      start_hour: r.start_hour,
      end_hour: r.end_hour,
    }))
  );
}

export async function POST(req: NextRequest) {
  const admin = isAdmin();
  const body = await req.json().catch(() => null);
  const spaceId = Number(body?.space_id);
  const name = String(body?.client_name || "").trim();
  const phone = String(body?.client_phone || "").trim();
  const date = String(body?.date || "");
  const start = Number(body?.start_hour);
  const end = Number(body?.end_hour);
  // Публичные заявки всегда ждут подтверждения; администратор бронирует сразу подтверждённым
  const status = admin && body?.status === "pending" ? "pending" : admin ? "confirmed" : "pending";
  const paid = admin && body?.paid === true;

  if (!spaceId || !name || !phone || !DATE_RE.test(date)) {
    return NextResponse.json({ error: "Заполните имя, телефон и дату" }, { status: 400 });
  }
  if (!(start >= OPEN_HOUR && end <= CLOSE_HOUR && start < end)) {
    return NextResponse.json(
      { error: `Время должно быть в пределах ${OPEN_HOUR}:00–${CLOSE_HOUR}:00` },
      { status: 400 }
    );
  }

  const pool = getPool();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const space = await client.query(
      "SELECT id, name, type, capacity, price_per_hour FROM cw_spaces WHERE id = $1 AND active = TRUE FOR UPDATE",
      [spaceId]
    );
    if (!space.rows[0]) {
      await client.query("ROLLBACK");
      return NextResponse.json({ error: "Пространство не найдено" }, { status: 404 });
    }
    const sp = space.rows[0];

    if (sp.type === "room") {
      const conflict = await client.query(
        `SELECT id FROM cw_bookings
         WHERE space_id = $1 AND date = $2 AND status = ANY($3)
           AND NOT (end_hour <= $4 OR start_hour >= $5)
         LIMIT 1`,
        [spaceId, date, OCCUPYING_STATUSES, start, end]
      );
      if (conflict.rows[0]) {
        await client.query("ROLLBACK");
        return NextResponse.json(
          { error: "Это время уже занято. Обновите страницу и выберите другое." },
          { status: 409 }
        );
      }
    } else {
      // Опенспейс — общий лимит мест, без привязки к конкретному месту
      const overlapping = await client.query(
        `SELECT COUNT(*)::int AS n FROM cw_bookings
         WHERE space_id = $1 AND date = $2 AND status = ANY($3)
           AND NOT (end_hour <= $4 OR start_hour >= $5)`,
        [spaceId, date, OCCUPYING_STATUSES, start, end]
      );
      if (overlapping.rows[0].n >= sp.capacity) {
        await client.query("ROLLBACK");
        return NextResponse.json(
          { error: "На это время свободных мест не осталось. Выберите другое время." },
          { status: 409 }
        );
      }
    }

    const priceTotal = sp.price_per_hour * (end - start);
    const ins = await client.query(
      `INSERT INTO cw_bookings (space_id, client_name, client_phone, date, start_hour, end_hour, status, price_total, paid)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING id, space_id, date, start_hour, end_hour, status, price_total, paid`,
      [spaceId, name, phone, date, start, end, status, priceTotal, paid]
    );
    await client.query("COMMIT");
    return NextResponse.json(
      { ...ins.rows[0], space_name: sp.name },
      { status: 201 }
    );
  } catch (e) {
    await client.query("ROLLBACK");
    return NextResponse.json({ error: "Ошибка сервера, попробуйте ещё раз" }, { status: 500 });
  } finally {
    client.release();
  }
}
