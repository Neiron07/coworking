"use client";

import { useEffect, useMemo, useState } from "react";

const OPEN = 9;
const CLOSE = 21;
const HOURS = Array.from({ length: CLOSE - OPEN }, (_, i) => OPEN + i);

type Space = {
  id: number;
  name: string;
  type: "room" | "seat";
  capacity: number;
  price_per_hour: number;
  photos: string[];
  description: string;
  badge: string;
  floor: string;
  location: string;
  amenities: string[];
};
type Booking = { id: number; space_id: number; start_hour: number; end_hour: number };

function fmtDate(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function fmtPrice(n: number) {
  return `${n.toLocaleString("ru-RU")} ₸`;
}

const WEEKDAYS = ["вс", "пн", "вт", "ср", "чт", "пт", "сб"];
const MONTHS = ["янв", "фев", "мар", "апр", "мая", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];

function IconUsers() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-3.5 h-3.5">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function IconBuilding() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-3.5 h-3.5">
      <rect x="4" y="2" width="16" height="20" rx="1" />
      <path d="M9 22v-4h6v4M8 6h.01M12 6h.01M16 6h.01M8 10h.01M12 10h.01M16 10h.01M8 14h.01M12 14h.01M16 14h.01" strokeLinecap="round" />
    </svg>
  );
}
function IconPin() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-3.5 h-3.5">
      <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  );
}
function IconWhatsapp() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
      <path d="M17.47 14.38c-.29-.15-1.71-.84-1.98-.94-.27-.1-.46-.15-.66.15-.2.29-.76.94-.93 1.13-.17.2-.34.22-.63.07-.29-.15-1.22-.45-2.32-1.43-.86-.76-1.44-1.71-1.6-2-.17-.29-.02-.45.13-.6.13-.13.29-.34.44-.51.15-.17.2-.29.29-.49.1-.2.05-.37-.02-.51-.07-.15-.66-1.59-.91-2.18-.24-.57-.48-.5-.66-.5-.17-.01-.37-.01-.56-.01-.2 0-.51.07-.78.37-.27.29-1.02 1-1.02 2.44s1.05 2.83 1.19 3.03c.15.2 2.06 3.14 4.99 4.4.7.3 1.24.48 1.67.61.7.22 1.34.19 1.84.12.56-.08 1.71-.7 1.96-1.37.24-.68.24-1.26.17-1.38-.07-.12-.27-.2-.56-.34Z" />
      <path d="M12.04 2.13c-5.46 0-9.9 4.42-9.9 9.87 0 1.74.46 3.43 1.33 4.92L2 22l5.2-1.36a9.9 9.9 0 0 0 4.84 1.24h.01c5.46 0 9.9-4.42 9.9-9.87 0-2.64-1.03-5.11-2.9-6.98a9.86 9.86 0 0 0-6.99-2.9Zm5.79 15.61a8.24 8.24 0 0 1-5.79 2.38h-.01a8.2 8.2 0 0 1-4.19-1.15l-.3-.18-3.09.81.82-3-.2-.31a8.18 8.18 0 0 1-1.27-4.39c0-4.53 3.7-8.22 8.24-8.22a8.2 8.2 0 0 1 5.82 2.41 8.15 8.15 0 0 1 2.41 5.81c0 4.53-3.7 8.22-8.24 8.22Z" />
    </svg>
  );
}
const WHATSAPP_NUMBER = "77010657700";
const WHATSAPP_LINK = `https://wa.me/${WHATSAPP_NUMBER}`;

function PhotoBanner({ space }: { space: Space }) {
  const [i, setI] = useState(0);
  const photos = space.photos || [];
  return (
    <div className="relative h-40 sm:h-48 bg-paper overflow-hidden">
      {photos.length > 0 ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photos[i]} alt={space.name} className="w-full h-full object-cover" />
      ) : (
        <div className="blueprint w-full h-full flex items-center justify-center">
          <span className="font-display font-bold text-cobalt/30 text-lg">{space.name}</span>
        </div>
      )}
      {space.badge && (
        <span className="absolute top-3 left-3 bg-white/90 backdrop-blur text-cobalt text-[10px] font-bold uppercase tracking-wide rounded-full px-2.5 py-1">
          {space.badge}
        </span>
      )}
      {photos.length > 1 && (
        <div className="absolute bottom-2.5 left-0 right-0 flex justify-center gap-1.5">
          {photos.map((_, idx) => (
            <button
              key={idx}
              onClick={() => setI(idx)}
              className={`w-1.5 h-1.5 rounded-full transition-colors ${
                idx === i ? "bg-white" : "bg-white/50"
              }`}
              aria-label={`Фото ${idx + 1}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function SpaceMeta({ space }: { space: Space }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted font-mono mt-1">
      <span className="inline-flex items-center gap-1">
        <IconUsers /> до {space.capacity} чел.
      </span>
      {space.floor && (
        <span className="inline-flex items-center gap-1">
          <IconBuilding /> {space.floor}
        </span>
      )}
      {space.location && (
        <span className="inline-flex items-center gap-1">
          <IconPin /> {space.location}
        </span>
      )}
    </div>
  );
}

export default function Home() {
  const days = useMemo(() => {
    const arr: Date[] = [];
    const now = new Date();
    for (let i = 0; i < 14; i++) {
      const d = new Date(now);
      d.setDate(now.getDate() + i);
      arr.push(d);
    }
    return arr;
  }, []);

  const [date, setDate] = useState(fmtDate(new Date()));
  const [tab, setTab] = useState<"rooms" | "seats">("rooms");
  const [spaces, setSpaces] = useState<Space[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  // выбор слота для зала: roomId + диапазон часов
  const [roomSel, setRoomSel] = useState<{ roomId: number; start: number; end: number } | null>(null);
  // диапазон времени для опенспейса (места выбирать не нужно — есть общий лимит)
  const [seatRange, setSeatRange] = useState({ start: OPEN, end: OPEN + 2 });

  const [form, setForm] = useState({ name: "", phone: "" });
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  const isToday = date === fmtDate(new Date());
  const nowHour = new Date().getHours();

  async function load() {
    setLoading(true);
    const [s, b] = await Promise.all([
      fetch("/api/spaces").then((r) => r.json()),
      fetch(`/api/bookings?date=${date}`).then((r) => r.json()),
    ]);
    setSpaces(Array.isArray(s) ? s : []);
    setBookings(Array.isArray(b) ? b : []);
    setLoading(false);
  }

  useEffect(() => {
    load();
    setRoomSel(null);
    setMessage(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date]);

  const rooms = spaces.filter((s) => s.type === "room");
  const openspace = spaces.find((s) => s.type === "seat") || null;

  function busyAt(spaceId: number, hour: number) {
    return bookings.some(
      (b) => b.space_id === spaceId && hour >= b.start_hour && hour < b.end_hour
    );
  }
  const openspaceBusyInRange = openspace
    ? bookings.filter(
        (b) =>
          b.space_id === openspace.id &&
          !(b.end_hour <= seatRange.start || b.start_hour >= seatRange.end)
      ).length
    : 0;
  const openspaceFree = openspace ? Math.max(0, openspace.capacity - openspaceBusyInRange) : 0;

  function clickRoomSlot(roomId: number, hour: number) {
    setMessage(null);
    if (!roomSel || roomSel.roomId !== roomId) {
      setRoomSel({ roomId, start: hour, end: hour + 1 });
      return;
    }
    // расширяем диапазон, если слот смежный и всё между свободно
    if (hour === roomSel.end && !busyAt(roomId, hour)) {
      setRoomSel({ ...roomSel, end: hour + 1 });
    } else if (hour === roomSel.start - 1 && !busyAt(roomId, hour)) {
      setRoomSel({ ...roomSel, start: hour });
    } else {
      setRoomSel({ roomId, start: hour, end: hour + 1 });
    }
  }

  const selection =
    tab === "rooms" && roomSel
      ? {
          space: rooms.find((r) => r.id === roomSel.roomId),
          start: roomSel.start,
          end: roomSel.end,
        }
      : tab === "seats" && openspace && openspaceFree > 0
      ? {
          space: openspace,
          start: seatRange.start,
          end: seatRange.end,
        }
      : null;

  const selectionPrice = selection?.space
    ? selection.space.price_per_hour * (selection.end - selection.start)
    : 0;

  async function submit() {
    if (!selection?.space) return;
    if (!form.name.trim() || !form.phone.trim()) {
      setMessage({ kind: "err", text: "Укажите имя и телефон" });
      return;
    }
    setSending(true);
    setMessage(null);
    const res = await fetch("/api/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        space_id: selection.space.id,
        client_name: form.name,
        client_phone: form.phone,
        date,
        start_hour: selection.start,
        end_hour: selection.end,
      }),
    });
    const data = await res.json();
    setSending(false);
    if (!res.ok) {
      setMessage({ kind: "err", text: data.error || "Ошибка" });
      load();
      return;
    }
    setMessage({
      kind: "ok",
      text: `Заявка отправлена: ${data.space_name}, ${date}, ${selection.start}:00–${selection.end}:00. Ожидайте подтверждения администратора.`,
    });
    setRoomSel(null);
    setForm({ name: "", phone: "" });
    load();
  }

  return (
    <main className="min-h-screen">
      {/* Шапка */}
      <header className="border-b border-line bg-white/80 backdrop-blur sticky top-0 z-10">
        <div className="mx-auto max-w-6xl px-4 py-4 flex items-center justify-between">
          <div>
            <div className="font-display font-900 text-xl tracking-tight">
              Coworking <span className="text-cobalt">TEAM</span>
            </div>
            <div className="text-xs text-muted font-mono">бронирование залов и мест · 09:00–21:00</div>
          </div>
          <a href="/admin" className="text-xs font-semibold text-muted hover:text-cobalt">
            Для администратора →
          </a>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 py-8 space-y-8">
        {/* Дата */}
        <section>
          <h2 className="font-display font-bold text-sm text-muted uppercase tracking-widest mb-3">
            Дата
          </h2>
          <div className="flex gap-2 overflow-x-auto pb-2">
            {days.map((d) => {
              const v = fmtDate(d);
              const sel = v === date;
              return (
                <button
                  key={v}
                  onClick={() => setDate(v)}
                  className={`shrink-0 rounded-xl border px-4 py-2 text-center transition-colors ${
                    sel
                      ? "bg-cobalt border-cobalt text-white shadow-pop"
                      : "bg-white border-line hover:border-cobalt"
                  }`}
                >
                  <div className={`text-[10px] font-mono uppercase ${sel ? "text-white/70" : "text-muted"}`}>
                    {WEEKDAYS[d.getDay()]}
                  </div>
                  <div className="text-sm font-bold">
                    {d.getDate()} {MONTHS[d.getMonth()]}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Табы */}
        <div className="flex gap-2">
          <button
            onClick={() => { setTab("rooms"); setMessage(null); }}
            className={`btn ${tab === "rooms" ? "btn-primary" : "btn-ghost"}`}
          >
            Конференц-залы
          </button>
          <button
            onClick={() => { setTab("seats"); setRoomSel(null); setMessage(null); }}
            className={`btn ${tab === "seats" ? "btn-primary" : "btn-ghost"}`}
          >
            Опенспейс{openspace ? ` · ${openspace.capacity} мест` : ""}
          </button>
        </div>

        {loading ? (
          <div className="card p-10 text-center text-muted">Загружаю занятость…</div>
        ) : tab === "rooms" ? (
          /* ЗАЛЫ */
          <section className="space-y-5">
            {rooms.map((room) => (
              <div key={room.id} className="card overflow-hidden">
                <PhotoBanner space={room} />
                <div className="p-5">
                  <div className="flex items-start justify-between gap-3 mb-1">
                    <div>
                      <span className="font-display font-bold">{room.name}</span>
                      <SpaceMeta space={room} />
                    </div>
                    {room.price_per_hour > 0 && (
                      <span className="shrink-0 text-sm text-cobalt font-mono font-bold whitespace-nowrap">
                        от {fmtPrice(room.price_per_hour)}/час
                      </span>
                    )}
                  </div>
                  {room.description && (
                    <p className="text-sm text-muted mt-2 line-clamp-2">{room.description}</p>
                  )}
                  {room.amenities?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-3">
                      {room.amenities.map((a, i) => (
                        <span
                          key={i}
                          className="text-[11px] bg-paper border border-line rounded-full px-2.5 py-1 text-muted"
                        >
                          {a}
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="flex items-center justify-between mt-4 mb-2">
                    <span className="text-[11px] text-muted font-mono uppercase tracking-wide">
                      {date}
                    </span>
                    <span className="text-[11px] text-muted font-mono">кликните по свободным часам</span>
                  </div>
                  <div className="grid grid-cols-6 sm:grid-cols-12 gap-1.5">
                    {HOURS.map((h) => {
                      const busy = busyAt(room.id, h);
                      const past = isToday && h < nowHour;
                      const sel =
                        roomSel?.roomId === room.id && h >= roomSel.start && h < roomSel.end;
                      const cls = sel
                        ? "slot-selected"
                        : busy
                        ? "slot-busy"
                        : past
                        ? "slot-past"
                        : "slot-free";
                      return (
                        <button
                          key={h}
                          disabled={busy || past}
                          onClick={() => clickRoomSlot(room.id, h)}
                          className={`slot ${cls}`}
                          title={busy ? "Занято" : `${h}:00–${h + 1}:00`}
                        >
                          {h}:00
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ))}
          </section>
        ) : !openspace ? (
          <div className="card p-10 text-center text-muted">Опенспейс пока не настроен.</div>
        ) : (
          /* ОПЕНСПЕЙС — без выбора конкретного места, только общий лимит */
          <section className="card overflow-hidden">
            <PhotoBanner space={openspace} />
            <div className="p-5">
              <div className="flex items-start justify-between gap-3 mb-1">
                <div>
                  <span className="font-display font-bold">{openspace.name}</span>
                  <SpaceMeta space={openspace} />
                </div>
                {openspace.price_per_hour > 0 && (
                  <span className="shrink-0 text-sm text-cobalt font-mono font-bold whitespace-nowrap">
                    от {fmtPrice(openspace.price_per_hour)}/час
                  </span>
                )}
              </div>
              {openspace.description && (
                <p className="text-sm text-muted mt-2 line-clamp-2">{openspace.description}</p>
              )}
              {openspace.amenities?.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-3">
                  {openspace.amenities.map((a, i) => (
                    <span
                      key={i}
                      className="text-[11px] bg-paper border border-line rounded-full px-2.5 py-1 text-muted"
                    >
                      {a}
                    </span>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 mt-5 mb-5">
                <span className="text-sm font-semibold">Время:</span>
                <select
                  value={seatRange.start}
                  onChange={(e) => {
                    const start = Number(e.target.value);
                    setSeatRange((r) => ({ start, end: Math.max(start + 1, r.end) }));
                    setMessage(null);
                  }}
                  className="!w-auto"
                >
                  {HOURS.map((h) => (
                    <option key={h} value={h}>с {h}:00</option>
                  ))}
                </select>
                <select
                  value={seatRange.end}
                  onChange={(e) => { setSeatRange((r) => ({ ...r, end: Number(e.target.value) })); setMessage(null); }}
                  className="!w-auto"
                >
                  {HOURS.filter((h) => h + 1 > seatRange.start).map((h) => (
                    <option key={h + 1} value={h + 1}>до {h + 1}:00</option>
                  ))}
                </select>
              </div>

              <div className="blueprint rounded-xl border border-line p-6 sm:p-8 text-center">
                <div className="text-[10px] font-mono text-cobalt/60 mb-2 uppercase tracking-widest">
                  Свободно мест на {seatRange.start}:00–{seatRange.end}:00
                </div>
                <div
                  className={`font-display font-900 text-5xl ${
                    openspaceFree > 0 ? "text-cobalt" : "text-coral"
                  }`}
                >
                  {openspaceFree} <span className="text-2xl text-muted font-body font-normal">/ {openspace.capacity}</span>
                </div>
                {openspaceFree === 0 && (
                  <div className="text-sm text-coral font-semibold mt-3">
                    На это время свободных мест нет — выберите другое время.
                  </div>
                )}
              </div>
            </div>
          </section>
        )}

        {/* Панель оформления */}
        {selection?.space && (
          <section className="card p-5 border-cobalt/40">
            <div className="font-display font-bold mb-1">Оформление брони</div>
            <div className="text-sm text-muted mb-4 font-mono">
              {selection.space.name} · {date} · {selection.start}:00–{selection.end}:00
              {" "}({selection.end - selection.start} ч)
              {selectionPrice > 0 && (
                <span className="text-cobalt font-semibold"> · {fmtPrice(selectionPrice)}</span>
              )}
            </div>
            <div className="grid sm:grid-cols-3 gap-3">
              <input
                placeholder="Ваше имя"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
              <input
                placeholder="Телефон (+7 ...)"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
              <button onClick={submit} disabled={sending} className="btn btn-primary">
                {sending ? "Отправляю…" : "Забронировать"}
              </button>
            </div>
            <div className="text-[11px] text-muted mt-3">
              Бронь будет подтверждена администратором.
            </div>
            <a
              href={WHATSAPP_LINK}
              target="_blank"
              rel="noopener noreferrer"
              className="btn w-full mt-4 gap-2 bg-[#25D366] text-white hover:bg-[#1EBE5A]"
            >
              <IconWhatsapp />
              Есть вопросы? Написать в WhatsApp
            </a>
          </section>
        )}

        {message && (
          <div
            className={`rounded-xl px-5 py-4 text-sm font-semibold ${
              message.kind === "ok" ? "bg-mintSoft text-mint" : "bg-coralSoft text-coral"
            }`}
          >
            {message.text}
          </div>
        )}
      </div>

      <footer className="border-t border-line py-6 text-center text-xs text-muted font-mono">
        Coworking TEAM · система бронирования
      </footer>
    </main>
  );
}
