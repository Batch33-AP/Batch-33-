// Ask-a-classmate questions and duels for the quiz bot.
// deno-lint-ignore-file no-explicit-any
import { card, cfg, esc, findSubject, iso, ital, kb, MAX_Q, mention, QUIZ_BOT, SUBJECTS } from "./common.ts";

export type Ctx = {
  db: any;
  tg: (m: string, b: Record<string, unknown>) => Promise<any>;
  startRun: (chat: number, uid: number, subject: string | null, total: number, gap: number, kind?: string, extra?: Record<string, unknown>) => Promise<boolean>;
};
const ASK_MINUTES = 10, INVITE_MINUTES = 5, ASKS_PER_DAY = 15;
const nameOf = (u: any) => ([u?.first_name, u?.last_name].filter(Boolean).join(" ") || u?.username || "طالب").slice(0, 40);
const tag = (id: number, name: string, username?: string | null) => mention({ user_id: id, name, username });
const normAns = (s: string) => s.toLowerCase().replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي")
  .replace(/[^\p{L}\p{N}]+/gu, "");
export function textMatches(given: string, expected: string) {
  const a = normAns(given), b = normAns(expected);
  if (!a || !b) return false;
  if (a === b) return true;
  const [s, l] = a.length < b.length ? [a, b] : [b, a];
  return s.length >= 4 && l.includes(s) && s.length / l.length >= 0.6;
}

export async function rememberUser(ctx: Ctx, u: any) {
  if (!u?.id || u.is_bot) return;
  await ctx.db.from("tg_users").upsert({ user_id: u.id, name: nameOf(u), username: u.username ?? null, updated_at: new Date().toISOString() });
}

// Who is the command aimed at: a replied-to message, a text mention, or @username of someone the bot has seen.
async function findTarget(ctx: Ctx, m: any, args: string[]) {
  const r = m.reply_to_message?.from;
  if (r && !r.is_bot) return { id: r.id, name: nameOf(r), username: r.username ?? null, rest: args };
  for (const e of m.entities ?? []) if (e.type === "text_mention" && e.user && !e.user.is_bot) {
    return { id: e.user.id, name: nameOf(e.user), username: e.user.username ?? null, rest: args.filter((a) => !a.startsWith("@")) };
  }
  const at = args.find((a) => a.startsWith("@"));
  if (at) {
    const { data } = await ctx.db.from("tg_users").select("*").ilike("username", at.slice(1)).limit(1);
    if (data?.[0]) return { id: data[0].user_id, name: data[0].name, username: data[0].username, rest: args.filter((a) => a !== at) };
    return { missing: at };
  }
  return null;
}
const say = (ctx: Ctx, chat: number, text: string, extra: Record<string, unknown> = {}) =>
  ctx.tg("sendMessage", { chat_id: chat, text: text.slice(0, 4000), disable_web_page_preview: true, parse_mode: "HTML", ...extra });

// =================== ask a classmate ===================
export async function askCommand(ctx: Ctx, m: any, args: string[]) {
  const chat = m.chat, me = m.from;
  if (chat.type === "private") return say(ctx, chat.id, "سؤال لزميلك بيكون في القروب: رد على رسالة زميلك واكتب /ask، أو اكتب /ask @اسمو، أو /ask براها لسؤال مفتوح للكل.");
  if ((await cfg(ctx.db, "peer_ask")) !== "on") return say(ctx, chat.id, "ميزة «سؤال لزميلك» مقفولة حالياً.");
  const t = await findTarget(ctx, m, args);
  if (t && "missing" in t) return say(ctx, chat.id, `ما عرفت ${esc(t.missing!)}. رد على أي رسالة ليهو واكتب /ask.`);
  if (t && t.id === me.id) return say(ctx, chat.id, "ما بتقدر تسأل نفسك 😄");
  const { count } = await ctx.db.from("tg_asks").select("id", { count: "exact", head: true }).eq("asker", me.id).gte("created_at", new Date(Date.now() - 864e5).toISOString()).neq("status", "draft").neq("status", "cancelled");
  if ((count ?? 0) >= ASKS_PER_DAY) return say(ctx, chat.id, `وصلت حد اليوم (${ASKS_PER_DAY} سؤال). بكرة تقدر تسأل تاني.`);
  await ctx.db.from("tg_asks").update({ status: "cancelled" }).eq("asker", me.id).eq("status", "draft");
  const { data: d } = await ctx.db.from("tg_asks").insert({
    chat_id: chat.id, asker: me.id, asker_name: nameOf(me), target: t?.id ?? null, target_name: t?.name ?? null, target_username: t?.username ?? null,
  }).select().single();
  const who = t ? tag(t.id, t.name, t.username) : "الكل";
  return say(ctx, chat.id, `✍️ ${tag(me.id, nameOf(me), me.username)} بيجهّز سؤال لـ ${who}. اكتب السؤال في الخاص عشان الإجابة ما تبان 👇`,
    { reply_markup: { inline_keyboard: [[{ text: "✍️ اكتب السؤال", url: `https://t.me/${QUIZ_BOT}?start=ask_${d.id}` }]] } });
}

async function draftOf(ctx: Ctx, uid: number) {
  const { data } = await ctx.db.from("tg_asks").select("*").eq("asker", uid).eq("status", "draft").order("id", { ascending: false }).limit(1);
  return data?.[0] ?? null;
}
export async function askStartPrivate(ctx: Ctx, m: any, id: number) {
  const { data: d } = await ctx.db.from("tg_asks").select("*").eq("id", id).maybeSingle();
  if (!d || d.asker !== m.from.id || d.status !== "draft") return say(ctx, m.chat.id, "الرابط ده انتهى. ابدأ من القروب بـ /ask.");
  await ctx.db.from("tg_asks").update({ step: "type" }).eq("id", id);
  return say(ctx, m.chat.id, `❓ سؤال لـ ${d.target ? esc(d.target_name) : "كل القروب (أول واحد يجاوب صح بيكسب)"}\n\nنوع السؤال؟`,
    { reply_markup: kb([[["🔘 اختيار من متعدد", `k:t:${id}:quiz`], ["✍️ إجابة مكتوبة", `k:t:${id}:text`]], [["✗ إلغاء", `k:x:${id}`]]]) });
}

// Plain private messages while a draft is open. Returns true when handled.
export async function askPrivateText(ctx: Ctx, m: any): Promise<boolean> {
  const d = await draftOf(ctx, m.from.id);
  if (!d || !["question", "options", "answer"].includes(d.step)) return false;
  const text: string = (m.text ?? "").trim(), chat = m.chat.id;
  if (d.step === "question") {
    if (text.length < 3 || text.length > 280) { await say(ctx, chat, "السؤال لازم يكون بين 3 و280 حرف."); return true; }
    await ctx.db.from("tg_asks").update({ question: text, step: d.kind === "quiz" ? "options" : "answer" }).eq("id", d.id);
    await say(ctx, chat, d.kind === "quiz"
      ? "تمام 👍 أرسل الخيارات، كل خيار في سطر (من 2 لـ6)، وحط نجمة * قدام الإجابة الصحيحة.\n\nمثلاً:\nالفولت\n*الكولوم\nالأمبير"
      : "تمام 👍 أرسل الإجابة الصحيحة (كلمة أو جملة قصيرة).\nلو زميلك كتبها بشكل مختلف شوية، إنت بتقرر صاح ولا غلط.");
    return true;
  }
  if (d.step === "options") {
    const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
    const correct = lines.findIndex((l) => l.startsWith("*"));
    const opts = lines.map((l) => l.replace(/^\*\s*/, "").slice(0, 60));
    if (lines.length < 2 || lines.length > 6 || correct < 0 || lines.filter((l) => l.startsWith("*")).length > 1) {
      await say(ctx, chat, "محتاج من 2 لـ6 خيارات، كل واحد في سطر، ونجمة * واحدة قدام الصاح."); return true;
    }
    await ctx.db.from("tg_asks").update({ options: opts, correct, step: "ready" }).eq("id", d.id);
    await preview(ctx, chat, { ...d, options: opts, correct });
    return true;
  }
  if (text.length > 120) { await say(ctx, chat, "خلي الإجابة قصيرة (لحدي 120 حرف)."); return true; }
  await ctx.db.from("tg_asks").update({ answer: text, step: "ready" }).eq("id", d.id);
  await preview(ctx, chat, { ...d, answer: text });
  return true;
}
async function preview(ctx: Ctx, chat: number, d: any) {
  const body = d.kind === "quiz" ? d.options.map((o: string, i: number) => (i === d.correct ? "✅ " : "▫️ ") + esc(o)).join("\n") : `✅ الإجابة: ${esc(d.answer)}`;
  await say(ctx, chat, `👀 مراجعة:\n\n❓ ${esc(d.question)}\n${body}\n\nبيتنشر في القروب، وقدام ${d.target ? esc(d.target_name) : "الكل"} ${ASK_MINUTES} دقايق.`,
    { reply_markup: kb([[["📤 انشر", `k:s:${d.id}`], ["✗ إلغاء", `k:x:${d.id}`]]]) });
}

async function publishAsk(ctx: Ctx, d: any) {
  const asker = tag(d.asker, d.asker_name), target = d.target ? tag(d.target, d.target_name, d.target_username) : null;
  const head = `❓ سؤال من ${asker} ${target ? "لـ " + target : "لكل القروب (أول إجابة صح بتكسب)"}:\n\n<b>${esc(d.question)}</b>\n\n⏳ ${ASK_MINUTES} دقايق`;
  const extra = d.kind === "quiz"
    ? { reply_markup: { inline_keyboard: d.options.map((o: string, i: number) => [{ text: o, callback_data: `k:a:${d.id}:${i}` }]) } }
    : {};
  const r = await say(ctx, d.chat_id, head + (d.kind === "text" ? `\n\n✍️ ${target ? target + "، رد" : "ردوا"} على الرسالة دي بالإجابة.` : ""), extra);
  if (!r.ok) return false;
  await ctx.db.from("tg_asks").update({ status: "open", message_id: r.result.message_id, expires_at: new Date(Date.now() + ASK_MINUTES * 60e3).toISOString() }).eq("id", d.id);
  return true;
}

async function closeAsk(ctx: Ctx, d: any, by: any, ok: boolean, given: string) {
  await ctx.db.from("tg_asks").update({ status: "done", result: ok, answered_by: by.id, answered_name: by.name, answer_given: given.slice(0, 200) }).eq("id", d.id);
  const right = d.kind === "quiz" ? d.options[d.correct] : d.answer;
  const who = tag(by.id, by.name, by.username);
  const line = ok ? `✅ ${who} جاوب صاح! 👏🔥` : `❌ ${who} جاوب غلط.`;
  const txt = `❓ ${esc(d.question)}\n\n${line}\nالإجابة الصحيحة: <b>${esc(right)}</b>${d.kind === "text" && !ok ? "" : ""}\n\nسؤال من ${tag(d.asker, d.asker_name)}`;
  await ctx.tg("editMessageText", { chat_id: d.chat_id, message_id: d.message_id, text: txt, parse_mode: "HTML" });
}
const expired = (d: any) => d.expires_at && new Date(d.expires_at).getTime() < Date.now();
async function expire(ctx: Ctx, d: any) {
  await ctx.db.from("tg_asks").update({ status: "expired" }).eq("id", d.id);
  const right = d.kind === "quiz" ? d.options[d.correct] : d.answer;
  await ctx.tg("editMessageText", { chat_id: d.chat_id, message_id: d.message_id, parse_mode: "HTML", text: `❓ ${esc(d.question)}\n\n⌛ انتهى الوقت. الإجابة: <b>${esc(right)}</b>` });
}

// Text answers: replies to the question message in the group.
export async function askReply(ctx: Ctx, m: any): Promise<boolean> {
  const rt = m.reply_to_message;
  if (!rt?.from?.is_bot || !m.text) return false;
  const { data: d } = await ctx.db.from("tg_asks").select("*").eq("chat_id", m.chat.id).eq("message_id", rt.message_id).eq("kind", "text").maybeSingle();
  if (!d) return false;
  const u = { id: m.from.id, name: nameOf(m.from), username: m.from.username };
  const reply = (t: string) => say(ctx, m.chat.id, t, { reply_to_message_id: m.message_id });
  if (d.status !== "open") { await reply(d.status === "judging" ? "في إجابة لسه مستنية حكم صاحب السؤال." : "السؤال ده خلص."); return true; }
  if (expired(d)) { await expire(ctx, d); return true; }
  if (u.id === d.asker) { await reply("ما بتقدر تجاوب سؤالك 😄"); return true; }
  if (d.target && u.id !== d.target) { await reply(`السؤال ده لـ ${esc(d.target_name)} بس 🙂`); return true; }
  const given = m.text.trim();
  if (textMatches(given, d.answer)) { await closeAsk(ctx, d, u, true, given); return true; }
  if (!d.target) { await reply("❌ مش هي، جرّب تاني"); return true; }
  await ctx.db.from("tg_asks").update({ status: "judging", answered_by: u.id, answered_name: u.name, answer_given: given.slice(0, 200) }).eq("id", d.id);
  await say(ctx, m.chat.id, `📝 ${tag(u.id, u.name, u.username)} جاوب: «${esc(given.slice(0, 200))}»\n${tag(d.asker, d.asker_name)}، صاح ولا غلط؟`,
    { reply_markup: kb([[["✓ صاح", `k:j:${d.id}:1`], ["✗ غلط", `k:j:${d.id}:0`]]]) });
  return true;
}

// =================== duels ===================
export async function duelCommand(ctx: Ctx, m: any, args: string[]) {
  const chat = m.chat, me = m.from;
  if (chat.type === "private") return say(ctx, chat.id, "المبارزة بتكون في القروب: رد على رسالة زميلك واكتب /duel، أو /duel @اسمو.");
  if ((await cfg(ctx.db, "duel")) !== "on") return say(ctx, chat.id, "المبارزات مقفولة حالياً.");
  const t = await findTarget(ctx, m, args);
  if (!t) return say(ctx, chat.id, "مع منو؟ رد على رسالة زميلك واكتب /duel، أو /duel @اسمو.\nوتقدر تحدد كل حاجة مرة واحدة: /duel @اسمو فيزياء 5 20ث");
  if ("missing" in t) return say(ctx, chat.id, `ما عرفت ${esc(t.missing!)}. رد على أي رسالة ليهو واكتب /duel.`);
  if (t.id === me.id) return say(ctx, chat.id, "ما بتقدر تبارز نفسك 😄");
  let total = 0, gap = 20, subject: string | null = null; const words: string[] = [];
  for (const a of t.rest) { const x = a.match(/^(\d+)\s*(s|ث)$/i); if (x) gap = Math.max(10, Math.min(120, +x[1])); else if (/^\d+$/.test(a)) total = Math.max(3, Math.min(20, +a)); else words.push(a); }
  let pick = words.length === 0;
  if (words.length) { if (/^(خليط|كل|all|mix)$/i.test(words.join(" "))) subject = null; else { subject = findSubject(words.join(" ")); if (!subject) return say(ctx, chat.id, `ما عرفت المادة «${esc(words.join(" "))}».`); } }
  const { data: d } = await ctx.db.from("tg_duels").insert({
    chat_id: chat.id, a: me.id, a_name: nameOf(me), a_username: me.username ?? null, b: t.id, b_name: t.name, b_username: t.username,
    subject, total: total || 5, gap, status: pick || !total ? "setup" : "invited",
  }).select().single();
  if (pick) return duelSubjectPicker(ctx, chat.id, d, null);
  if (!total) return duelCountPicker(ctx, chat.id, d, null);
  return invite(ctx, d, null);
}
function subjKb(id: number) {
  const keys = Object.keys(SUBJECTS); const rows: [string, string][][] = [];
  for (let i = 0; i < keys.length; i += 2) rows.push(keys.slice(i, i + 2).map((k) => [SUBJECTS[k], `v:s:${id}:${k}`] as [string, string]));
  rows.push([["🔀 خليط", `v:s:${id}:all`]], [["✗ إلغاء", `v:x:${id}`]]);
  return kb(rows);
}
async function duelSubjectPicker(ctx: Ctx, chat: number, d: any, mid: number | null) {
  const text = `⚔️ ${tag(d.a, d.a_name, d.a_username)} ضد ${tag(d.b, d.b_name, d.b_username)}\n\n${esc(d.a_name)}، اختار المادة:`;
  return mid ? ctx.tg("editMessageText", { chat_id: chat, message_id: mid, text, parse_mode: "HTML", reply_markup: subjKb(d.id) }) : say(ctx, chat, text, { reply_markup: subjKb(d.id) });
}
async function duelCountPicker(ctx: Ctx, chat: number, d: any, mid: number | null) {
  const text = `⚔️ ${tag(d.a, d.a_name, d.a_username)} ضد ${tag(d.b, d.b_name, d.b_username)}\n📚 ${d.subject ? SUBJECTS[d.subject] : "خليط"}\n\nكم سؤال؟ وكم ثانية لكل سؤال؟`;
  const row = (g: number): [string, string][] => [3, 5, 10].map((n) => [`${n} أسئلة · ${g}ث`, `v:n:${d.id}:${n}:${g}`]);
  const markup = kb([row(15), row(30), [["✗ إلغاء", `v:x:${d.id}`]]]);
  return mid ? ctx.tg("editMessageText", { chat_id: chat, message_id: mid, text, parse_mode: "HTML", reply_markup: markup }) : say(ctx, chat, text, { reply_markup: markup });
}
async function invite(ctx: Ctx, d: any, mid: number | null) {
  await ctx.db.from("tg_duels").update({ status: "invited", created_at: new Date().toISOString() }).eq("id", d.id);
  const text = `⚔️ <b>تحدي!</b>\n${tag(d.a, d.a_name, d.a_username)} بيتحدى ${tag(d.b, d.b_name, d.b_username)}\n📚 ${d.subject ? SUBJECTS[d.subject] : "خليط من كل المواد"} · ${d.total} أسئلة · ${d.gap} ثانية لكل سؤال\n\n${tag(d.b, d.b_name, d.b_username)}، قبلت التحدي؟ (قدامك ${INVITE_MINUTES} دقايق)`;
  const markup = kb([[["⚔️ قبلت", `v:ok:${d.id}`], ["🏳️ مرة تانية", `v:no:${d.id}`]]]);
  const r = mid ? await ctx.tg("editMessageText", { chat_id: d.chat_id, message_id: mid, text, parse_mode: "HTML", reply_markup: markup }) : await say(ctx, d.chat_id, text, { reply_markup: markup });
  const msgId = mid ?? r?.result?.message_id;
  if (msgId) await ctx.db.from("tg_duels").update({ message_id: msgId }).eq("id", d.id);
}

// Called by the quiz engine when a duel's questions are done.
export async function finishDuel(ctx: Ctx, run: any) {
  const { data: d } = await ctx.db.from("tg_duels").select("*").eq("id", run.duel_id).maybeSingle();
  if (!d) return;
  const { data: ans } = await ctx.db.from("tg_answers").select("user_id,correct,answered_at,tg_polls!inner(run_id,sent_at)").eq("tg_polls.run_id", run.id).in("user_id", [d.a, d.b]);
  const score = (uid: number) => {
    const rows = (ans ?? []).filter((x: any) => x.user_id === uid);
    const t = rows.reduce((s: number, x: any) => s + (new Date(x.answered_at).getTime() - new Date(x.tg_polls.sent_at).getTime()), 0);
    return { r: rows.filter((x: any) => x.correct).length, n: rows.length, t: t / 1000 };
  };
  const A = score(d.a), B = score(d.b);
  let winner: number | null = null;
  if (A.r !== B.r) winner = A.r > B.r ? d.a : d.b;
  else if (A.r > 0 && Math.abs(A.t - B.t) >= 1) winner = A.t < B.t ? d.a : d.b;
  await ctx.db.from("tg_duels").update({ status: "done", winner, a_score: A.r, b_score: B.r }).eq("id", d.id);
  const line = (id: number, name: string, u: string | null, s: { r: number; n: number; t: number }) =>
    `${winner === id ? "🏆" : "⚔️"} ${tag(id, name, u)}\n      ✅ ${iso(`${s.r} / ${run.total}`)} صاح${s.n ? `  ·  ⏱️ ${iso(Math.round(s.t))} ثانية` : "  ·  ما جاوب"}`;
  const result = winner
    ? `🎉 الفايز ${winner === d.a ? tag(d.a, d.a_name, d.a_username) : tag(d.b, d.b_name, d.b_username)} 🫡🔥${A.r === B.r ? "\n" + ital("نفس النتيجة، لكن أسرع") : ""}`
    : A.r + B.r === 0 ? "😅 ولا واحد جاوب صح. تعادل." : "🤝 تعادل كامل!";
  await say(ctx, d.chat_id, card("🏁 نهاية المبارزة", line(d.a, d.a_name, d.a_username, A), line(d.b, d.b_name, d.b_username, B), result),
    { reply_markup: kb([[["🔁 مبارزة تانية", `v:re:${d.id}`]]]) });
}

// =================== buttons ===================
export async function socialCallback(ctx: Ctx, q: any): Promise<boolean> {
  const data: string = q.data ?? "";
  if (!/^[kv]:/.test(data)) return false;
  const p = data.split(":"), uid = q.from.id, chat = q.message?.chat?.id, mid = q.message?.message_id;
  const answer = (text?: string, alert = false) => ctx.tg("answerCallbackQuery", { callback_query_id: q.id, text, show_alert: alert });
  await rememberUser(ctx, q.from);
  if (p[0] === "k") {
    const id = Number(p[2]);
    const { data: d } = await ctx.db.from("tg_asks").select("*").eq("id", id).maybeSingle();
    if (!d) { await answer("السؤال ده ما موجود."); return true; }
    if (["t", "s", "x"].includes(p[1])) {   // private draft steps
      if (d.asker !== uid || d.status !== "draft") { await answer("انتهى."); return true; }
      if (p[1] === "x") { await ctx.db.from("tg_asks").update({ status: "cancelled" }).eq("id", id); await ctx.tg("editMessageText", { chat_id: chat, message_id: mid, text: "اتلغى السؤال." }); await answer(); return true; }
      if (p[1] === "t") {
        await ctx.db.from("tg_asks").update({ kind: p[3] === "text" ? "text" : "quiz", step: "question" }).eq("id", id);
        await ctx.tg("editMessageText", { chat_id: chat, message_id: mid, text: `${p[3] === "text" ? "✍️ إجابة مكتوبة" : "🔘 اختيار من متعدد"}\n\nأرسل نص السؤال:` });
        await answer(); return true;
      }
      if (d.step !== "ready") { await answer("السؤال لسه ما كمل."); return true; }
      const ok = await publishAsk(ctx, d);
      await ctx.tg("editMessageText", { chat_id: chat, message_id: mid, text: ok ? "✅ اتنشر السؤال في القروب." : "ما قدرت أنشرو. اتأكد إن البوت لسه في القروب." });
      await answer(); return true;
    }
    if (p[1] === "a") {   // multiple-choice answer in the group
      if (d.status !== "open") { await answer("السؤال ده خلص."); return true; }
      if (expired(d)) { await expire(ctx, d); await answer("انتهى الوقت ⌛"); return true; }
      if (uid === d.asker) { await answer("ما بتقدر تجاوب سؤالك 😄", true); return true; }
      if (d.target && uid !== d.target) { await answer(`السؤال ده لـ ${d.target_name} بس 🙂`, true); return true; }
      if ((d.tried ?? []).includes(uid)) { await answer("جاوبت قبل كده.", true); return true; }
      const ok = Number(p[3]) === d.correct, u = { id: uid, name: nameOf(q.from), username: q.from.username };
      if (ok || d.target) { await closeAsk(ctx, d, u, ok, d.options[Number(p[3])] ?? ""); await answer(ok ? "✅ صاح!" : "❌ غلط"); return true; }
      await ctx.db.from("tg_asks").update({ tried: [...(d.tried ?? []), uid] }).eq("id", id);
      await answer("❌ غلط. خلي غيرك يجرب 😉", true); return true;
    }
    if (p[1] === "j") {   // asker judges a typed answer
      if (uid !== d.asker) { await answer("صاحب السؤال بس بيقرر.", true); return true; }
      if (d.status !== "judging") { await answer("اتحسم."); return true; }
      await ctx.tg("editMessageReplyMarkup", { chat_id: chat, message_id: mid, reply_markup: { inline_keyboard: [] } });
      const { data: u } = await ctx.db.from("tg_users").select("username").eq("user_id", d.answered_by).maybeSingle();
      await closeAsk(ctx, d, { id: d.answered_by, name: d.answered_name, username: u?.username }, p[3] === "1", d.answer_given ?? "");
      await answer("تمام ✓"); return true;
    }
    await answer(); return true;
  }
  // duels
  const id = Number(p[2]);
  const { data: d } = await ctx.db.from("tg_duels").select("*").eq("id", id).maybeSingle();
  if (!d) { await answer("المبارزة دي ما موجودة."); return true; }
  if (p[1] === "re") {
    if (uid !== d.a && uid !== d.b) { await answer("دي للمتبارزين بس.", true); return true; }
    const other = uid === d.a ? { id: d.b, name: d.b_name, u: d.b_username } : { id: d.a, name: d.a_name, u: d.a_username };
    const { data: nd } = await ctx.db.from("tg_duels").insert({ chat_id: d.chat_id, a: uid, a_name: nameOf(q.from), a_username: q.from.username ?? null, b: other.id, b_name: other.name, b_username: other.u, subject: d.subject, total: d.total, gap: d.gap }).select().single();
    await ctx.tg("editMessageReplyMarkup", { chat_id: chat, message_id: mid, reply_markup: { inline_keyboard: [] } });
    await invite(ctx, nd, null); await answer(); return true;
  }
  if (p[1] === "s" || p[1] === "n" || p[1] === "x") {
    if (uid !== d.a) { await answer(`${d.a_name} هو البيختار.`, true); return true; }
    if (d.status !== "setup") { await answer("اتحدد خلاص."); return true; }
    if (p[1] === "x") { await ctx.db.from("tg_duels").update({ status: "declined" }).eq("id", id); await ctx.tg("editMessageText", { chat_id: chat, message_id: mid, text: "اتلغت المبارزة." }); await answer(); return true; }
    if (p[1] === "s") { const s = p[3] === "all" ? null : p[3]; await ctx.db.from("tg_duels").update({ subject: s }).eq("id", id); await duelCountPicker(ctx, chat, { ...d, subject: s }, mid); await answer(); return true; }
    const n = Math.max(3, Math.min(20, +p[3])), g = Math.max(10, Math.min(120, +p[4]));
    await ctx.db.from("tg_duels").update({ total: n, gap: g }).eq("id", id);
    await invite(ctx, { ...d, total: n, gap: g }, mid); await answer(); return true;
  }
  if (p[1] === "ok" || p[1] === "no") {
    if (d.status !== "invited") { await answer("الدعوة دي خلصت."); return true; }
    if (p[1] === "no" && uid === d.a) { await ctx.db.from("tg_duels").update({ status: "declined" }).eq("id", id); await ctx.tg("editMessageText", { chat_id: chat, message_id: mid, text: "اتلغت المبارزة." }); await answer(); return true; }
    if (uid !== d.b) { await answer(`الدعوة دي لـ ${d.b_name} بس 🙂`, true); return true; }
    if (Date.now() - new Date(d.created_at).getTime() > INVITE_MINUTES * 60e3) {
      await ctx.db.from("tg_duels").update({ status: "expired" }).eq("id", id);
      await ctx.tg("editMessageText", { chat_id: chat, message_id: mid, text: "⌛ الدعوة انتهت. ابدأ مبارزة جديدة بـ /duel" }); await answer(); return true;
    }
    if (p[1] === "no") {
      await ctx.db.from("tg_duels").update({ status: "declined" }).eq("id", id);
      await ctx.tg("editMessageText", { chat_id: chat, message_id: mid, parse_mode: "HTML", text: `🏳️ ${tag(d.b, d.b_name, d.b_username)} قال «مرة تانية». الدعوة اتلغت.` }); await answer(); return true;
    }
    await ctx.tg("editMessageReplyMarkup", { chat_id: chat, message_id: mid, reply_markup: { inline_keyboard: [] } });
    await answer("يلا! ⚔️");
    const ok = await ctx.startRun(d.chat_id, d.a, d.subject, d.total, d.gap, "duel", { players: [d.a, d.b], duel_id: d.id });
    await ctx.db.from("tg_duels").update({ status: ok ? "running" : "invited" }).eq("id", id);
    return true;
  }
  await answer(); return true;
}
export const duelIntro = (d: any) =>
  `⚔️ <b>بدأت المبارزة!</b>\n${tag(d.a, d.a_name, d.a_username)} ضد ${tag(d.b, d.b_name, d.b_username)}\n📚 ${d.subject ? SUBJECTS[d.subject] : "خليط"} · ${d.total} أسئلة · ${d.gap}ث لكل سؤال\n\nالبيجاوب صح أكتر بيكسب، ولو تعادلوا الأسرع بيكسب. باقي القروب يقدر يجاوب للتدريب، وما بتتحسب في المبارزة.`;
export { MAX_Q };
