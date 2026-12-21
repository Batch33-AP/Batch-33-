// Free assistant: call the bot by name to search the question banks, plus auto replies the owner edits.
// deno-lint-ignore-file no-explicit-any
import { bold, card, esc, findSubject, ital, iso, kb, QUIZ_BOT, SITE, SUBJECTS } from "./common.ts";
import type { Ctx } from "./social.ts";

const NAME = "باتش";
export const norm = (s: string) => String(s ?? "").toLowerCase().replace(/[\u064B-\u0652\u0640]/g, "")
  .replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/\s+/g, " ").trim();
const words = (s: string) => norm(s).split(/[^\p{L}\p{N}_]+/u).filter(Boolean);

// The text addressed to the bot, or null when the message is not for it.
export function addressed(m: any, chatType: string, botId: number | null): string | null {
  const text: string = (m.text ?? "").trim();
  if (!text || text.startsWith("/")) return null;
  if (chatType === "private") return text.replace(/^(يا\s+)?باتش[\s،,:!]*/u, "");
  const n = norm(text);
  const call = n.match(/^(يا\s+)?باتش(?=$|[\s،,:!؟?])/u);
  if (call) return text.replace(/^(يا\s+)?باتش[\s،,:!]*/u, "");
  if (new RegExp("@" + QUIZ_BOT, "i").test(text)) return text.replace(new RegExp("@" + QUIZ_BOT, "ig"), "").trim();
  if (botId && m.reply_to_message?.from?.id === botId) return text;
  return null;
}

// ---------- auto replies ----------
type Reply = { id: number; keywords: string[]; reply: string; active: boolean; always: boolean };
let cache: { at: number; rows: Reply[] } = { at: 0, rows: [] };
async function replies(ctx: Ctx): Promise<Reply[]> {
  if (Date.now() - cache.at < 60e3) return cache.rows;
  const { data } = await ctx.db.from("tg_replies").select("id,keywords,reply,active,always").eq("active", true);
  cache = { at: Date.now(), rows: data ?? [] };
  return cache.rows;
}
export const clearReplyCache = () => { cache.at = 0; };
function matchReply(rows: Reply[], text: string, onlyAlways = false): Reply | null {
  const n = " " + words(text).join(" ") + " ";
  let best: Reply | null = null, bestLen = 0;
  for (const r of rows) {
    if (onlyAlways && !r.always) continue;
    for (const k of r.keywords) {
      const kn = words(k).join(" ");
      if (kn && n.includes(" " + kn + " ") && kn.length > bestLen) { best = r; bestLen = kn.length; }
    }
  }
  return best;
}

async function examsText(): Promise<string> {
  const r = await fetch("https://raw.githubusercontent.com/batch33-ap/batch-33/main/site-config.json?t=" + Date.now()).catch(() => null);
  const conf = r ? await r.json().catch(() => null) : null;
  const today = new Date(Date.now() + 2 * 3600e3).toISOString().slice(0, 10);
  const list = (conf?.exams?.list ?? []).filter((x: any) => x.d >= today).slice(0, 8);
  if (!list.length) return "ما في امتحانات جاية في الجدول حالياً.";
  return list.map((x: any) => {
    const parts = [x.all && x.all[1], x.it && "تقانة: " + x.it[1], x.cs && "حاسوب: " + x.cs[1]].filter(Boolean).join(" · ");
    return `• ${iso(x.d)}  ${esc(parts)}`;
  }).join("\n");
}
function summariesKb() {
  const keys = Object.keys(SUBJECTS); const rows: any[] = [];
  for (let i = 0; i < keys.length; i += 2) rows.push(keys.slice(i, i + 2).map((k) => ({ text: SUBJECTS[k], url: SITE + k + "-summary.html" })));
  return { inline_keyboard: rows };
}
async function sendReply(ctx: Ctx, m: any, r: Reply) {
  let t = esc(r.reply);
  let markup: any;
  if (t.includes("{summaries}")) { t = t.replace(/\{summaries\}/g, "").trim(); markup = summariesKb(); }
  if (t.includes("{exams}")) t = t.replace(/\{exams\}/g, await examsText());
  t = t.replace(/\{site\}/g, SITE).replace(/\{name\}/g, iso(esc(m.from?.first_name || "زول")));
  await ctx.tg("sendMessage", { chat_id: m.chat.id, text: t.slice(0, 4000), parse_mode: "HTML", disable_web_page_preview: true, reply_to_message_id: m.message_id, ...(markup ? { reply_markup: markup } : {}) });
  ctx.db.rpc("tg_reply_hit", { p_id: r.id }).then(() => {}, () => {});
}

// Group messages that were not addressed to the bot: only replies marked "always".
export async function passiveReply(ctx: Ctx, m: any): Promise<boolean> {
  const text: string = (m.text ?? "").trim();
  if (!text || text.startsWith("/") || words(text).length > 6) return false;
  const r = matchReply(await replies(ctx), text, true);
  if (!r) return false;
  await sendReply(ctx, m, r);
  return true;
}

// ---------- search ----------
function subjectIn(text: string): string | null {
  for (const w of words(text)) { const s = w.length >= 3 ? findSubject(w) : null; if (s) return s; }
  return null;
}
export async function assist(ctx: Ctx, m: any, query: string) {
  const chat = m.chat.id;
  const ask = (text: string, extra: Record<string, unknown> = {}) =>
    ctx.tg("sendMessage", { chat_id: chat, text: text.slice(0, 4000), parse_mode: "HTML", disable_web_page_preview: true, reply_to_message_id: m.message_id, ...extra });
  const q = query.trim();
  if (!q) {
    return ask(card(`👋 أهلاً ${iso(esc(m.from?.first_name || ""))}، أنا ${NAME}`,
      "اكتب اسمي وبعدو أي موضوع، وبجيب ليك أقرب الأسئلة من مواد الدفعة مع الإجابة والتفسير.",
      ital("مثلاً: باتش قانون غاوس\nباتش المكدسة stack\nباتش جدول الامتحانات")));
  }
  const rows = await replies(ctx);
  const short = words(q).length <= 4;
  const rep = matchReply(rows, q);
  if (rep && short) return sendReply(ctx, m, rep);
  const subject = subjectIn(q);
  let { data } = await ctx.db.rpc("tg_search", { p_q: q, p_subject: subject, p_limit: 3 });
  if (!data?.length && subject) ({ data } = await ctx.db.rpc("tg_search", { p_q: q, p_subject: null, p_limit: 3 }));
  if (!data?.length) {
    if (rep) return sendReply(ctx, m, rep);
    return ask(card("🔍 ما لقيت حاجة قريبة", "جرّب كلمات أوضح من المحاضرة، أو اسم الموضوع بالعربي أو الإنجليزي.", ital("مثلاً: باتش المجال الكهربائي")));
  }
  const parts = (data as any[]).map((r, i) => {
    const where = `📍 ${esc(SUBJECTS[r.subject] ?? r.subject)}${r.lecture ? ` · م${iso(r.lecture)}${r.title ? " " + esc(r.title) : ""}` : ""}`;
    const code = r.code ? "\n" + `<code>${esc(String(r.code).split("\n").slice(0, 6).join(" ⏎ ").slice(0, 200))}</code>` : "";
    return `${bold(iso(i + 1 + "."))} ${esc(r.question)}${code}\n✅ ${bold(esc(r.answer))}${r.explanation ? "\n💡 " + esc(String(r.explanation).slice(0, 220)) : ""}\n${ital(where)}`;
  });
  const top = (data as any[])[0];
  const buttons = [[{ text: "📘 ملخص " + (SUBJECTS[top.subject] ?? ""), url: SITE + top.subject + "-summary.html" }]];
  if (top.lecture) buttons.push([{ text: `📝 اختبرني في المحاضرة ${top.lecture}`, url: `https://t.me/${QUIZ_BOT}?start=lq_${top.subject}_${top.lecture}` }]);
  return ask(card(`🔍 ${esc(q.slice(0, 60))}`, ...parts), { reply_markup: { inline_keyboard: buttons } });
}

// ---------- owner panel: /replies in the private chat ----------
export async function repliesPanel(ctx: Ctx, chat: number, page = 0, editId?: number) {
  const { data } = await ctx.db.from("tg_replies").select("*").order("id");
  const all = (data ?? []) as any[];
  const per = 8, slice = all.slice(page * per, page * per + per);
  const lines = slice.map((r) => `${r.active ? "🟢" : "⚪️"}${r.always ? "📣" : ""} ${bold(iso("#" + r.id))} ${esc(r.keywords.slice(0, 3).join("، "))}  ·  ${iso(r.hits)} مرة`);
  const btns: [string, string][][] = slice.map((r) => [[`#${r.id} ${r.keywords[0]}`.slice(0, 30), `r:v:${r.id}`]]);
  const nav: [string, string][] = [];
  if (page > 0) nav.push(["⬅️ السابق", `r:p:${page - 1}`]);
  if ((page + 1) * per < all.length) nav.push(["التالي ➡️", `r:p:${page + 1}`]);
  if (nav.length) btns.push(nav);
  btns.push([["➕ رد جديد", "r:new"]]);
  const text = card("💬 الردود الجاهزة", lines.join("\n") || "ما في ردود لسه.",
    ital("🟢 شغال · ⚪️ موقوف · 📣 بيرد في القروب حتى من غير نداء\nاضغط على أي رد عشان تعدّلو أو توقفو أو تمسحو."));
  const body = { chat_id: chat, text, parse_mode: "HTML", reply_markup: kb(btns) };
  return editId ? ctx.tg("editMessageText", { ...body, message_id: editId }) : ctx.tg("sendMessage", body);
}
const HOW_ADD = "✍️ أرسل الرد الجديد بالشكل ده (سطر أول للكلمات، وبعدو الرد):\n\n/addreply كلمة، كلمة تانية، جملة\nنص الرد هنا\n\nتقدر تستخدم في الرد:\n{name} اسم الزول\n{site} رابط المنصة\n{exams} الامتحانات الجاية\n{summaries} أزرار الملخصات";
export async function addReply(ctx: Ctx, chat: number, text: string) {
  const body = text.replace(/^\/addreply(@\w+)?\s*/i, "");
  const [first, ...rest] = body.split("\n");
  const keywords = first.split(/[،,]/).map((x) => x.trim()).filter(Boolean).slice(0, 12);
  const reply = rest.join("\n").trim();
  if (!keywords.length || !reply) return ctx.tg("sendMessage", { chat_id: chat, text: HOW_ADD });
  const { data } = await ctx.db.from("tg_replies").insert({ keywords, reply: reply.slice(0, 3000) }).select().single();
  clearReplyCache();
  await ctx.tg("sendMessage", { chat_id: chat, text: `✅ اتضاف الرد #${data?.id}. جرّبو بكتابة: باتش ${keywords[0]}` });
}
export async function editReplyText(ctx: Ctx, chat: number, text: string) {
  const m = text.match(/^\/editreply(?:@\w+)?\s+#?(\d+)\s*\n([\s\S]+)$/i);
  if (!m) return ctx.tg("sendMessage", { chat_id: chat, text: "الشكل:\n/editreply 5\nالنص الجديد" });
  await ctx.db.from("tg_replies").update({ reply: m[2].trim().slice(0, 3000) }).eq("id", Number(m[1]));
  clearReplyCache();
  return ctx.tg("sendMessage", { chat_id: chat, text: `✅ اتعدّل نص الرد #${m[1]}.` });
}
export async function editReplyKeys(ctx: Ctx, chat: number, text: string) {
  const m = text.match(/^\/keys(?:@\w+)?\s+#?(\d+)\s+([\s\S]+)$/i);
  if (!m) return ctx.tg("sendMessage", { chat_id: chat, text: "الشكل:\n/keys 5 كلمة، كلمة تانية" });
  const keywords = m[2].split(/[،,\n]/).map((x) => x.trim()).filter(Boolean).slice(0, 12);
  await ctx.db.from("tg_replies").update({ keywords }).eq("id", Number(m[1]));
  clearReplyCache();
  return ctx.tg("sendMessage", { chat_id: chat, text: `✅ اتعدّلت كلمات الرد #${m[1]}.` });
}
export async function replyCallback(ctx: Ctx, q: any): Promise<boolean> {
  const data: string = q.data ?? "";
  if (!data.startsWith("r:")) return false;
  const chat = q.message?.chat?.id, mid = q.message?.message_id, p = data.split(":");
  const answer = (text?: string) => ctx.tg("answerCallbackQuery", { callback_query_id: q.id, text });
  if (p[1] === "p") { await repliesPanel(ctx, chat, Number(p[2]), mid); await answer(); return true; }
  if (p[1] === "new") { await ctx.tg("sendMessage", { chat_id: chat, text: HOW_ADD }); await answer(); return true; }
  const id = Number(p[2]);
  if (p[1] === "t" || p[1] === "a") {
    const { data: r } = await ctx.db.from("tg_replies").select("*").eq("id", id).maybeSingle();
    if (r) await ctx.db.from("tg_replies").update(p[1] === "t" ? { active: !r.active } : { always: !r.always }).eq("id", id);
    clearReplyCache();
  }
  if (p[1] === "d") { await ctx.db.from("tg_replies").delete().eq("id", id); clearReplyCache(); await repliesPanel(ctx, chat, 0, mid); await answer("اتمسح"); return true; }
  if (p[1] === "b") { await repliesPanel(ctx, chat, 0, mid); await answer(); return true; }
  const { data: r } = await ctx.db.from("tg_replies").select("*").eq("id", id).maybeSingle();
  if (!r) { await answer("الرد ده اتمسح."); return true; }
  const text = card(`💬 الرد ${iso("#" + r.id)}`, bold("الكلمات:") + "\n" + esc(r.keywords.join("، ")), bold("الرد:") + "\n" + esc(r.reply),
    `${r.active ? "🟢 شغال" : "⚪️ موقوف"}  ·  ${r.always ? "📣 بيرد حتى من غير نداء" : "🔔 بيرد بس لما ينادوني"}  ·  اتستخدم ${iso(r.hits)} مرة`,
    ital(`لتعديل النص: /editreply ${r.id} ثم النص في سطر جديد\nلتعديل الكلمات: /keys ${r.id} كلمة، كلمة`));
  await ctx.tg("editMessageText", { chat_id: chat, message_id: mid, text, parse_mode: "HTML", reply_markup: kb([
    [[r.active ? "⏸️ وقّف" : "▶️ شغّل", `r:t:${id}`], [r.always ? "🔔 بس بالنداء" : "📣 بدون نداء", `r:a:${id}`]],
    [["🗑️ امسح", `r:d:${id}`], ["↩️ رجوع", "r:b:0"]],
  ]) });
  await answer();
  return true;
}
