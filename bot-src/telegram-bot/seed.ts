// Loads the question pool from the trainers in the public repo and converts the math markup to plain Unicode.
const SUP: Record<string, string> = Object.fromEntries([..."0123456789+-=()niax"].map((c, i) => [c, [..."⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁼⁽⁾ⁿⁱᵃˣ"][i]]));
const SUB: Record<string, string> = Object.fromEntries([..."0123456789+-=()aeoxijnmrkst"].map((c, i) => [c, [..."₀₁₂₃₄₅₆₇₈₉₊₋₌₍₎ₐₑₒₓᵢⱼₙₘᵣₖₛₜ"][i]]));
function grp(s: string, i: number): [string, number] {
  let d = 0;
  for (let j = i; j < s.length; j++) { if (s[j] === "{") d++; else if (s[j] === "}") { d--; if (d === 0) return [s.slice(i + 1, j), j + 1]; } }
  return [s.slice(i + 1), s.length];
}
const wrap = (x: string) => /^[\p{L}\p{N}_.|²³⁰-⁹₀-₉\u20d7√()]+$/u.test(x) ? x : "(" + x + ")";
const wrapd = (x: string) => /^[0-9.]+$/.test(x) || [...x].length <= 2 ? x : "(" + x + ")";
function math(s: string): string {
  let out = "", i = 0;
  while (i < s.length) {
    let a: string, b: string;
    if (s.startsWith("@f{", i)) { [a, i] = grp(s, i + 2); [b, i] = grp(s, i); out += wrap(math(a)) + "/" + wrapd(math(b)); }
    else if (s.startsWith("@v{", i)) { [a, i] = grp(s, i + 2); out += math(a) + "\u20d7"; }
    else if (s.startsWith("@h{", i)) { [a, i] = grp(s, i + 2); out += math(a) + "\u0302"; }
    else if (s.startsWith("@s{", i)) { [a, i] = grp(s, i + 2); out += "√" + wrap(math(a)); }
    else if ((s[i] === "^" || s[i] === "_") && i + 1 < s.length) {
      const tbl = s[i] === "^" ? SUP : SUB; let j: number;
      if (s[i + 1] === "{") [a, j] = grp(s, i + 1); else { a = s[i + 1]; j = i + 2; }
      a = math(a);
      out += [...a].length <= 4 && [...a].every((c) => tbl[c]) ? [...a].map((c) => tbl[c]).join("") : s[i] + wrap(a);
      i = j;
    } else { out += s[i]; i++; }
  }
  return out;
}
const clean = (s?: string) => (s ?? "").replace(/\$([^$]*)\$/g, (_m, x) => math(x)).replace(/[ \t]+/g, " ").trim();

export const SUBJECT_KEYS = ["python", "programming-methods", "data-structures", "linear-algebra", "statistics", "physics", "it-principles", "information-systems", "arabic", "management", "islamic-thought", "logic", "english"];

export async function loadQuestions() {
  const rows: Record<string, unknown>[] = [];
  for (const s of SUBJECT_KEYS) {
    const html = await (await fetch(`https://raw.githubusercontent.com/batch33-ap/batch-33/main/${s}-trainer.html`)).text();
    const m = html.match(/<script id="bank" type="application\/json">([\s\S]*?)<\/script>/);
    if (!m) continue;
    for (const b of JSON.parse(m[1])) {
      const qt = clean(b.question) + (b.code ? "\n\n" + String(b.code).trim() : "");
      const opts: string[] = b.options.map((o: string) => clean(o));
      let ex = clean(b.explanation);
      if (qt.length > 300 || opts.some((o) => !o || o.length > 100) || new Set(opts).size !== opts.length) continue;
      if (ex.length > 200) ex = ex.slice(0, 180).replace(/\s+\S*$/, "") + "… (التفصيل في المنصة)";
      const lm = String(b.pageOrSlide ?? "").match(/المحاضرة\s*(\d+)/);
      rows.push({ subject: s, qid: b.id, topic: b.topic ?? "", question: qt, options: opts, correct: b.correctAnswer, explanation: ex, lecture: lm ? Number(lm[1]) : null });
    }
  }
  return rows;
}

// Lecture-tagged course banks (all 13 subjects), published on a branch of the public side repo.
const CB_BASE = "https://raw.githubusercontent.com/batch33-ap/Batch-33-/claude/project-thread-veqovq/bot-banks/";
export async function loadCourseBanks() {
  const rows: Record<string, unknown>[] = [];
  const titles: Record<string, unknown>[] = [];
  for (const s of SUBJECT_KEYS) {
    const res = await fetch(CB_BASE + s + ".json");
    if (!res.ok) throw new Error(s + " " + res.status);
    const d = await res.json();
    for (const l of d.lectures ?? []) titles.push({ subject: s, lecture: l.n, title: String(l.title).slice(0, 120) });
    const seen = new Set<string>();
    for (const b of d.questions) {
      if (!b.fits_poll) continue;
      const opts: string[] = b.options.map((o: string) => String(o).trim());
      if (opts.some((o) => !o || o.length > 100) || new Set(opts).size !== opts.length) continue;
      const qid = String(b.id).replace(/^T-/, "");
      if (seen.has(qid)) continue;
      seen.add(qid);
      let ex = String(b.explanation ?? "").trim();
      if (ex.length > 200) ex = ex.slice(0, 180).replace(/\s+\S*$/, "") + "… (التفصيل في المنصة)";
      rows.push({ subject: s, qid, topic: b.topic ?? "", question: String(b.question).trim(), options: opts, correct: b.correct, explanation: ex, lecture: b.lecture ?? null, hidden: false, src: "cb" });
    }
  }
  return { rows, titles };
}
