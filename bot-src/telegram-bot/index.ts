// Batch 33 Telegram quiz bot (Supabase Edge Function).
// Webhook: Telegram -> this function (checked with a secret derived from the bot token).
// Cron: ?tick=1 sends due questions, ?sched=1 runs scheduled quizzes, ?daily=1 exam reminders, ?weekly=1 star of the week.
// deno-lint-ignore-file no-explicit-any
import { createClient } from "npm:@supabase/supabase-js@2";
import { loadCourseBanks, loadQuestions } from "./seed.ts";
import {
  badges, bold, card, cfg, cmdRow, esc, fill, iso, ital, plainName, quote, findSubject, kb, khDate, makeTg, MAX_Q, medal, mention, pickLine, QUIZ_BOT, SITE, SUBJECTS, subjectName,
} from "./common.ts";
import { addReply, addressed, assist, editReplyKeys, editReplyText, passiveReply, repliesPanel, replyCallback } from "./assist.ts";
import { askCommand, askPrivateText, askReply, askStartPrivate, duelCommand, duelIntro, finishDuel, rememberUser, socialCallback, type Ctx } from "./social.ts";

const TOKEN = Deno.env.get("TELEGRAM_BOT_TOKEN") ?? "";
const ADMIN_TOKEN = Deno.env.get("TELEGRAM_ADMIN_TOKEN") ?? "";
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const tg = makeTg(TOKEN);
const atg = makeTg(ADMIN_TOKEN);

async function secret() {
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("b33-webhook:" + TOKEN));
  return Array.from(new Uint8Array(h)).map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 48);
}
const say = (chat_id: number, text: string, extra: Record<string, unknown> = {}) =>
  tg("sendMessage", { chat_id, text: text.slice(0, 4000), disable_web_page_preview: true, ...extra });
const sayHtml = (chat_id: number, text: string, extra: Record<string, unknown> = {}) => say(chat_id, text, { parse_mode: "HTML", ...extra });
const displayName = (u: { first_name?: string; last_name?: string; username?: string }) =>
  ([u.first_name, u.last_name].filter(Boolean).join(" ") || u.username || "طالب").slice(0, 40);
const isGroup = (chat: { type: string }) => chat.type === "group" || chat.type === "supergroup";
const on = async (k: string) => (await cfg(db, k)) === "on";

async function isAdmin(chat: { id: number; type: string }, userId: number) {
  if (!isGroup(chat)) return false;
  const r = await tg("getChatMember", { chat_id: chat.id, user_id: userId });
  return r.ok && ["creator", "administrator"].includes(r.result.status);
}
async function adminChat(): Promise<number | null> {
  const { data } = await db.from("tg_state").select("value").eq("key", "admin_owner").maybeSingle();
  return data?.value ? Number(data.value) : null;
}
let BOT_ID: number | null = TOKEN ? Number(TOKEN.split(":")[0]) || null : null;
async function isOwner(uid: number) { const o = await adminChat(); return !!o && o === uid; }
async function mainChat(): Promise<number | null> { const v = await cfg(db, "main_chat"); return v ? Number(v) : null; }

// ---------- running a quiz ----------
type Run = { id: number; chat_id: number; subject: string | null; total: number; sent: number; gap: number; kind: string; qids: number[] | null; lecture?: number | null; players?: number[] | null; duel_id?: number | null };

async function sendNext(run: Run) {
  let q: any = null;
  if (run.qids?.length) {
    const { data } = await db.from("tg_questions").select("*").eq("id", run.qids[run.sent]).maybeSingle();
    q = data;
  } else {
    const { data: qs } = await db.rpc("tg_pick_question2", { p_chat: run.chat_id, p_subject: run.subject, p_lecture: run.lecture ?? null });
    q = qs?.[0];
  }
  if (!q) { await db.from("tg_runs").update({ status: "done", finished_at: new Date().toISOString(), total: run.sent }).eq("id", run.id); return; }
  const n = run.sent + 1;
  let qtext: string = q.question;
  if (q.code) {
    // Code goes in its own message (fixed-width, left to right), then the poll points at it.
    await tg("sendMessage", { _raw: true, chat_id: run.chat_id, parse_mode: "HTML", text: `\u200F🧩 ${bold(`(${n}/${run.total})`)} الشفرة:\n<pre><code class="language-${q.subject === "python" ? "python" : "cpp"}">${esc(String(q.code).slice(0, 3500))}</code></pre>` });
    qtext = qtext.replace(/(الشفرة|الشيفرة|الكود|البرنامج|المقطع)\s+(التالية|التالي|الآتية|الآتي)/, "$1 أعلاه");
  }
  const head = `${run.kind === "duel" ? "⚔️ " : ""}(${n}/${run.total}) ${run.subject && run.kind !== "challenge" ? "" : "[" + (SUBJECTS[q.subject] ?? q.subject) + "] "}`;
  const r = await tg("sendPoll", {
    chat_id: run.chat_id, question: (head + qtext).slice(0, 300), options: q.options.map((t: string) => ({ text: t })),
    type: "quiz", correct_option_id: q.correct, is_anonymous: false, open_period: Math.max(5, Math.min(600, run.gap || 30)),
    explanation: q.explanation ? q.explanation.slice(0, 200) : undefined,
  });
  if (r.ok) {
    await db.from("tg_polls").insert({ poll_id: r.result.poll.id, run_id: run.id, chat_id: run.chat_id, question_id: q.id, correct: q.correct });
    await db.from("tg_runs").update({ sent: n }).eq("id", run.id);
  }
}

async function lectureLabel(subject: string | null, lecture: unknown) {
  if (!lecture || !subject) return "";
  const { data } = await db.from("tg_lecture_titles").select("title").eq("subject", subject).eq("lecture", Number(lecture)).maybeSingle();
  return ` · المحاضرة ${lecture}` + (data?.title ? ` (${data.title})` : "");
}

async function startRun(chatId: number, uid: number, subject: string | null, total: number, gap: number, kind = "quiz", extra: Record<string, unknown> = {}) {
  const { data: running } = await db.from("tg_runs").select("id").eq("chat_id", chatId).eq("status", "running").limit(1);
  if (running?.length) { await say(chatId, "في اختبار شغال. وقّفو بـ /stop أول."); return false; }
  let qids: number[] | null = null;
  if (kind === "challenge") {
    const { data } = await db.rpc("tg_weak_questions", { p_subject: subject, p_limit: total });
    const ids: number[] = (data ?? []).map((x: any) => Number(x.tg_weak_questions ?? x));
    if (!ids.length) { await say(chatId, "ما لقيت أسئلة للتحدي."); return false; }
    qids = ids; total = ids.length;
  }
  const { data: run } = await db.from("tg_runs").insert({
    chat_id: chatId, subject, total, gap, kind, qids, created_by: uid || null, next_at: new Date(Date.now() + (gap + 2) * 1000).toISOString(), ...extra,
  }).select().single();
  if (kind === "duel") {
    const { data: d } = await db.from("tg_duels").select("*").eq("id", extra.duel_id).maybeSingle();
    await sayHtml(chatId, duelIntro(d));
  } else await say(chatId, fill(await cfg(db, "start"), { subject: subjectName(subject, kind) + (await lectureLabel(subject, extra.lecture)), n: total, gap }));
  await sendNext(run);
  return true;
}

async function board(title: string, chat_id: number, run: number | null, days = 30) {
  const { data } = await db.rpc("tg_board", { p_run: run, p_chat: chat_id, p_days: days });
  if (!data?.length) { await sayHtml(chat_id, card(esc(title), "ما في زول جاوب لسه.")); return []; }
  const lines = data.slice(0, 30).map((r: any, i: number) => `${medal(i)} ${plainName(r.name)}  ·  ✅ ${iso(`${r.right_n} / ${r.answered}`)}`);
  await sayHtml(chat_id, card(esc(title), lines.length > 10 ? lines.slice(0, 3).join("\n") + "\n" + quote(lines.slice(3).join("\n"), true) : lines.join("\n")));
  return data;
}

async function finish(run: Run) {
  await db.from("tg_runs").update({ status: "done", finished_at: new Date().toISOString() }).eq("id", run.id);
  if (run.kind === "duel") return finishDuel(ctx, run);
  const rows = await board(fill(await cfg(db, "end"), { n: run.total }), run.chat_id, run.id);
  if (rows.length && rows[0].right_n > 0) {
    if (run.chat_id < 0) await cheer(run, rows);
    else await say(run.chat_id, `👏 خلصت! جبت ${rows[0].right_n} من ${run.total}. اكتب /review عشان تشوف أخطاءك.`);
  }
  if (run.chat_id < 0 && (await on("report"))) await adminReport(run, rows).catch((e) => console.error("report", e));
}

// Shout-out to first place (tagged), plus perfect scores.
async function cheer(run: Run, rows: any[]) {
  const top = rows[0];
  const users = new Map<number, string | null>();
  const { data: un } = await db.from("tg_answers").select("user_id,username,tg_polls!inner(run_id)").eq("tg_polls.run_id", run.id);
  for (const u of un ?? []) if (u.username) users.set(u.user_id, u.username);
  const tag = (r: any) => mention({ user_id: r.user_id, name: r.name, username: users.get(r.user_id) ?? null });
  if (await on("cheer")) {
    const line = pickLine(await cfg(db, "cheer"));
    const html = esc(fill(line, { name: "\u0000", score: top.right_n, n: run.total })).replace("\u0000", tag(top));
    await sayHtml(run.chat_id, html);
  }
  const perfect = rows.filter((r) => r.right_n === run.total && r.answered === run.total);
  if (perfect.length && run.total >= 3) {
    const html = esc(fill(await cfg(db, "perfect"), { names: "\u0000" })).replace("\u0000", perfect.map(tag).join("، "));
    await sayHtml(run.chat_id, html);
  }
}

// Private report to the platform owner, through the admin bot.
async function adminReport(run: Run, rows: any[]) {
  const owner = await adminChat();
  if (!owner || !ADMIN_TOKEN) return;
  const { data: qs } = await db.rpc("tg_run_report", { p_run: run.id });
  const list = (qs ?? []) as any[];
  const pct = (q: any) => (q.answered ? Math.round((100 * q.right_n) / q.answered) : 0);
  const lines = list.map((q, i) => `${i + 1}. ${pct(q)}٪ (${q.right_n}/${q.answered}) ${String(q.question ?? "").slice(0, 60)}`);
  const avg = rows.length ? Math.round((100 * rows.reduce((s, r) => s + Number(r.right_n), 0)) / rows.reduce((s, r) => s + Number(r.answered), 0)) : 0;
  const hard = list.filter((q) => q.answered >= 2 && pct(q) <= 30).slice(0, 3);
  await atg("sendMessage", {
    chat_id: owner, disable_web_page_preview: true,
    text: [`📋 تقرير اختبار ${subjectName(run.subject, run.kind)}`, `👥 شارك ${rows.length} طالب · متوسط الصاح ${avg}٪`,
      rows[0] ? `🥇 الأول: ${rows[0].name} (${rows[0].right_n}/${run.total})` : "", "", "نسبة الصاح لكل سؤال:", ...lines,
      hard.length ? "\nالأسئلة الصعبة جداً ممكن يكون فيها غلط. تقدر تخفيها من تحت:" : ""].filter((x) => x !== "").join("\n").slice(0, 4000),
    reply_markup: hard.length ? { inline_keyboard: hard.map((q) => [{ text: `🚫 إخفاء: ${String(q.question).slice(0, 30)}`, callback_data: "hq:" + q.question_id }]) } : undefined,
  });
}

const ctx: Ctx = { db, tg, startRun };

async function tick() {
  const { data: runs } = await db.rpc("tg_claim_due");
  for (const run of runs ?? []) {
    if (run.sent >= run.total) await finish(run); else await sendNext(run);
  }
  return new Response("ok");
}

// ---------- schedules, exam reminders, star of the week ----------
async function schedules() {
  const now = Date.now();
  const { data } = await db.from("tg_schedules").select("*").eq("status", "pending").lte("run_at", new Date(now + 16 * 60e3).toISOString());
  for (const s of data ?? []) {
    const at = new Date(s.run_at).getTime();
    if (at <= now) {
      const { data: claimed } = await db.from("tg_schedules").update({ status: "started" }).eq("id", s.id).eq("status", "pending").select();
      if (!claimed?.length) continue;
      const ok = await startRun(s.chat_id, 0, s.subject, s.total, s.gap, s.kind);
      if (!ok) await db.from("tg_schedules").update({ status: "pending", run_at: new Date(now + 10 * 60e3).toISOString(), reminded: true }).eq("id", s.id);
    } else if (!s.reminded && at - now > 60e3) {
      await db.from("tg_schedules").update({ reminded: true }).eq("id", s.id);
      await say(s.chat_id, fill(await cfg(db, "reminder"), { subject: subjectName(s.subject, s.kind), n: s.total }));
    }
  }
  return new Response("ok");
}

async function examReminder() {
  const chat = await mainChat();
  if (!chat || !(await on("exam_remind"))) return new Response("off");
  const r = await fetch("https://raw.githubusercontent.com/batch33-ap/batch-33/main/site-config.json?t=" + Date.now());
  const conf = await r.json().catch(() => null);
  const day = (conf?.exams?.list ?? []).find((x: any) => x.d === khDate(1));
  if (!day) return new Response("none");
  const parts: string[] = [];
  if (day.all) parts.push(`• ${day.all[1]}`);
  if (day.it) parts.push(`• تقانة المعلومات: ${day.it[1]}`);
  if (day.cs) parts.push(`• علوم الحاسوب: ${day.cs[1]}`);
  const subjects = [day.all, day.it, day.cs].filter(Boolean).map((x: any) => x[0]).filter((s: string) => SUBJECTS[s]);
  const buttons = subjects.map((s: string) => [{ text: "📘 ملخص " + SUBJECTS[s], url: SITE + s + "-summary.html" }]);
  await say(chat, fill(await cfg(db, "exam"), { subjects: parts.join("\n") }), buttons.length ? { reply_markup: { inline_keyboard: buttons } } : {});
  return new Response("sent");
}

async function honorRows(chat: number, days: number) {
  const { data } = await db.rpc("tg_honor", { p_chat: chat, p_days: days });
  return (data ?? []) as any[];
}
async function weeklyStar(force = false) {
  const chat = await mainChat();
  if (!chat || (!force && !(await on("weekly_star")))) return new Response("off");
  const rows = (await honorRows(chat, 7)).filter((r) => Number(r.right_n) > 0);
  if (!rows.length) return new Response("none");
  rows.sort((a, b) => Number(b.wins) - Number(a.wins) || Number(b.right_n) - Number(a.right_n));
  const s = rows[0];
  await sayHtml(chat, esc(fill(await cfg(db, "weekly"), { name: "\u0000", wins: s.wins, score: s.right_n })).replace("\u0000", mention(s)));
  return new Response("sent");
}

// /champions: honour board for a group.
async function champions(target: number, chat: number, days: number, title: string) {
  const rows = await honorRows(target, days);
  if (!rows.length) return sayHtml(chat, card(esc(title), "لسه ما في نتايج."));
  const by = (f: (r: any) => number, min = (_: any) => true) => [...rows].filter(min).sort((a, b) => f(b) - f(a))[0];
  const wins = by((r) => Number(r.wins) * 1000 + Number(r.right_n));
  const acc = by((r) => Number(r.right_n) / Number(r.answered), (r) => Number(r.answered) >= 10);
  const streak = by((r) => r.streak);
  const most = by((r) => Number(r.answered));
  const top: string[] = [];
  if (wins && Number(wins.wins) > 0) top.push(`👑 الأكتر فوزاً\n      ${mention(wins)}  ·  ${iso(wins.wins)} مرة`);
  if (acc) top.push(`🎯 أعلى دقة\n      ${mention(acc)}  ·  ${iso(Math.round((100 * acc.right_n) / acc.answered) + "٪")}`);
  if (streak && streak.streak >= 2) top.push(`🔥 أطول مشاركة متواصلة\n      ${mention(streak)}  ·  ${iso(streak.streak)} أيام`);
  if (most) top.push(`📚 أكتر مشاركة\n      ${mention(most)}  ·  ${iso(most.answered)} إجابة`);
  const ranked = [...rows].sort((a, b) => Number(b.wins) - Number(a.wins) || Number(b.right_n) - Number(a.right_n)).slice(0, 10);
  const list = ranked.map((r, i) => `${medal(i)} ${plainName(r.name)}\n      ✅ ${iso(r.right_n)} صاح${Number(r.wins) > 0 ? `  ·  🏆 ${iso(r.wins)}` : ""}${r.perfect > 0 ? `  ·  🎯 ${iso(r.perfect)}` : ""}`);
  return sayHtml(chat, card(esc(title).replace(/\s*\((.*)\)\s*$/, ""), /\((.*)\)\s*$/.test(title) ? ital(esc(title.match(/\((.*)\)\s*$/)![1])) : null,
    top.join("\n"), bold("الترتيب") + "\n" + quote(list.join("\n"), true)));
}

// ---------- student commands ----------
async function me(chat: number, user: any) {
  const { data } = await db.rpc("tg_me", { p_user: user.id });
  const s = data ?? { answered: 0 };
  if (!s.answered && !(s.duel_w + s.duel_l + s.duel_d + s.ask_n + s.ask_sent)) return say(chat, "لسه ما شاركت في أي اختبار. شارك في اختبار القروب أو اكتب /quiz هنا في الخاص.");
  const b = badges(s);
  const stat = [
    `✅ الإجابات الصاح: ${iso(`${s.right} / ${s.answered}`)}${s.answered ? `  ·  ${iso(Math.round((100 * s.right) / s.answered) + "٪")}` : ""}`,
    `📝 الاختبارات: ${iso(s.runs)}`,
    `🥇 المراكز الأولى: ${iso(s.wins)}`,
    `🎯 العلامات الكاملة: ${iso(s.perfect)}`,
    `🔥 مشاركة متواصلة: ${iso(s.streak)} يوم`,
  ].join("\n");
  const social = [
    s.duel_w + s.duel_l + s.duel_d ? `⚔️ المبارزات: ${iso(s.duel_w)} فوز  ·  ${iso(s.duel_l)} خسارة  ·  ${iso(s.duel_d)} تعادل` : "",
    s.ask_n || s.ask_sent ? `❓ أسئلة الزملاء: جاوبت ${iso(`${s.ask_ok} / ${s.ask_n}`)}  ·  سألت ${iso(s.ask_sent)}` : "",
  ].filter(Boolean).join("\n");
  return sayHtml(chat, card(`📊 نتايج ${plainName(displayName(user))}`, stat, social || null,
    b.length ? bold("🏅 الشارات") + "\n" + b.join("\n") : ital("لسه ما عندك شارات. شارك أكتر وبتجيك 💪")));
}
async function review(chat: any, user: any) {
  if (chat.type !== "private") {
    return say(chat.id, "مراجعة الأخطاء بتكون في الخاص 👇", { reply_markup: { inline_keyboard: [[{ text: "📖 افتح مراجعتي", url: `https://t.me/${QUIZ_BOT}?start=review` }]] } });
  }
  const { data } = await db.rpc("tg_review2", { p_user: user.id, p_limit: 10 });
  if (!data?.length) return say(chat.id, "ما عندك أخطاء مسجلة. ممتاز 👏");
  const parts = data.map((r: any, i: number) => `${bold(iso(i + 1 + "."))} ${ital(esc(SUBJECTS[r.subject] ?? r.subject))}\n${esc(r.question)}${r.code ? "\n<code>" + esc(String(r.code).split("\n").join(" ⏎ ").slice(0, 300)) + "</code>" : ""}\n✅ ${bold(esc(r.answer))}${r.explanation ? "\n💡 " + esc(r.explanation) : ""}`);
  return sayHtml(chat.id, card("📖 آخر أخطاءك مع الإجابة الصحيحة", ...parts));
}
function summaryLinks(chat: number, s: string | null) {
  if (!s) {
    const keys = Object.keys(SUBJECTS); const rows: any[] = [];
    for (let i = 0; i < keys.length; i += 2) rows.push(keys.slice(i, i + 2).map((k) => ({ text: SUBJECTS[k], url: SITE + k + "-summary.html" })));
    return say(chat, "📚 ملخصات المواد:", { reply_markup: { inline_keyboard: rows } });
  }
  return say(chat, `📚 ${SUBJECTS[s]}`, { reply_markup: { inline_keyboard: [
    [{ text: "📘 الملخص", url: SITE + s + "-summary.html" }, { text: "📄 PDF", url: SITE + s + "-summary.pdf" }],
    [{ text: "🧠 المدرب التفاعلي", url: SITE + s + "-trainer.html" }],
  ] } });
}

async function helpText(chat: any) {
  const priv = chat.type === "private";
  const body = [
    bold("📝 الاختبارات") + "\n" + [cmdRow(priv ? "اختبار تدريبي براك" : "اختبار جديد (للمشرفين)", "/quiz"), cmdRow("أو مرة واحدة", "/quiz 15 فيزياء 20ث"), cmdRow("محاضرة معينة", "/quiz 10 انجليزي م3"), cmdRow("وقّف الاختبار", "/stop")].join("\n"),
    bold("🏆 الترتيب") + "\n" + [cmdRow("ترتيب الأسبوع", "/week"), cmdRow("ترتيب الشهر", "/month"), cmdRow("آخر 30 يوم", "/top"), cmdRow("لوحة الشرف", "/champions")].join("\n"),
    bold("👤 ليك إنت") + "\n" + [cmdRow("نتايجك وشاراتك", "/me"), cmdRow("أخطاءك مع الحل", "/review"), cmdRow("ملخصات المواد", "/summary")].join("\n"),
    bold("🤖 اسأل باتش") + "\n" + [cmdRow("ابحث في أسئلة المواد", "باتش قانون غاوس"), cmdRow("الامتحانات الجاية", "باتش جدول الامتحانات")].join("\n"),
    bold("⚔️ مع زملائك") + "\n" + [cmdRow("سؤال لزميلك", "/ask"), cmdRow("مبارزة", "/duel")].join("\n") + "\n" + ital(`رد على رسالة زميلك واكتب الأمر، أو اكتب مثلاً ${iso("/duel @اسمو فيزياء 5")}`),
  ];
  if (priv) return sayHtml(chat.id, card("🤖 بوت Batch 33", esc(await cfg(db, "welcome")), ...body));
  return sayHtml(chat.id, card("🤖 أوامر بوت Batch 33", ...body));
}

// ---------- updates ----------
async function onMessage(m: any) {
  const chat = m.chat, user = m.from, uid = user?.id;
  await rememberUser(ctx, user);
  if (isGroup(chat)) await db.from("tg_chats").upsert({ chat_id: chat.id, title: chat.title ?? null, type: chat.type, last_seen: new Date().toISOString() });
  const text: string = (m.text ?? "").trim();
  if (!text.startsWith("/")) {
    if (isGroup(chat) && m.reply_to_message && (await askReply(ctx, m))) return;
    if (chat.type === "private" && text && (await askPrivateText(ctx, m))) return;
    if (chat.type === "private" && text && text.split(/\s+/).length <= 3) { const s = findSubject(text); if (s && !/باتش/.test(text)) return summaryLinks(chat.id, s); }
    if ((await cfg(db, "assist")) === "off") return;
    const qy = addressed(m, chat.type, BOT_ID);
    if (qy !== null) return assist(ctx, m, qy);
    if (isGroup(chat)) await passiveReply(ctx, m);
    return;
  }
  const [cmdRaw, ...args] = text.split(/\s+/);
  const cmd = cmdRaw.split("@")[0].toLowerCase();
  if (cmd === "/start" && args[0] === "review") return review(chat, user);
  if (cmd === "/start" && /^lq_[a-z-]+_\d+$/.test(args[0] ?? "") && chat.type === "private") {
    const [, subj, lec] = args[0].split("_");
    if (SUBJECTS[subj] && (await on("private_quiz"))) return startRun(chat.id, uid, subj, Number(await cfg(db, "default_count")) || 10, Number(await cfg(db, "default_gap")) || 30, "quiz", { lecture: Number(lec) });
  }
  if (chat.type === "private" && ["/replies", "/addreply", "/editreply", "/keys", "/assist"].includes(cmd)) {
    if (!(await isOwner(uid))) return say(chat.id, "الأمر ده لمسؤول البوت بس.");
    if (cmd === "/replies") return repliesPanel(ctx, chat.id);
    if (cmd === "/addreply") return addReply(ctx, chat.id, text);
    if (cmd === "/editreply") return editReplyText(ctx, chat.id, text);
    if (cmd === "/keys") return editReplyKeys(ctx, chat.id, text);
    const v = (args[0] ?? "").toLowerCase();
    if (v === "on" || v === "off") { await db.from("tg_state").upsert({ key: "cfg:assist", value: v }); return say(chat.id, v === "on" ? "✅ المساعد «باتش» شغال." : "⏸️ المساعد «باتش» اتوقف."); }
    return say(chat.id, `المساعد «باتش» حالياً: ${(await cfg(db, "assist")) === "off" ? "موقوف" : "شغال"}\nللتشغيل: /assist on\nللإيقاف: /assist off`);
  }
  if (cmd === "/start" && /^ask_\d+$/.test(args[0] ?? "")) return askStartPrivate(ctx, m, Number(args[0].slice(4)));
  if (cmd === "/ask") return askCommand(ctx, m, args);
  if (cmd === "/duel") return duelCommand(ctx, m, args);
  if (cmd === "/start" || cmd === "/help") return helpText(chat);
  if (cmd === "/subjects") return say(chat.id, "المواد (تقدر تكتب الاسم بالعربي أو المختصر):\n" + Object.entries(SUBJECTS).map(([k, v]) => `${v}  (${k})`).join("\n"));
  if (cmd === "/me") return me(chat.id, user);
  if (cmd === "/review") return review(chat, user);
  if (cmd === "/summary") return summaryLinks(chat.id, args.length ? findSubject(args.join(" ")) : null);
  if (["/top", "/week", "/month", "/champions"].includes(cmd)) {
    const target = isGroup(chat) ? chat.id : await mainChat();
    if (!target) return say(chat.id, "الترتيب بيظهر في قروب الدفعة.");
    if (cmd === "/champions") return champions(target, chat.id, 30, "🏆 لوحة الشرف (آخر 30 يوم)");
    const days = cmd === "/week" ? 7 : 30, title = cmd === "/week" ? "📅 ترتيب الأسبوع" : cmd === "/month" ? "🗓️ ترتيب الشهر" : "🏆 ترتيب آخر 30 يوم";
    const { data } = await db.rpc("tg_board", { p_run: null, p_chat: target, p_days: days });
    if (!data?.length) return sayHtml(chat.id, card(title, "ما في زول جاوب لسه."));
    const lines = data.slice(0, 30).map((r: any, i: number) => `${medal(i)} ${plainName(r.name)}  ·  ✅ ${iso(`${r.right_n} / ${r.answered}`)}`);
    return sayHtml(chat.id, card(title, lines.length > 10 ? lines.slice(0, 3).join("\n") + "\n" + quote(lines.slice(3).join("\n"), true) : lines.join("\n")));
  }
  if (cmd === "/quiz" || cmd === "/stop") {
    const priv = chat.type === "private";
    if (priv ? !(await on("private_quiz")) : !(await isAdmin(chat, uid))) {
      return say(chat.id, priv ? "الاختبار الفردي مقفول حالياً." : "الأمر ده لمشرفين القروب بس.");
    }
    const { data: running } = await db.from("tg_runs").select("*").eq("chat_id", chat.id).eq("status", "running").limit(1);
    if (cmd === "/stop") {
      if (!running?.length) return say(chat.id, "ما في اختبار شغال.");
      await db.from("tg_runs").update({ status: "stopped", finished_at: new Date().toISOString() }).eq("id", running[0].id);
      return board("⏹️ وقف الاختبار، والترتيب لحدي هنا", chat.id, running[0].id);
    }
    if (!args.length) return wizardStart(chat.id);
    let total = Number(await cfg(db, "default_count")) || 10, gap = Number(await cfg(db, "default_gap")) || 30, subject: string | null = null, lecture: number | null = null;
    const words: string[] = [];
    for (const a of args) {
      const t = a.match(/^(\d+)\s*(s|sec|ث|ثانية|ثواني)$/i);
      if (t) gap = Math.max(5, Math.min(300, parseInt(t[1])));
      else if (/^\d+$/.test(a)) total = Math.max(1, Math.min(MAX_Q, parseInt(a)));
      else if (/^(م|l|lec|محاضرة)(\d+)$/i.test(a)) lecture = parseInt(a.replace(/\D/g, ""));
      else words.push(a);
    }
    let kind = "quiz";
    if (words.length && /^(تحدي|challenge)$/i.test(words[0])) { kind = "challenge"; words.shift(); }
    if (words.length) { subject = findSubject(words.join(" ")); if (!subject) return say(chat.id, `ما عرفت المادة «${words.join(" ")}». اكتب /quiz براها واختار من الأزرار.`); }
    if (lecture && !subject) return say(chat.id, "حدد المادة مع المحاضرة، مثلاً: /quiz 10 انجليزي م3");
    return startRun(chat.id, uid, subject, total, gap, kind, lecture ? { lecture } : {});
  }
}

// ---------- buttons: /quiz with nothing after it ----------
function subjectKeyboard() {
  const keys = Object.keys(SUBJECTS); const rows: [string, string][][] = [];
  for (let i = 0; i < keys.length; i += 2) rows.push(keys.slice(i, i + 2).map((k) => [SUBJECTS[k], "w:s:" + k] as [string, string]));
  rows.push([["🔀 خليط من كل المواد", "w:s:all"]], [["🔥 تحدي الأسبوع (أصعب الأسئلة)", "w:s:chal"]], [["✗ إلغاء", "w:x"]]);
  return kb(rows);
}
const wizardStart = (chatId: number) => tg("sendMessage", { chat_id: chatId, text: "📝 اختبار جديد\n\n1️⃣ اختار المادة:", reply_markup: subjectKeyboard() });

async function onCallback(q: any) {
  const msg = q.message, chat = msg?.chat, data: string = q.data ?? "";
  const answer = (text?: string) => tg("answerCallbackQuery", { callback_query_id: q.id, text });
  if (await socialCallback(ctx, q)) return;
  if (data.startsWith("r:")) { if (await isOwner(q.from.id)) { await replyCallback(ctx, q); return; } return answer("دي لمسؤول البوت بس."); }
  if (!chat || !data.startsWith("w:")) return answer();
  const allowed = chat.type === "private" ? await on("private_quiz") : await isAdmin(chat, q.from.id);
  if (!allowed) return answer("الأزرار دي لمشرفين القروب بس.");
  const edit = (text: string, reply_markup?: unknown) => tg("editMessageText", { chat_id: chat.id, message_id: msg.message_id, text, reply_markup });
  const p = data.split(":");   // w:s:<subj> | w:n:<subj>:<n> | w:t:<subj>:<n>:<gap> | w:x | w:b
  if (p[1] === "x") { await edit("اتلغى."); return answer(); }
  if (p[1] === "b") { await edit("📝 اختبار جديد\n\n1️⃣ اختار المادة:", subjectKeyboard()); return answer(); }
  const [subj, lecS] = (p[2] ?? "").split("~"), lec = lecS ? Number(lecS) : null, sl = p[2];
  const name = (subj === "all" ? "خليط من كل المواد" : subj === "chal" ? subjectName(null, "challenge") : SUBJECTS[subj] ?? subj) + (lec ? await lectureLabel(subj, lec) : "");
  if (p[1] === "s" && !lecS && SUBJECTS[subj]) {
    const { data: lx } = await db.rpc("tg_lectures2", { p_subject: subj });
    if (lx?.length) {
      const btn: [string, string][] = (lx as any[]).map((r) => [`م${r.lecture} (${r.n})`, `w:s:${subj}~${r.lecture}`]);
      const rows: [string, string][][] = [];
      for (let i = 0; i < btn.length; i += 3) rows.push(btn.slice(i, i + 3));
      rows.push([["📚 كل المحاضرات", `w:s:${subj}~0`]], [["↩️ رجوع", "w:b"], ["✗ إلغاء", "w:x"]]);
      const list = (lx as any[]).map((r) => `\u200Fم${r.lecture} · ${r.title ? r.title.replace(/[<>&]/g, "") : "المحاضرة " + r.lecture}`).join("\n");
      await edit(`📝 ${SUBJECTS[subj]}\n\n${list}\n\n2️⃣ ياتو محاضرة؟ (الرقم بين القوسين عدد الأسئلة)`, kb(rows));
      return answer();
    }
  }
  if (p[1] === "s") {
    await edit(`📝 ${name}\n\n${lecS ? "3️⃣" : "2️⃣"} كم سؤال؟`, kb([[["5", `w:n:${sl}:5`], ["10", `w:n:${sl}:10`], ["15", `w:n:${sl}:15`]], [["20", `w:n:${sl}:20`], ["30", `w:n:${sl}:30`], ["50", `w:n:${sl}:50`]], [["↩️ رجوع", "w:b"], ["✗ إلغاء", "w:x"]]]));
    return answer();
  }
  if (p[1] === "n") {
    const n = p[3];
    await edit(`📝 ${name} · ${n} سؤال\n\n${lecS ? "4️⃣" : "3️⃣"} الزمن لكل سؤال؟`, kb([[["10ث", `w:t:${sl}:${n}:10`], ["15ث", `w:t:${sl}:${n}:15`], ["20ث", `w:t:${sl}:${n}:20`]], [["30ث", `w:t:${sl}:${n}:30`], ["45ث", `w:t:${sl}:${n}:45`], ["60ث", `w:t:${sl}:${n}:60`]], [["✗ إلغاء", "w:x"]]]));
    return answer();
  }
  if (p[1] === "t") {
    const n = Math.max(1, Math.min(MAX_Q, parseInt(p[3]))), gap = Math.max(5, Math.min(300, parseInt(p[4])));
    await edit(`📝 ${name} · ${n} سؤال · ${gap} ثانية لكل سؤال\n✅ بدأ الاختبار`);
    await answer("يلا!");
    if (subj === "chal") return startRun(chat.id, q.from.id, null, n, gap, "challenge");
    return startRun(chat.id, q.from.id, subj === "all" ? null : subj, n, gap, "quiz", lec ? { lecture: lec } : {});
  }
  return answer();
}

async function onPollAnswer(a: any) {
  const { data: p } = await db.from("tg_polls").select("correct").eq("poll_id", a.poll_id).maybeSingle();
  if (!p || !a.user) return;
  await rememberUser(ctx, a.user);
  if (!a.option_ids?.length) { await db.from("tg_answers").delete().eq("poll_id", a.poll_id).eq("user_id", a.user.id); return; }
  await db.from("tg_answers").upsert({ poll_id: a.poll_id, user_id: a.user.id, name: displayName(a.user), username: a.user.username ?? null, correct: a.option_ids[0] === p.correct });
}

Deno.serve(async (req) => {
  if (!TOKEN) return new Response("missing TELEGRAM_BOT_TOKEN", { status: 500 });
  const url = new URL(req.url);
  if (url.searchParams.get("tick")) return tick();
  if (url.searchParams.get("sched")) return schedules();
  if (url.searchParams.get("daily")) return examReminder();
  if (url.searchParams.get("weekly")) return weeklyStar();
  // Calls from the admin bot (authorised with the service key both functions share).
  const internal = url.searchParams.get("internal");
  if (internal) {
    if (req.headers.get("authorization") !== "Bearer " + Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")) return new Response("forbidden", { status: 403 });
    const target = await mainChat();
    if (!target) return new Response("no main chat", { status: 400 });
    if (internal === "honor") { const d = Number(url.searchParams.get("days")) || 30; await champions(target, target, d, d <= 7 ? "🏆 لوحة الشرف (الأسبوع ده)" : `🏆 لوحة الشرف (آخر ${d} يوم)`); return new Response("ok"); }
    if (internal === "weekly") return weeklyStar(true);
    if (internal === "sched") return schedules();
    return new Response("unknown", { status: 400 });
  }
  if (url.searchParams.get("seed") === "cb") {
    const { rows, titles } = await loadCourseBanks();
    for (let i = 0; i < rows.length; i += 300) {
      const { error } = await db.from("tg_questions").upsert(rows.slice(i, i + 300), { onConflict: "subject,qid" });
      if (error) return new Response("seed failed: " + error.message, { status: 500 });
    }
    const { error: te } = await db.from("tg_lecture_titles").upsert(titles, { onConflict: "subject,lecture" });
    if (te) return new Response("titles failed: " + te.message, { status: 500 });
    return new Response("seeded " + rows.length + " titles " + titles.length);
  }
  if (url.searchParams.get("seed")) {
    const rows = await loadQuestions();
    for (let i = 0; i < rows.length; i += 300) {
      const { error } = await db.from("tg_questions").upsert(rows.slice(i, i + 300), { onConflict: "subject,qid" });
      if (error) return new Response("seed failed: " + error.message, { status: 500 });
    }
    return new Response("seeded " + rows.length);
  }
  if (url.searchParams.get("setup")) {
    const self = `${Deno.env.get("SUPABASE_URL")}/functions/v1/telegram-bot`;
    const r = await tg("setWebhook", { url: self, secret_token: await secret(), allowed_updates: ["message", "poll_answer", "callback_query"], drop_pending_updates: true });
    const common = [
      { command: "week", description: "ترتيب الأسبوع" }, { command: "month", description: "ترتيب الشهر" },
      { command: "champions", description: "لوحة الشرف" }, { command: "me", description: "نتايجي وشاراتي" },
      { command: "review", description: "مراجعة أخطائي" }, { command: "summary", description: "ملخصات المواد" },
      { command: "help", description: "المساعدة" },
    ];
    await tg("setMyCommands", { commands: [{ command: "duel", description: "تحدّى زميلك" }, { command: "ask", description: "سؤال لزميلك" }, { command: "quiz", description: "اختبار جديد (للمشرفين)" }, { command: "stop", description: "وقّف الاختبار (للمشرفين)" }, ...common], scope: { type: "all_group_chats" } });
    await tg("setMyCommands", { commands: [{ command: "quiz", description: "تدرّب براك" }, ...common], scope: { type: "all_private_chats" } });
    await tg("setMyCommands", { commands: common });
    return new Response(r.ok ? "webhook set" : "failed", { status: r.ok ? 200 : 500 });
  }
  if (req.headers.get("x-telegram-bot-api-secret-token") !== (await secret())) return new Response("forbidden", { status: 403 });
  const u = await req.json().catch(() => ({}));
  try {
    if (u.message) await onMessage(u.message);
    else if (u.poll_answer) await onPollAnswer(u.poll_answer);
    else if (u.callback_query) await onCallback(u.callback_query);
  } catch (e) { console.error(e); }
  return new Response("ok");
});

