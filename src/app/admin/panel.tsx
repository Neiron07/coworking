"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { StatTile, RevenueBarChart, OccupancyLineChart, TopSpacesBars, SeriesPoint } from "./charts";

const OPEN = 9;
const CLOSE = 21;
const HOURS = Array.from({ length: CLOSE - OPEN }, (_, i) => OPEN + i);
const WEEKDAYS = ["пн", "вт", "ср", "чт", "пт", "сб", "вс"];
const MONTHS = ["январь", "февраль", "март", "апрель", "май", "июнь", "июль", "август", "сентябрь", "октябрь", "ноябрь", "декабрь"];

type Space = {
  id: number;
  name: string;
  type: "room" | "seat";
  capacity: number;
  price_per_hour: number;
  active: boolean;
  photos: string[];
  description: string;
  badge: string;
  floor: string;
  location: string;
  amenities: string[];
};
type BookingStatus = "pending" | "confirmed" | "cancelled";
type Booking = {
  id: number;
  space_id: number;
  space_name: string;
  space_type: "room" | "seat";
  client_name: string;
  client_phone: string;
  date: string;
  start_hour: number;
  end_hour: number;
  status: BookingStatus;
  price_total: number;
  paid: boolean;
};
type Stats = {
  bookingsToday: number;
  pendingToday: number;
  roomLoadPercent: number;
  seatsBusy: number;
  seatsTotal: number;
};
type MonthDay = { date: string; total: number; pending: number };
type Client = {
  client_name: string;
  client_phone: string;
  bookings: number;
  pending: number;
  hours: number;
  paid_amount: number;
  unpaid_amount: number;
  last_date: string;
  first_date: string;
};
type Dashboard = {
  revenue: number;
  revenueDeltaPercent: number;
  bookings: number;
  bookingsDeltaPercent: number;
  avgOccupancyPercent: number;
  newClients: number;
  totalClients: number;
  revenueSeries: SeriesPoint[];
  occupancySeries: SeriesPoint[];
  topSpaces: { id: number; name: string; type: string; bookings: number; revenue: number }[];
};

function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}
function fmtPrice(n: number) {
  return `${n.toLocaleString("ru-RU")} ₸`;
}
function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] || "") + (parts[1]?.[0] || "")).toUpperCase() || "?";
}
const AVATAR_COLORS = ["bg-cobalt", "bg-mint", "bg-coral", "bg-amber"];
function avatarColor(name: string) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) % AVATAR_COLORS.length;
  return AVATAR_COLORS[h];
}
function sinceLabel(dateStr: string) {
  const first = new Date(dateStr + "T00:00:00Z");
  const days = Math.floor((Date.now() - first.getTime()) / 86400000);
  if (days <= 0) return "сегодня";
  if (days < 30) return `${days} дн.`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months} мес.`;
  return `${Math.floor(months / 12)} г.`;
}
const STATUS_LABEL: Record<BookingStatus, string> = {
  pending: "На рассмотрении",
  confirmed: "Подтверждена",
  cancelled: "Отклонена",
};
const STATUS_BADGE: Record<BookingStatus, string> = {
  pending: "bg-amber/15 text-amber",
  confirmed: "bg-mintSoft text-mint",
  cancelled: "bg-coralSoft text-coral",
};
const EMPTY_SPACE_DRAFT = { badge: "", floor: "", location: "", description: "", amenities: "", photos: [""] };

export default function AdminPanel() {
  const router = useRouter();
  const [date, setDate] = useState(todayStr());
  const [viewMonth, setViewMonth] = useState(todayStr().slice(0, 7));
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [spaces, setSpaces] = useState<Space[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [monthDays, setMonthDays] = useState<MonthDay[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [dashboardDays, setDashboardDays] = useState(30);
  const [tab, setTab] = useState<"bookings" | "spaces" | "clients" | "stats">("bookings");
  const [newSpace, setNewSpace] = useState({ name: "", type: "room", capacity: 6, price_per_hour: 0 });
  const [busy, setBusy] = useState(false);

  // ручное создание брони администратором
  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState({
    space_id: "",
    date: todayStr(),
    start_hour: OPEN,
    end_hour: OPEN + 1,
    client_name: "",
    client_phone: "",
    tentative: false,
    paid: false,
  });
  const [createErr, setCreateErr] = useState("");

  // редактор карточки пространства
  const [editingId, setEditingId] = useState<number | null>(null);
  const [draft, setDraft] = useState(EMPTY_SPACE_DRAFT);

  async function load() {
    const [b, s, st] = await Promise.all([
      fetch(`/api/bookings?date=${date}`).then((r) => r.json()),
      fetch("/api/spaces").then((r) => r.json()),
      fetch(`/api/stats?date=${date}`).then((r) => r.json()),
    ]);
    setBookings(Array.isArray(b) ? b : []);
    setSpaces(Array.isArray(s) ? s : []);
    setStats(st?.error ? null : st);
  }

  async function loadMonth() {
    const rows = await fetch(`/api/stats/month?month=${viewMonth}`).then((r) => r.json());
    setMonthDays(Array.isArray(rows) ? rows : []);
  }

  async function loadClients() {
    const rows = await fetch("/api/clients").then((r) => r.json());
    setClients(Array.isArray(rows) ? rows : []);
  }

  async function loadDashboard() {
    const data = await fetch(`/api/stats/dashboard?days=${dashboardDays}`).then((r) => r.json());
    setDashboard(data?.error ? null : data);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date]);

  useEffect(() => {
    loadMonth();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewMonth]);

  useEffect(() => {
    if (tab === "clients") loadClients();
    if (tab === "stats") loadDashboard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, dashboardDays]);

  async function patchBooking(id: number, body: Record<string, unknown>) {
    await fetch(`/api/bookings/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    load();
    loadMonth();
  }

  function confirmBooking(id: number) {
    patchBooking(id, { status: "confirmed" });
  }
  function rejectBooking(id: number) {
    if (!confirm("Отклонить эту бронь?")) return;
    patchBooking(id, { status: "cancelled" });
  }
  function cancelBooking(id: number) {
    if (!confirm("Отменить эту бронь?")) return;
    patchBooking(id, { status: "cancelled" });
  }
  function togglePaid(b: Booking) {
    patchBooking(b.id, { paid: !b.paid });
  }

  async function createBooking() {
    setCreateErr("");
    if (!createForm.space_id || !createForm.client_name.trim() || !createForm.client_phone.trim()) {
      setCreateErr("Укажите пространство, имя и телефон");
      return;
    }
    if (createForm.end_hour <= createForm.start_hour) {
      setCreateErr("Время окончания должно быть позже начала");
      return;
    }
    setBusy(true);
    const res = await fetch("/api/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        space_id: Number(createForm.space_id),
        client_name: createForm.client_name,
        client_phone: createForm.client_phone,
        date: createForm.date,
        start_hour: createForm.start_hour,
        end_hour: createForm.end_hour,
        status: createForm.tentative ? "pending" : "confirmed",
        paid: createForm.paid,
      }),
    });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) {
      setCreateErr(data.error || "Ошибка");
      return;
    }
    setShowCreate(false);
    setCreateForm({ ...createForm, client_name: "", client_phone: "" });
    setDate(createForm.date);
    load();
    loadMonth();
  }

  async function addSpace() {
    if (!newSpace.name.trim()) return;
    setBusy(true);
    await fetch("/api/spaces", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newSpace),
    });
    setBusy(false);
    setNewSpace({ ...newSpace, name: "" });
    load();
  }

  async function patchSpace(id: number, body: Record<string, unknown>) {
    await fetch(`/api/spaces/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    load();
  }

  async function toggleSpace(s: Space) {
    patchSpace(s.id, { active: !s.active });
  }

  async function removeSpace(s: Space) {
    if (!confirm(`Удалить «${s.name}» вместе с его бронями?`)) return;
    await fetch(`/api/spaces/${s.id}`, { method: "DELETE" });
    load();
  }

  function startEdit(s: Space) {
    setEditingId(s.id);
    setDraft({
      badge: s.badge,
      floor: s.floor,
      location: s.location,
      description: s.description,
      amenities: s.amenities.join(", "),
      photos: s.photos.length ? [...s.photos] : [""],
    });
  }
  function saveEdit(id: number) {
    patchSpace(id, {
      badge: draft.badge.trim(),
      floor: draft.floor.trim(),
      location: draft.location.trim(),
      description: draft.description.trim(),
      amenities: draft.amenities.split(",").map((a) => a.trim()).filter(Boolean),
      photos: draft.photos.map((p) => p.trim()).filter(Boolean),
    });
    setEditingId(null);
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  const rooms = spaces.filter((s) => s.type === "room");
  const openspaces = spaces.filter((s) => s.type === "seat");
  const activeSpaces = spaces.filter((s) => s.active);
  const scheduleSpaces = activeSpaces;

  const dayBookings = useMemo(
    () => bookings.filter((b) => b.status !== "cancelled"),
    [bookings]
  );
  function bookingsAt(spaceId: number, hour: number) {
    return dayBookings.filter(
      (b) => b.space_id === spaceId && hour >= b.start_hour && hour < b.end_hour
    );
  }

  // ---- мини-календарь месяца ----
  const [y, m] = viewMonth.split("-").map(Number);
  const firstWeekday = (new Date(y, m - 1, 1).getDay() + 6) % 7; // 0=пн
  const daysInMonth = new Date(y, m, 0).getDate();
  const monthByDate = useMemo(() => {
    const map: Record<string, MonthDay> = {};
    monthDays.forEach((d) => (map[d.date] = d));
    return map;
  }, [monthDays]);

  function shiftMonth(delta: number) {
    const nd = new Date(y, m - 1 + delta, 1);
    setViewMonth(`${nd.getFullYear()}-${String(nd.getMonth() + 1).padStart(2, "0")}`);
  }

  function renderSpaceRow(s: Space) {
    const editing = editingId === s.id;
    return (
      <div key={s.id} className="border border-line rounded-xl overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 px-4 py-3">
          <div className="font-semibold">{s.name}</div>
          {s.type === "room" ? (
            <div className="text-xs text-muted font-mono">до {s.capacity} чел.</div>
          ) : (
            <label className="flex items-center gap-1.5 text-xs text-muted font-mono">
              Лимит мест
              <input
                type="number"
                min={1}
                defaultValue={s.capacity}
                onBlur={(e) => {
                  const v = Number(e.target.value);
                  if (v !== s.capacity) patchSpace(s.id, { capacity: v });
                }}
                className="!w-20 !py-1.5 !px-2 text-xs"
              />
            </label>
          )}
          <label className="flex items-center gap-1.5 text-xs text-muted font-mono">
            Цена/час
            <input
              type="number"
              min={0}
              defaultValue={s.price_per_hour}
              onBlur={(e) => {
                const v = Number(e.target.value);
                if (v !== s.price_per_hour) patchSpace(s.id, { price_per_hour: v });
              }}
              className="!w-24 !py-1.5 !px-2 text-xs"
            />
            ₸
          </label>
          {!s.active && (
            <span className="text-[10px] bg-paper border border-line rounded px-2 py-0.5 text-muted">
              скрыт
            </span>
          )}
          {s.photos?.length > 0 && (
            <span className="text-[10px] text-mint font-mono">{s.photos.length} фото</span>
          )}
          <div className="ml-auto flex gap-2">
            <button
              onClick={() => (editing ? setEditingId(null) : startEdit(s))}
              className="btn btn-ghost !py-1.5 !px-3 text-xs"
            >
              {editing ? "Свернуть" : "Подробнее"}
            </button>
            <button onClick={() => toggleSpace(s)} className="btn btn-ghost !py-1.5 !px-3 text-xs">
              {s.active ? "Скрыть" : "Показать"}
            </button>
            <button onClick={() => removeSpace(s)} className="btn btn-danger !py-1.5 !px-3 text-xs">
              Удалить
            </button>
          </div>
        </div>

        {editing && (
          <div className="border-t border-line bg-paper/50 p-4 space-y-3">
            <div className="grid sm:grid-cols-3 gap-3">
              <input
                placeholder="Бэйдж (напр. VIP-переговорная)"
                value={draft.badge}
                onChange={(e) => setDraft({ ...draft, badge: e.target.value })}
              />
              <input
                placeholder="Этаж (напр. 2 этаж)"
                value={draft.floor}
                onChange={(e) => setDraft({ ...draft, floor: e.target.value })}
              />
              <input
                placeholder="Локация (напр. Южный филиал)"
                value={draft.location}
                onChange={(e) => setDraft({ ...draft, location: e.target.value })}
              />
            </div>
            <textarea
              placeholder="Описание пространства"
              value={draft.description}
              onChange={(e) => setDraft({ ...draft, description: e.target.value })}
              rows={2}
              className="w-full rounded-xl border border-line bg-white px-4 py-3 text-sm outline-none focus:border-cobalt transition-colors"
            />
            <input
              placeholder="Удобства через запятую: Wi-Fi, Кофе и напитки, Проектор"
              value={draft.amenities}
              onChange={(e) => setDraft({ ...draft, amenities: e.target.value })}
            />
            <div>
              <div className="text-xs font-semibold text-muted mb-2">Фото (ссылки на изображения)</div>
              <div className="space-y-2">
                {draft.photos.map((p, i) => (
                  <div key={i} className="flex gap-2 items-center">
                    <input
                      placeholder="https://..."
                      value={p}
                      onChange={(e) => {
                        const next = [...draft.photos];
                        next[i] = e.target.value;
                        setDraft({ ...draft, photos: next });
                      }}
                      className="!py-2 text-xs"
                    />
                    {p && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p} alt="" className="w-10 h-10 rounded object-cover border border-line shrink-0" />
                    )}
                    <button
                      onClick={() => setDraft({ ...draft, photos: draft.photos.filter((_, idx) => idx !== i) })}
                      className="btn btn-danger !py-2 !px-2.5 text-xs shrink-0"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
              <button
                onClick={() => setDraft({ ...draft, photos: [...draft.photos, ""] })}
                className="btn btn-ghost !py-1.5 !px-3 text-xs mt-2"
              >
                + Добавить фото
              </button>
            </div>
            <div className="flex justify-end gap-2">
              <button onClick={() => setEditingId(null)} className="btn btn-ghost !py-2 !px-4 text-xs">
                Отмена
              </button>
              <button onClick={() => saveEdit(s.id)} className="btn btn-primary !py-2 !px-4 text-xs">
                Сохранить
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <main className="min-h-screen">
      <header className="bg-ink text-white sticky top-0 z-10">
        <div className="mx-auto max-w-6xl px-4 py-4 flex items-center justify-between">
          <div>
            <div className="font-display font-bold">
              Coworking <span className="text-cobalt">TEAM</span>{" "}
              <span className="text-white/50 font-body text-sm">/ админ</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <a href="/" className="text-xs text-white/60 hover:text-white">Публичная страница</a>
            <button onClick={logout} className="text-xs bg-white/10 hover:bg-white/20 rounded-lg px-3 py-2">
              Выйти
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 py-8 space-y-6">
        {/* Статистика дня */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="card p-5">
            <div className="text-3xl font-display font-bold">{stats?.bookingsToday ?? "—"}</div>
            <div className="text-xs text-muted mt-1">активных броней на {date}</div>
          </div>
          <div className="card p-5">
            <div className={`text-3xl font-display font-bold ${stats?.pendingToday ? "text-amber" : ""}`}>
              {stats?.pendingToday ?? "—"}
            </div>
            <div className="text-xs text-muted mt-1">ждут подтверждения</div>
          </div>
          <div className="card p-5">
            <div className="text-3xl font-display font-bold text-cobalt">
              {stats ? `${stats.roomLoadPercent}%` : "—"}
            </div>
            <div className="text-xs text-muted mt-1">загрузка залов (09–21)</div>
          </div>
          <div className="card p-5">
            <div className="text-3xl font-display font-bold">
              {stats ? `${stats.seatsBusy}/${stats.seatsTotal}` : "—"}
            </div>
            <div className="text-xs text-muted mt-1">мест опенспейса занято</div>
          </div>
        </section>

        {/* Табы */}
        <div className="flex gap-2 flex-wrap">
          <button
            onClick={() => setTab("bookings")}
            className={`btn ${tab === "bookings" ? "btn-primary" : "btn-ghost"}`}
          >
            Календарь и брони
          </button>
          <button
            onClick={() => setTab("stats")}
            className={`btn ${tab === "stats" ? "btn-primary" : "btn-ghost"}`}
          >
            Статистика
          </button>
          <button
            onClick={() => setTab("spaces")}
            className={`btn ${tab === "spaces" ? "btn-primary" : "btn-ghost"}`}
          >
            Пространства · {rooms.length} зал(а)
          </button>
          <button
            onClick={() => setTab("clients")}
            className={`btn ${tab === "clients" ? "btn-primary" : "btn-ghost"}`}
          >
            Клиенты
          </button>
        </div>

        {tab === "bookings" ? (
          <section className="space-y-4">
            <div className="grid lg:grid-cols-[280px_1fr] gap-4 items-start">
              {/* Мини-календарь */}
              <div className="card p-4">
                <div className="flex items-center justify-between mb-3">
                  <button onClick={() => shiftMonth(-1)} className="btn btn-ghost !px-2 !py-1 text-xs">←</button>
                  <div className="text-sm font-bold capitalize">{MONTHS[m - 1]} {y}</div>
                  <button onClick={() => shiftMonth(1)} className="btn btn-ghost !px-2 !py-1 text-xs">→</button>
                </div>
                <div className="grid grid-cols-7 gap-1 text-center">
                  {WEEKDAYS.map((w) => (
                    <div key={w} className="text-[10px] font-mono text-muted uppercase py-1">{w}</div>
                  ))}
                  {Array.from({ length: firstWeekday }).map((_, i) => (
                    <div key={`b${i}`} />
                  ))}
                  {Array.from({ length: daysInMonth }).map((_, i) => {
                    const day = i + 1;
                    const v = `${viewMonth}-${String(day).padStart(2, "0")}`;
                    const info = monthByDate[v];
                    const sel = v === date;
                    return (
                      <button
                        key={v}
                        onClick={() => setDate(v)}
                        className={`relative rounded-lg py-1.5 text-xs font-semibold transition-colors ${
                          sel
                            ? "bg-cobalt text-white"
                            : info?.pending
                            ? "bg-amber/15 text-amber hover:bg-amber/25"
                            : info?.total
                            ? "bg-mintSoft text-mint hover:bg-mint/20"
                            : "hover:bg-paper text-ink"
                        }`}
                        title={info ? `${info.total} брони(й)${info.pending ? `, из них ${info.pending} на рассмотрении` : ""}` : "нет броней"}
                      >
                        {day}
                        {info?.pending ? (
                          <span className="absolute top-0.5 right-1 w-1.5 h-1.5 rounded-full bg-amber" />
                        ) : null}
                      </button>
                    );
                  })}
                </div>
                <button onClick={() => setDate(todayStr())} className="btn btn-ghost w-full mt-3 text-xs !py-2">
                  Сегодня
                </button>
                <div className="text-[10px] text-muted font-mono mt-3 space-y-1">
                  <div><span className="inline-block w-2 h-2 rounded-full bg-amber align-middle mr-1.5" />есть брони на рассмотрении</div>
                  <div><span className="inline-block w-2 h-2 rounded-full bg-mint align-middle mr-1.5" />все брони подтверждены</div>
                </div>
              </div>

              {/* План дня по времени */}
              <div className="card p-4">
                <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
                  <div className="text-sm font-bold">План на {date}</div>
                  <div className="flex items-center gap-3">
                    <div className="flex gap-3 text-[10px] font-mono text-muted">
                      <span><i className="inline-block w-2.5 h-2.5 rounded bg-amber align-middle mr-1" />на рассмотрении</span>
                      <span><i className="inline-block w-2.5 h-2.5 rounded bg-mint align-middle mr-1" />подтверждено</span>
                    </div>
                    <button
                      onClick={() => {
                        setCreateForm((f) => ({ ...f, date, space_id: f.space_id || String(rooms[0]?.id ?? openspaces[0]?.id ?? "") }));
                        setCreateErr("");
                        setShowCreate((v) => !v);
                      }}
                      className="btn btn-primary !py-1.5 !px-3 text-xs"
                    >
                      + Создать бронь
                    </button>
                  </div>
                </div>
                {scheduleSpaces.length === 0 ? (
                  <div className="text-muted text-sm py-6 text-center">Нет активных пространств.</div>
                ) : (
                  <div className="overflow-x-auto">
                    <div className="min-w-[760px]">
                      <div className="grid grid-cols-[130px_repeat(12,minmax(0,1fr))] gap-1 mb-1">
                        <div />
                        {HOURS.map((h) => (
                          <div key={h} className="text-[10px] font-mono text-muted text-center">{h}</div>
                        ))}
                      </div>
                      {scheduleSpaces.map((sp) => (
                        <div key={sp.id} className="grid grid-cols-[130px_repeat(12,minmax(0,1fr))] gap-1 mb-1 items-center">
                          <div className="text-xs font-semibold truncate pr-2">{sp.name}</div>
                          {HOURS.map((h) => {
                            const hits = bookingsAt(sp.id, h);
                            if (sp.type === "room") {
                              const b = hits[0];
                              const cls = !b
                                ? "bg-white border-line"
                                : b.status === "pending"
                                ? "bg-amber/20 border-amber"
                                : "bg-mint border-mint";
                              return (
                                <div
                                  key={h}
                                  className={`h-7 rounded border ${cls}`}
                                  title={b ? `${b.client_name} · ${b.client_phone} · ${STATUS_LABEL[b.status]}` : "свободно"}
                                />
                              );
                            }
                            const used = hits.length;
                            const full = used >= sp.capacity && sp.capacity > 0;
                            const cls = used === 0
                              ? "bg-white border-line text-muted"
                              : full
                              ? "bg-coralSoft border-coral text-coral"
                              : "bg-cobalt/10 border-cobalt/40 text-cobalt";
                            return (
                              <div
                                key={h}
                                className={`h-7 rounded border flex items-center justify-center text-[10px] font-mono font-semibold ${cls}`}
                                title={`${used}/${sp.capacity} мест занято${hits.some((x) => x.status === "pending") ? " (есть на рассмотрении)" : ""}`}
                              >
                                {used > 0 ? used : ""}
                              </div>
                            );
                          })}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Форма ручного создания брони */}
            {showCreate && (
              <div className="card p-5 border-cobalt/40">
                <div className="font-display font-bold mb-3">Создать бронь вручную</div>
                <div className="grid sm:grid-cols-3 gap-3 mb-3">
                  <select
                    value={createForm.space_id}
                    onChange={(e) => setCreateForm({ ...createForm, space_id: e.target.value })}
                  >
                    <option value="">Выберите пространство</option>
                    {rooms.map((r) => (
                      <option key={r.id} value={r.id}>{r.name}</option>
                    ))}
                    {openspaces.map((s) => (
                      <option key={s.id} value={s.id}>{s.name} (опенспейс)</option>
                    ))}
                  </select>
                  <input
                    type="date"
                    value={createForm.date}
                    onChange={(e) => setCreateForm({ ...createForm, date: e.target.value })}
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={createForm.start_hour}
                      onChange={(e) => {
                        const start = Number(e.target.value);
                        setCreateForm((f) => ({ ...f, start_hour: start, end_hour: Math.max(start + 1, f.end_hour) }));
                      }}
                    >
                      {HOURS.map((h) => (
                        <option key={h} value={h}>с {h}:00</option>
                      ))}
                    </select>
                    <select
                      value={createForm.end_hour}
                      onChange={(e) => setCreateForm({ ...createForm, end_hour: Number(e.target.value) })}
                    >
                      {HOURS.filter((h) => h + 1 > createForm.start_hour).map((h) => (
                        <option key={h + 1} value={h + 1}>до {h + 1}:00</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="grid sm:grid-cols-2 gap-3 mb-3">
                  <input
                    placeholder="Имя клиента"
                    value={createForm.client_name}
                    onChange={(e) => setCreateForm({ ...createForm, client_name: e.target.value })}
                  />
                  <input
                    placeholder="Телефон"
                    value={createForm.client_phone}
                    onChange={(e) => setCreateForm({ ...createForm, client_phone: e.target.value })}
                  />
                </div>
                <div className="flex flex-wrap items-center gap-4 mb-4">
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={createForm.tentative}
                      onChange={(e) => setCreateForm({ ...createForm, tentative: e.target.checked })}
                      className="!w-auto"
                    />
                    Предварительная (на рассмотрении)
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={createForm.paid}
                      onChange={(e) => setCreateForm({ ...createForm, paid: e.target.checked })}
                      className="!w-auto"
                    />
                    Уже оплачено
                  </label>
                </div>
                {createErr && <div className="text-coral text-sm font-semibold mb-3">{createErr}</div>}
                <div className="flex gap-2">
                  <button onClick={createBooking} disabled={busy} className="btn btn-primary">
                    Создать бронь
                  </button>
                  <button onClick={() => setShowCreate(false)} className="btn btn-ghost">
                    Отмена
                  </button>
                </div>
              </div>
            )}

            {/* Таблица броней */}
            <div className="card overflow-hidden">
              {bookings.length === 0 ? (
                <div className="p-10 text-center text-muted">
                  На {date} броней нет.
                </div>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-paper text-left text-xs text-muted uppercase font-mono">
                      <th className="px-4 py-3">Время</th>
                      <th className="px-4 py-3">Пространство</th>
                      <th className="px-4 py-3">Клиент</th>
                      <th className="px-4 py-3">Телефон</th>
                      <th className="px-4 py-3">Статус</th>
                      <th className="px-4 py-3">Оплата</th>
                      <th className="px-4 py-3"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {bookings.map((b) => (
                      <tr key={b.id} className={`border-t border-line ${b.status === "cancelled" ? "opacity-50" : ""}`}>
                        <td className="px-4 py-3 font-mono">
                          {b.start_hour}:00–{b.end_hour}:00
                        </td>
                        <td className="px-4 py-3 font-semibold">
                          {b.space_type === "seat" ? `Опенспейс` : b.space_name}
                        </td>
                        <td className="px-4 py-3">{b.client_name}</td>
                        <td className="px-4 py-3 font-mono text-muted">{b.client_phone}</td>
                        <td className="px-4 py-3">
                          <span className={`text-[11px] font-semibold rounded-full px-2.5 py-1 ${STATUS_BADGE[b.status]}`}>
                            {STATUS_LABEL[b.status]}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          {b.price_total > 0 ? (
                            <button
                              onClick={() => togglePaid(b)}
                              disabled={b.status === "cancelled"}
                              className={`text-[11px] font-semibold rounded-full px-2.5 py-1 ${
                                b.paid ? "bg-mintSoft text-mint" : "bg-paper text-muted border border-line"
                              }`}
                            >
                              {fmtPrice(b.price_total)} · {b.paid ? "оплачено" : "не оплачено"}
                            </button>
                          ) : (
                            <span className="text-xs text-muted">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          {b.status === "pending" && (
                            <>
                              <button onClick={() => confirmBooking(b.id)} className="btn btn-primary !py-1.5 !px-3 text-xs mr-2">
                                Подтвердить
                              </button>
                              <button onClick={() => rejectBooking(b.id)} className="btn btn-danger !py-1.5 !px-3 text-xs">
                                Отклонить
                              </button>
                            </>
                          )}
                          {b.status === "confirmed" && (
                            <button onClick={() => cancelBooking(b.id)} className="btn btn-danger !py-1.5 !px-3 text-xs">
                              Отменить
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </section>
        ) : tab === "stats" ? (
          <section className="space-y-4">
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted">Период:</span>
              {[14, 30, 90].map((d) => (
                <button
                  key={d}
                  onClick={() => setDashboardDays(d)}
                  className={`btn !py-1.5 !px-3 text-xs ${dashboardDays === d ? "btn-primary" : "btn-ghost"}`}
                >
                  {d} дней
                </button>
              ))}
            </div>

            {!dashboard ? (
              <div className="card p-10 text-center text-muted">Загружаю статистику…</div>
            ) : (
              <>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  <StatTile label={`доход за ${dashboardDays} дней`} value={fmtPrice(dashboard.revenue)} deltaPercent={dashboard.revenueDeltaPercent} />
                  <StatTile label="броней за период" value={String(dashboard.bookings)} deltaPercent={dashboard.bookingsDeltaPercent} />
                  <StatTile label="средняя загрузка залов" value={`${dashboard.avgOccupancyPercent}%`} />
                  <StatTile label={`новых клиентов · всего ${dashboard.totalClients}`} value={String(dashboard.newClients)} />
                </div>

                <div className="grid lg:grid-cols-2 gap-4">
                  <div className="card p-5">
                    <div className="font-bold text-sm mb-4">Доход по дням</div>
                    <RevenueBarChart data={dashboard.revenueSeries} />
                  </div>
                  <div className="card p-5">
                    <div className="font-bold text-sm mb-4">Загрузка залов, %</div>
                    <OccupancyLineChart data={dashboard.occupancySeries} />
                  </div>
                </div>

                <div className="card p-5">
                  <div className="font-bold text-sm mb-4">Топ пространств по доходу</div>
                  <TopSpacesBars data={dashboard.topSpaces} />
                </div>
              </>
            )}
          </section>
        ) : tab === "spaces" ? (
          <section className="space-y-4">
            {/* Добавление */}
            <div className="card p-5">
              <div className="font-bold mb-3">Добавить пространство</div>
              <div className="grid sm:grid-cols-5 gap-3">
                <input
                  placeholder={newSpace.type === "room" ? "Название зала" : "Название"}
                  value={newSpace.name}
                  onChange={(e) => setNewSpace({ ...newSpace, name: e.target.value })}
                />
                <select
                  value={newSpace.type}
                  onChange={(e) => setNewSpace({ ...newSpace, type: e.target.value })}
                >
                  <option value="room">Конференц-зал</option>
                  <option value="seat">Опенспейс (общий лимит мест)</option>
                </select>
                <input
                  type="number"
                  min={1}
                  value={newSpace.capacity}
                  onChange={(e) => setNewSpace({ ...newSpace, capacity: Number(e.target.value) })}
                  placeholder={newSpace.type === "room" ? "Вместимость, чел." : "Лимит мест"}
                />
                <input
                  type="number"
                  min={0}
                  value={newSpace.price_per_hour}
                  onChange={(e) => setNewSpace({ ...newSpace, price_per_hour: Number(e.target.value) })}
                  placeholder="Цена, ₸/час"
                />
                <button onClick={addSpace} disabled={busy} className="btn btn-primary">
                  Добавить
                </button>
              </div>
            </div>

            {/* Залы */}
            <div className="card p-5">
              <div className="font-bold mb-3">Конференц-залы</div>
              <div className="space-y-2">
                {rooms.map(renderSpaceRow)}
                {rooms.length === 0 && <div className="text-sm text-muted">Залов пока нет.</div>}
              </div>
            </div>

            {/* Опенспейс */}
            <div className="card p-5">
              <div className="font-bold mb-3">Опенспейс</div>
              <div className="space-y-2">
                {openspaces.map(renderSpaceRow)}
                {openspaces.length === 0 && <div className="text-sm text-muted">Опенспейс не настроен.</div>}
              </div>
            </div>
          </section>
        ) : (
          /* Клиенты — CRM карточки */
          <section>
            {clients.length === 0 ? (
              <div className="card p-10 text-center text-muted">Клиентов пока нет.</div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {clients.map((c, i) => {
                  const total = c.paid_amount + c.unpaid_amount;
                  const paidPercent = total > 0 ? Math.round((c.paid_amount / total) * 100) : 100;
                  const regular = c.bookings >= 3;
                  return (
                    <div key={i} className="card p-5">
                      <div className="flex items-center gap-3 mb-4">
                        <div
                          className={`w-11 h-11 rounded-full ${avatarColor(c.client_name)} text-white flex items-center justify-center font-display font-bold text-sm shrink-0`}
                        >
                          {initials(c.client_name)}
                        </div>
                        <div className="min-w-0">
                          <div className="font-semibold truncate">{c.client_name}</div>
                          <div className="text-xs text-muted font-mono truncate">{c.client_phone}</div>
                        </div>
                        <span
                          className={`ml-auto shrink-0 text-[10px] font-bold uppercase tracking-wide rounded-full px-2.5 py-1 ${
                            regular ? "bg-mintSoft text-mint" : "bg-paper border border-line text-muted"
                          }`}
                        >
                          {regular ? "Постоянный" : "Новый"}
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-2 text-center mb-4">
                        <div>
                          <div className="font-display font-bold">{c.bookings}</div>
                          <div className="text-[10px] text-muted">броней</div>
                        </div>
                        <div>
                          <div className="font-display font-bold">{c.hours}</div>
                          <div className="text-[10px] text-muted">часов</div>
                        </div>
                        <div>
                          <div className="font-display font-bold">{sinceLabel(c.first_date)}</div>
                          <div className="text-[10px] text-muted">с нами</div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="text-muted">Оплата</span>
                        <span className="font-mono font-semibold">
                          <span className="text-mint">{fmtPrice(c.paid_amount)}</span>
                          {c.unpaid_amount > 0 && (
                            <span className="text-coral"> · долг {fmtPrice(c.unpaid_amount)}</span>
                          )}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-coralSoft overflow-hidden">
                        <div className="h-full rounded-full bg-mint" style={{ width: `${paidPercent}%` }} />
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-muted font-mono mt-3">
                        <span>Последний визит: {c.last_date}</span>
                        {c.pending > 0 && (
                          <span className="text-amber font-semibold">{c.pending} на рассмотрении</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </div>
    </main>
  );
}
