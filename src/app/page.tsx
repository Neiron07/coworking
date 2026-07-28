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
function IconWifi() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5">
      <path d="M5 12.55a11 11 0 0 1 14.08 0" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M1.42 9a16 16 0 0 1 21.16 0" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M8.53 16.11a6 6 0 0 1 6.95 0" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="12" cy="20" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}
function IconCoffee() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5">
      <path d="M18 8h1a4 4 0 0 1 0 8h-1" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8Z" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M6 1v3M10 1v3M14 1v3" strokeLinecap="round" />
    </svg>
  );
}
function IconPrinter() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5">
      <polyline points="6 9 6 2 18 2 18 9" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="6" y="14" width="12" height="8" />
    </svg>
  );
}
function IconClock() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5">
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function IconPhone() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4">
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92Z" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function IconMail() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4">
      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2Z" strokeLinecap="round" strokeLinejoin="round" />
      <polyline points="22 6 12 13 2 6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function IconInstagram() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4">
      <rect x="2" y="2" width="20" height="20" rx="5" />
      <path d="M16 11.37a4 4 0 1 1-7.91 1.17A4 4 0 0 1 16 11.37Z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" strokeLinecap="round" />
    </svg>
  );
}
function IconStar() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
      <path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2Z" />
    </svg>
  );
}
function IconMenu() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5">
      <line x1="3" y1="6" x2="21" y2="6" strokeLinecap="round" />
      <line x1="3" y1="12" x2="21" y2="12" strokeLinecap="round" />
      <line x1="3" y1="18" x2="21" y2="18" strokeLinecap="round" />
    </svg>
  );
}
function IconClose() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5">
      <line x1="18" y1="6" x2="6" y2="18" strokeLinecap="round" />
      <line x1="6" y1="6" x2="18" y2="18" strokeLinecap="round" />
    </svg>
  );
}
function IconChevronDown() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5 shrink-0">
      <polyline points="6 9 12 15 18 9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const WHATSAPP_NUMBER = "77010657700";
const WHATSAPP_LINK = `https://wa.me/${WHATSAPP_NUMBER}`;
const PHONE_MOBILE = { display: "+7 701 065 77 00", tel: "+77010657700" };
const PHONE_LANDLINE = { display: "+7 (7172) 43-10-35", tel: "+77172431035" };
const EMAIL = "coworking.team2020@gmail.com";
const INSTAGRAM = { handle: "@coworking_team.kz", link: "https://instagram.com/coworking_team.kz" };
const ADDRESS = "Highvill Astana, Block G, просп. Кошкарбаева 10/1, Астана";
const MAPS_EMBED_SRC = `https://www.google.com/maps?q=${encodeURIComponent(ADDRESS)}&output=embed`;
const MAPS_DIRECTIONS_LINK = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(ADDRESS)}`;
const HERO_IMAGE = "https://coworking-team.kz/wp-content/uploads/2020/11/DSCF3021-scaled.jpg";
const VIRTUAL_TOUR_SRC =
  "https://www.google.com/maps/embed?pb=!4v1610636663891!6m8!1m7!1sCAoSLEFGMVFpcE9WUXduRWhXU08zME9xZllkaVhTTTdzOFNYeDFlMTJqNS1ycjdH!2m2!1d51.1272797!2d71.4691857!3f120!4f20!5f0.7820865974627469";

const NAV_LINKS = [
  { href: "#spaces", label: "Пространства" },
  { href: "#prices", label: "Цены" },
  { href: "#tour", label: "Тур" },
  { href: "#reviews", label: "Отзывы" },
  { href: "#location", label: "Локация" },
  { href: "#faq", label: "Вопросы" },
  { href: "#contacts", label: "Контакты" },
];

const FAQ_ITEMS = [
  {
    q: "Как забронировать зал или место в опенспейсе?",
    a: "Выберите дату и время в разделе «Пространства», укажите имя и телефон и отправьте заявку. Она сразу блокирует выбранное время, а администратор свяжется с вами и подтвердит бронь.",
  },
  {
    q: "Когда и как оплачивать бронирование?",
    a: "Оплата происходит на месте, в день визита. Способы оплаты уточняйте у администратора по телефону или в WhatsApp.",
  },
  {
    q: "Можно ли отменить или перенести бронь?",
    a: "Да, напишите или позвоните администратору — по WhatsApp или телефону из раздела «Контакты» — и он перенесёт или отменит бронь.",
  },
  {
    q: "На сколько часов можно забронировать пространство?",
    a: "Минимальный шаг — 1 час, в любое время с 09:00 до 21:00. Часы можно комбинировать — например, взять зал с 14:00 до 17:00.",
  },
  {
    q: "Что уже включено в аренду?",
    a: "Wi-Fi и электричество на каждом месте, чай и кофе, доступ к принтеру и сканеру на ресепшене — отдельно ничего доплачивать не нужно.",
  },
];

const FEATURES = [
  { icon: <IconWifi />, title: "Wi-Fi и электричество", text: "Быстрый интернет и розетки на каждом рабочем месте" },
  { icon: <IconCoffee />, title: "Кухня и зона отдыха", text: "Чай, кофе и место, чтобы спокойно перевести дух" },
  { icon: <IconPrinter />, title: "Печать и сканирование", text: "Принтер и сканер доступны на ресепшене" },
  { icon: <IconClock />, title: "09:00 – 21:00", text: "Работаем ежедневно, без выходных" },
];

const REVIEWS_LINK = "https://2gis.kz/astana/firm/70000001040756286/tab/reviews";
const REVIEWS_RATING = { score: 4.8, ratings: 316, reviews: 122 };
const REVIEWS = [
  {
    name: "Anzhela Aitbayeva",
    date: "10 октября 2025",
    text: "Отличное место для организации работы компании до 20-25 человек! Мы проводили семинар в среднем зале — отличная локация, всё есть для комфортной работы. Выражаем благодарность руководству и администратору за оперативность и создание максимально комфортных условий для нашего мероприятия.",
  },
  {
    name: "Жулдызай Карасартова",
    date: "18 сентября 2024",
    text: "Идеальное место для тех, кто работает удалённо: удобное расположение, красивый вид из окна, всегда тихо, чисто, высокоскоростной интернет. Очень вежливый персонал! Недавно провели МК с командой — всё прошло отлично. Конференц-залы для МК и бизнес-встреч со всеми удобствами. Советую!",
  },
  {
    name: "Максат Жусупов",
    date: "25 февраля 2026",
    text: "Классное пространство для проведения встреч. Администратор вежливая и с пониманием — большой рахмет за доброту и вежливость. Также есть бонусная система, тоже плюс.",
  },
  {
    name: "Галия Шайсултанова",
    date: "8 октября 2025",
    text: "Хочу выразить благодарность коворкингу за отличные условия для проведения конференции! Просторное и уютное помещение, современное оборудование, удобные зоны для кофе-брейков. Персонал очень внимательный и отзывчивый. Обязательно вернёмся снова.",
  },
  {
    name: "Q S",
    date: "3 февраля 2025",
    text: "Приятное место для работы: удобные столы, быстрый Wi-Fi, уютная обстановка. Идеально подходит для продуктивной работы и встреч с друзьями.",
  },
  {
    name: "Айгуль Абубакирова",
    date: "5 марта 2025",
    text: "Классный коворкинг, отличное место провести встречу, или просто поработать в тишине и вдали от суеты! Понравилось всё — рекомендую.",
  },
];

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="font-display font-bold text-sm text-muted uppercase tracking-widest mb-3">
      {children}
    </h2>
  );
}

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
  const [menuOpen, setMenuOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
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
  const pricedSpaces = spaces.filter((s) => s.price_per_hour > 0);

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

  function goToBooking(nextTab: "rooms" | "seats") {
    setTab(nextTab);
    setMessage(null);
    document.getElementById("spaces")?.scrollIntoView({ behavior: "smooth", block: "start" });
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
      <header className="border-b border-line bg-white/80 backdrop-blur sticky top-0 z-20">
        <div className="mx-auto max-w-6xl px-4 h-16 flex items-center justify-between gap-4">
          <a href="#hero" className="font-display font-900 text-lg tracking-tight shrink-0">
            Coworking <span className="text-cobalt">TEAM</span>
          </a>

          <nav className="hidden lg:flex items-center gap-6 text-sm font-semibold text-muted">
            {NAV_LINKS.map((l) => (
              <a key={l.href} href={l.href} className="hover:text-cobalt transition-colors whitespace-nowrap">
                {l.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <a href="#spaces" className="hidden sm:inline-flex btn btn-primary !py-2.5 !px-4 text-sm">
              Забронировать
            </a>
            <button
              onClick={() => setMenuOpen((v) => !v)}
              aria-label={menuOpen ? "Закрыть меню" : "Открыть меню"}
              className="lg:hidden w-10 h-10 rounded-xl border border-line flex items-center justify-center text-ink hover:border-cobalt transition-colors"
            >
              {menuOpen ? <IconClose /> : <IconMenu />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <nav className="lg:hidden border-t border-line bg-white px-4 py-3 flex flex-col gap-1 text-sm font-semibold text-ink">
            {NAV_LINKS.map((l) => (
              <a
                key={l.href}
                href={l.href}
                onClick={() => setMenuOpen(false)}
                className="py-2.5 hover:text-cobalt transition-colors"
              >
                {l.label}
              </a>
            ))}
            <a
              href="#spaces"
              onClick={() => setMenuOpen(false)}
              className="btn btn-primary w-full mt-2 sm:hidden"
            >
              Забронировать
            </a>
          </nav>
        )}
      </header>

      <div className="mx-auto max-w-6xl px-4 py-8 space-y-16">
        {/* Hero */}
        <section id="hero" className="relative overflow-hidden rounded-3xl border border-line text-center scroll-mt-28">
          <div
            className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url(${HERO_IMAGE})` }}
          />
          <div className="absolute inset-0 bg-gradient-to-b from-ink/80 via-ink/70 to-ink/90" />

          <div className="relative px-5 sm:px-10 py-16 sm:py-24">
            <div className="font-display font-900 text-3xl sm:text-5xl tracking-tight text-white">
              Coworking <span className="text-[#E3C27A]">TEAM</span>
            </div>
            <p className="mt-4 text-base sm:text-lg text-white/90 max-w-xl mx-auto">
              Пространство для работы, встреч и роста в центре Астаны
            </p>
            <p className="mt-2 text-sm text-white/70 max-w-lg mx-auto">
              Конференц-залы и опенспейс с почасовой арендой. Выберите время онлайн —
              подтвердим бронь и подготовим всё к вашему приходу.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3 mt-7">
              <button onClick={() => goToBooking("rooms")} className="btn btn-primary">
                Забронировать место
              </button>
              <a
                href={WHATSAPP_LINK}
                target="_blank"
                rel="noopener noreferrer"
                className="btn gap-2 bg-[#25D366] text-white hover:bg-[#1EBE5A]"
              >
                <IconWhatsapp />
                Написать в WhatsApp
              </a>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 mt-8 text-xs font-mono text-white/60 uppercase tracking-wide">
              <span>{rooms.length || "—"} конференц-зала</span>
              <span className="w-1 h-1 rounded-full bg-white/30 hidden sm:inline-block" />
              <span>{openspace ? `${openspace.capacity} мест в опенспейсе` : "опенспейс"}</span>
              <span className="w-1 h-1 rounded-full bg-white/30 hidden sm:inline-block" />
              <span>09:00–21:00 ежедневно</span>
            </div>

            {pricedSpaces.length > 0 && (
              <div className="flex gap-2 overflow-x-auto justify-center flex-wrap mt-6">
                {pricedSpaces.map((s) => (
                  <span
                    key={s.id}
                    className="shrink-0 bg-white/95 border border-line rounded-full px-3.5 py-1.5 text-xs font-semibold text-ink"
                  >
                    {s.name} <span className="text-cobalt">от {fmtPrice(s.price_per_hour)}/час</span>
                  </span>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Преимущества */}
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
          {FEATURES.map((f) => (
            <div key={f.title} className="card p-4 sm:p-5 text-center sm:text-left">
              <div className="w-10 h-10 rounded-xl bg-cobalt/10 text-cobalt flex items-center justify-center mx-auto sm:mx-0">
                {f.icon}
              </div>
              <div className="font-display font-bold text-sm mt-3">{f.title}</div>
              <div className="text-xs text-muted mt-1">{f.text}</div>
            </div>
          ))}
        </section>

        {/* Пространства и бронирование */}
        <section id="spaces" className="scroll-mt-28 space-y-6">
          <div>
            <SectionLabel>Пространства и бронирование</SectionLabel>
            <p className="text-sm text-muted -mt-1">
              Выберите дату, зал или место в опенспейсе — и оставьте заявку. Администратор подтвердит бронь.
            </p>
          </div>

          {/* Дата */}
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
            <div className="space-y-5">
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
              {rooms.length === 0 && (
                <div className="card p-10 text-center text-muted">Залы пока не настроены.</div>
              )}
            </div>
          ) : !openspace ? (
            <div className="card p-10 text-center text-muted">Опенспейс пока не настроен.</div>
          ) : (
            /* ОПЕНСПЕЙС — без выбора конкретного места, только общий лимит */
            <div className="card overflow-hidden">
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
            </div>
          )}

          {/* Панель оформления */}
          {selection?.space && (
            <div className="card p-5 border-cobalt/40">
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
            </div>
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
        </section>

        {/* Виртуальный тур */}
        <section id="tour" className="scroll-mt-28">
          <SectionLabel>Виртуальный тур</SectionLabel>
          <p className="text-sm text-muted -mt-1 mb-4">
            Осмотритесь внутри — панорама на 360°, двигайте мышкой или пальцем, чтобы оглядеться.
          </p>
          <div className="card overflow-hidden">
            <iframe
              src={VIRTUAL_TOUR_SRC}
              className="w-full h-72 sm:h-[420px]"
              style={{ border: 0 }}
              loading="lazy"
              allowFullScreen
              title="Виртуальный 360° тур по Coworking TEAM"
            />
          </div>
        </section>

        {/* Цены */}
        <section id="prices" className="scroll-mt-28">
          <SectionLabel>Цены</SectionLabel>
          <p className="text-sm text-muted -mt-1 mb-4">
            Стоимость аренды за час, актуальные тарифы всегда видны здесь.
          </p>
          {spaces.length === 0 ? (
            <div className="card p-10 text-center text-muted">Пространства пока не настроены.</div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {spaces.map((s) => (
                <div key={s.id} className="card p-5 flex items-center justify-between gap-3">
                  <div>
                    <div className="font-display font-bold">{s.name}</div>
                    <div className="text-xs text-muted font-mono mt-1">
                      {s.type === "room" ? `Конференц-зал · до ${s.capacity} чел.` : `Опенспейс · ${s.capacity} мест`}
                    </div>
                  </div>
                  <div className="shrink-0 text-lg font-display font-bold text-cobalt whitespace-nowrap">
                    {s.price_per_hour > 0 ? `${fmtPrice(s.price_per_hour)}/час` : "по запросу"}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Отзывы */}
        <section id="reviews" className="scroll-mt-28">
          <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
            <div>
              <SectionLabel>Отзывы</SectionLabel>
              <p className="text-sm text-muted -mt-1">Что говорят клиенты, которые уже у нас поработали.</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="inline-flex items-center gap-1 text-cobalt">
                <IconStar />
                <span className="font-display font-bold text-lg text-ink">{REVIEWS_RATING.score}</span>
              </span>
              <span className="text-xs text-muted">
                · {REVIEWS_RATING.ratings} оценок · {REVIEWS_RATING.reviews} отзыва на 2ГИС
              </span>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {REVIEWS.map((r, i) => (
              <div key={i} className="card p-5 flex flex-col">
                <span className="font-display font-900 text-3xl text-cobalt/30 leading-none">“</span>
                <p className="text-sm text-ink/85 mt-1 flex-1">{r.text}</p>
                <div className="flex items-center justify-between mt-4 pt-3 border-t border-line">
                  <span className="text-sm font-semibold">{r.name}</span>
                  <span className="text-[11px] text-muted font-mono">{r.date}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-center mt-6">
            <a href={REVIEWS_LINK} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">
              Смотреть ещё отзывы на 2ГИС →
            </a>
          </div>
        </section>

        {/* Локация */}
        <section id="location" className="scroll-mt-28">
          <SectionLabel>Локация</SectionLabel>
          <div className="grid lg:grid-cols-2 gap-4 mt-1">
            <div className="card p-6 flex flex-col justify-center">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-cobalt/10 text-cobalt flex items-center justify-center shrink-0">
                  <IconPin />
                </div>
                <div>
                  <div className="font-display font-bold">{ADDRESS}</div>
                  <div className="text-sm text-muted mt-1">Работаем ежедневно, 09:00–21:00</div>
                </div>
              </div>
              <div className="flex flex-wrap gap-3 mt-6">
                <a
                  href={MAPS_DIRECTIONS_LINK}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-primary"
                >
                  Проложить маршрут
                </a>
                <a
                  href={WHATSAPP_LINK}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn gap-2 bg-[#25D366] text-white hover:bg-[#1EBE5A]"
                >
                  <IconWhatsapp />
                  WhatsApp
                </a>
              </div>
            </div>
            <iframe
              src={MAPS_EMBED_SRC}
              className="w-full h-72 lg:h-auto min-h-[280px] rounded-2xl border border-line"
              style={{ border: 0 }}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              title="Расположение Coworking TEAM на карте"
            />
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="scroll-mt-28">
          <SectionLabel>Вопросы и ответы</SectionLabel>
          <p className="text-sm text-muted -mt-1 mb-4">
            Если не нашли ответ здесь — напишите нам в WhatsApp, ответим быстро.
          </p>
          <div className="card divide-y divide-line overflow-hidden">
            {FAQ_ITEMS.map((item, i) => {
              const open = openFaq === i;
              return (
                <div key={i}>
                  <button
                    onClick={() => setOpenFaq(open ? null : i)}
                    className="w-full flex items-center justify-between gap-4 text-left px-5 py-4"
                  >
                    <span className="font-semibold text-sm sm:text-base">{item.q}</span>
                    <span className={`text-cobalt transition-transform ${open ? "rotate-180" : ""}`}>
                      <IconChevronDown />
                    </span>
                  </button>
                  {open && <p className="px-5 pb-4 -mt-1 text-sm text-muted">{item.a}</p>}
                </div>
              );
            })}
          </div>
        </section>

        {/* Контакты */}
        <section id="contacts" className="scroll-mt-28">
          <SectionLabel>Контакты</SectionLabel>
          <div className="card p-6 grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <a href={`tel:${PHONE_MOBILE.tel}`} className="flex items-center gap-3 group">
              <div className="w-9 h-9 rounded-lg bg-cobalt/10 text-cobalt flex items-center justify-center shrink-0">
                <IconPhone />
              </div>
              <div>
                <div className="text-[11px] text-muted">Телефон</div>
                <div className="text-sm font-semibold group-hover:text-cobalt">{PHONE_MOBILE.display}</div>
              </div>
            </a>
            <a href={`tel:${PHONE_LANDLINE.tel}`} className="flex items-center gap-3 group">
              <div className="w-9 h-9 rounded-lg bg-cobalt/10 text-cobalt flex items-center justify-center shrink-0">
                <IconPhone />
              </div>
              <div>
                <div className="text-[11px] text-muted">Городской</div>
                <div className="text-sm font-semibold group-hover:text-cobalt">{PHONE_LANDLINE.display}</div>
              </div>
            </a>
            <a href={`mailto:${EMAIL}`} className="flex items-center gap-3 group">
              <div className="w-9 h-9 rounded-lg bg-cobalt/10 text-cobalt flex items-center justify-center shrink-0">
                <IconMail />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] text-muted">Email</div>
                <div className="text-sm font-semibold group-hover:text-cobalt truncate">{EMAIL}</div>
              </div>
            </a>
            <a href={INSTAGRAM.link} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 group">
              <div className="w-9 h-9 rounded-lg bg-cobalt/10 text-cobalt flex items-center justify-center shrink-0">
                <IconInstagram />
              </div>
              <div>
                <div className="text-[11px] text-muted">Instagram</div>
                <div className="text-sm font-semibold group-hover:text-cobalt">{INSTAGRAM.handle}</div>
              </div>
            </a>
          </div>
        </section>
      </div>

      <footer className="border-t border-line py-6 text-center text-xs text-muted font-mono">
        Coworking TEAM · система бронирования ·{" "}
        <a href="/admin" className="hover:text-cobalt">админ</a>
      </footer>
    </main>
  );
}
