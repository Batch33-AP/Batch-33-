// Shared by the quiz bot and the admin bot. Keep one copy here; the deploy step copies it into each function.
// deno-lint-ignore-file no-explicit-any
export const SITE = "https://batch33-ap.github.io/Batch-33/";
export const QUIZ_BOT = "Batch33Quiz_bot";
export const MAX_Q = 50;

export const SUBJECTS: Record<string, string> = {
  "python": "لغة برمجة 2 (بايثون)", "programming-methods": "طرائق البرمجة", "data-structures": "بنية البيانات 1",
  "linear-algebra": "الجبر الخطي", "statistics": "مقدمة الإحصاء", "physics": "فيزياء 3",
  "it-principles": "مبادئ تقانة المعلومات", "information-systems": "مبادئ نظم المعلومات",
  "arabic": "اللغة العربية المتخصصة", "management": "مبادئ الإدارة", "islamic-thought": "الفكر الإسلامي",
  "logic": "المنطق الرياضي", "english": "اللغة الإنجليزية",
};
const ALIAS: Record<string, string> = {
  py: "python", "بايثون": "python", methods: "programming-methods", pm: "programming-methods", "طرائق": "programming-methods",
  ds: "data-structures", data: "data-structures", "بنية": "data-structures",
  linear: "linear-algebra", la: "linear-algebra", algebra: "linear-algebra", "جبر": "linear-algebra",
  stats: "statistics", "احصاء": "statistics", "إحصاء": "statistics", phy: "physics", "فيزياء": "physics",
  it: "it-principles", "تقانة": "it-principles", is: "information-systems", "نظم": "information-systems",
  ar: "arabic", "عربي": "arabic", "عربية": "arabic", mgmt: "management", "ادارة": "management", "إدارة": "management",
  islamic: "islamic-thought", "فكر": "islamic-thought",
  logic: "logic", "منطق": "logic", english: "english", en: "english", "انجليزي": "english", "إنجليزي": "english", "انقليزي": "english",
};
const norm = (x: string) => x.replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/(^|\s)ال/g, "$1").replace(/[0-9()\s]+/g, " ").trim().toLowerCase();
export function findSubject(text: string): string | null {
  const t = text.trim().toLowerCase();
  if (!t) return null;
  if (ALIAS[t]) return ALIAS[t];
  if (SUBJECTS[t]) return t;
  const n = norm(t);
  if (!n) return null;
  for (const [k, v] of Object.entries(SUBJECTS)) { const nv = norm(v); if (nv === n || nv.includes(n) || n.includes(nv)) return k; }
  for (const [a, k] of Object.entries(ALIAS)) { if (/[\u0600-\u06ff]/.test(a) && n.includes(norm(a))) return k; }
  return null;
}
export const subjectName = (s: string | null, kind = "quiz") =>
  kind === "challenge" ? "🔥 تحدي الأسبوع (أصعب أسئلة الدفعة)" + (s ? " في " + (SUBJECTS[s] ?? s) : "") : s ? SUBJECTS[s] ?? s : "من كل المواد";

// ---------- settings and editable texts (stored in tg_state as cfg:<key>) ----------
export const DEFAULTS: Record<string, string> = {
  default_count: "10", default_gap: "30",
  cheer: "on", weekly_star: "on", exam_remind: "on", report: "on", private_quiz: "on", peer_ask: "on", duel: "on", assist: "on",
  main_chat: "",
};
export const TEXTS: Record<string, { label: string; def: string; vars: string }> = {
  start: { label: "رسالة بداية الاختبار", vars: "{subject} {n} {gap}",
    def: "📝 اختبار {subject}: {n} سؤال، وكل سؤال {gap} ثانية. في الآخر بينزل الترتيب. بالتوفيق!" },
  end: { label: "عنوان الترتيب في آخر الاختبار", vars: "{n}", def: "🏁 خلص الاختبار ({n} سؤال)" },
  cheer: { label: "تحية صاحب المركز الأول (كل سطر رسالة، بيختار واحدة عشوائياً)", vars: "{name} {score} {n}",
    def: [
      "تحية خاصة لصاحب المركز الأول {name} 🫡🔥 ({score} من {n})",
      "🏆 المركز الأول لـ {name} بـ {score} من {n}! استمر يا بطل 👏🔥",
      "👑 {name} خطف المركز الأول ({score} من {n}). الدفعة كلها بتشوفك 🫡",
      "🔥 ما شاء الله على {name}! المركز الأول بـ {score} من {n}. منو بيقدر يسبقو المرة الجاية؟",
      "🫡 تعظيم سلام لـ {name}، صاحب المركز الأول بـ {score} من {n} 💪",
    ].join("\n") },
  perfect: { label: "رسالة العلامة الكاملة", vars: "{names}", def: "🎯 علامة كاملة 💯 لـ {names}. ولا غلطة!" },
  weekly: { label: "نجم الأسبوع (الجمعة)", vars: "{name} {wins} {score}",
    def: "⭐ نجم الأسبوع: {name}\nفاز بالمركز الأول {wins} مرة، و{score} إجابة صاح الأسبوع ده. تحية كبيرة 🫡🔥" },
  exam: { label: "تذكير الامتحان (قبلو بيوم)", vars: "{subjects}",
    def: "📅 بكرة امتحان:\n{subjects}\n\nربنا يوفقكم ويسهّل عليكم 🤲 راجعوا الملخصات وجرّبوا المدربين في المنصة." },
  reminder: { label: "تنبيه قبل الاختبار المجدول بربع ساعة", vars: "{subject} {n}",
    def: "⏰ بعد 15 دقيقة: اختبار {subject} ({n} سؤال). جهّزوا نفسكم!" },
  welcome: { label: "رسالة الترحيب في الخاص", vars: "",
    def: "أهلاً بيك في بوت Batch 33 👋\nهنا بتقدر تتدرب براك، وتشوف نتايجك وأخطاءك، وتلقى ملخصات المواد." },
};
export async function cfg(db: any, key: string): Promise<string> {
  const { data } = await db.from("tg_state").select("value").eq("key", "cfg:" + key).maybeSingle();
  const v = data?.value;
  if (v !== undefined && v !== null && v !== "") return v;
  return TEXTS[key]?.def ?? DEFAULTS[key] ?? "";
}
export const setCfg = (db: any, key: string, value: string) => db.from("tg_state").upsert({ key: "cfg:" + key, value });
export const fill = (t: string, v: Record<string, string | number>) => t.replace(/\{(\w+)\}/g, (m, k) => (k in v ? String(v[k]) : m));
export const pickLine = (t: string) => { const l = t.split("\n").map((x) => x.trim()).filter(Boolean); return l[Math.floor(Math.random() * l.length)] ?? ""; };

// ---------- HTML and right-to-left layout helpers ----------
// Every line of every message starts with an RLM (added in makeTg), and names, numbers and commands
// are wrapped in isolates so Latin text cannot reorder the Arabic around it.
export const RLM = "\u200F";
export const iso = (s: string | number) => "\u2068" + String(s) + "\u2069";
export const SEP = "━━━━━━━━━━━━━━";
export const rtl = (t: string) => String(t ?? "").split("\n").map((l) => (l.trim() && !l.startsWith(RLM) ? RLM + l : l)).join("\n");
export const rtlAr = (t: string) => String(t ?? "").split("\n").map((l) => (/[\u0600-\u06FF]/.test(l) && !l.startsWith(RLM) ? RLM + l : l)).join("\n");
export const bold = (s: string) => `<b>${s}</b>`;
export const ital = (s: string) => `<i>${s}</i>`;
export const quote = (s: string, expandable = false) => `<blockquote${expandable ? " expandable" : ""}>${s}</blockquote>`;
// A titled card: bold title, then sections separated by a line. Send with parse_mode HTML.
export const card = (title: string, ...sections: (string | false | null | undefined)[]) =>
  [bold(title), ...sections.filter((x) => x).flatMap((x) => [SEP, x as string])].join("\n");
export const cmdRow = (label: string, c: string) => `▫️ ${label}  ${iso(c)}`;
export const esc = (s: string) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
export const mention = (u: { user_id: number; name?: string; username?: string | null }) =>
  u.username ? iso("@" + u.username) : `<a href="tg://user?id=${u.user_id}">${iso(esc(u.name || "البطل"))}</a>`;
export const plainName = (n: string) => iso(esc(n || "طالب"));
export const medal = (i: number) => ["🥇", "🥈", "🥉"][i] ?? iso(`${i + 1}.`);

// ---------- time (Khartoum, UTC+2) ----------
export const KH = 2 * 3600e3;
export const khDate = (offsetDays = 0) => new Date(Date.now() + KH + offsetDays * 864e5).toISOString().slice(0, 10);
const DAYS = ["الأحد", "الاتنين", "التلاتاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
export const khWhen = (iso: string) => {
  const d = new Date(new Date(iso).getTime() + KH);
  const h = d.getUTCHours(), m = String(d.getUTCMinutes()).padStart(2, "0");
  const h12 = ((h + 11) % 12) + 1, ap = h < 12 ? "ص" : "م";
  return `${DAYS[d.getUTCDay()]} ${d.getUTCDate()}/${d.getUTCMonth() + 1} الساعة ${h12}:${m} ${ap}`;
};
export const khDayName = (offset: number) => DAYS[new Date(Date.now() + KH + offset * 864e5).getUTCDay()];

export function makeTg(token: string) {
  const api = `https://api.telegram.org/bot${token}/`;
  return async (method: string, body: Record<string, unknown>) => {
    body = layout(method, body);
    const r = await fetch(api + method, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({ ok: false }));
    if (!j.ok) console.error(method, JSON.stringify(j).slice(0, 300));
    return j;
  };
}
// Right-to-left layout for everything a bot sends: text, captions, poll questions and options, button labels.
export function layout(method: string, body: Record<string, unknown>) {
  const b: any = { ...body };
  if (b._raw) { delete b._raw; return b; }   // code blocks keep their own left-to-right layout
  if (typeof b.text === "string" && /^(sendMessage|editMessageText)$/.test(method)) b.text = rtl(b.text);
  if (typeof b.caption === "string") b.caption = rtl(b.caption);
  if (method === "sendPoll") {
    // Only lines with Arabic get the mark, so code and English options keep their own order.
    if (typeof b.question === "string") b.question = rtlAr(b.question).slice(0, 300);
    if (Array.isArray(b.options)) b.options = b.options.map((o: any) => (typeof o === "string" ? rtlAr(o).slice(0, 100) : { ...o, text: rtlAr(o.text).slice(0, 100) }));
  }
  const ik = b.reply_markup?.inline_keyboard;
  if (Array.isArray(ik)) b.reply_markup = { ...b.reply_markup, inline_keyboard: ik.map((r: any[]) => r.map((x) => ({ ...x, text: rtl(x.text) }))) };
  return b;
}
export const kb = (rows: [string, string][][]) => ({ inline_keyboard: rows.map((r) => r.map(([text, data]) => ({ text, callback_data: data }))) });

// Badges a student has earned (for /me).
export function badges(s: { answered: number; right: number; wins: number; perfect: number; streak: number }) {
  const b: string[] = [];
  if (s.wins >= 5) b.push("👑 ملك المراكز (5 مراكز أولى)"); else if (s.wins >= 1) b.push("🥇 بطل (مركز أول)");
  if (s.perfect >= 1) b.push("🎯 قناص (علامة كاملة)");
  if (s.streak >= 5) b.push("🔥 مثابر (5 أيام ورا بعض)");
  if (s.answered >= 100) b.push("📚 مجتهد (100 إجابة)");
  if (s.answered >= 50 && s.right / s.answered >= 0.85) b.push("🧠 عبقري (دقة 85٪ فأكتر)");
  return b;
}
