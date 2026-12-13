/*
 * check-descriptions.mjs — проверка текстов карточки перед вставкой в Dev Console.
 *
 * Что проверяет:
 *   1. лимиты магазина: краткое описание ≤132 знака, полное ≤16 000;
 *   2. краткое описание в одну строку (переносов быть не должно);
 *   3. все 7 языков на месте, у каждого есть обе части;
 *   4. повторы значимых слов: магазин отказал 3D-загрузчику за переизбыток ключевых
 *      слов, поэтому служебные слова (the, und, les, без, non…) не считаются;
 *   5. сколько раз встречается «Instagram» — это ключевое слово легче всего перебрать.
 *
 * Запуск: node check-descriptions.mjs
 * Код возврата 0 — тексты можно вставлять в карточку.
 */

import fs from "node:fs";
import path from "node:path";

const SRC = path.join(process.cwd(), "DESCRIPTIONS.md");
if (!fs.existsSync(SRC)) {
  console.error("DESCRIPTIONS.md не найден в текущей папке");
  process.exit(1);
}

const LIMIT_SHORT = 132;
const LIMIT_LONG = 16000;
const LIMIT_REPEAT = 8;
const LIMIT_INSTA = 7;

const REQUIRED = ["English", "Русский", "Deutsch", "Français", "Italiano", "العربية", "中文（简体）"];

// Служебные слова языков: они повторяются всегда и к «ключевым словам» не относятся.
const STOP = new Set(`
the and not for you with that this are from your have but all can its into out one two
not but was were has had who what when where how which their they them than then there
und die der das sich nicht keine keinen sie ein eine einen einem einer zu mit im in von
oder aus ist sind wird werden auch als bei nach über unter kann können dass dem den des
les des une uns vous est sont au du de la le et ne pas que qui pour dans sur avec par plus
ce cette ces son sa ses ils elles leur nos vos aux ou mais si tout tous toute toutes
senza nessuna nessuno che per gli delle della dei non una uno il lo le di da in su con
tra fra anche come più questo questa questi queste sono essere ha hanno nel nella
без или все что это для как из по на с не но а то же бы ли уже ещё еще если так вот
только нужно можно есть был была были будет чтобы когда где чем это эта эти того
ولا من في على إلى أن لا ما هذا هذه ذلك التي الذي كان كانت مع عن أو ثم قد كل بين
يشير يمكن هناك بعد قبل حتى كيف لماذا لم لن هل هو هي هم نحن أنا أنت
没有 不 这个 这个 我们 可以 已经 就是 但是 因为 所以 如果 以及 或者 也 都 很 会
在 到 和 与 从 对 为 把 被 就 而 及 等 的 了 是 有 你 我 他 她 它
`.split(/\s+/).filter(Boolean));

const lines = fs.readFileSync(SRC, "utf8").split("\n");
const blocks = [];
let lang = null;
let kind = null;
let inFence = false;
let buf = [];

for (const line of lines) {
  const h2 = /^##\s+(.+?)\s*$/.exec(line);
  if (h2 && !inFence) {
    lang = h2[1].replace(/\s*—.*$/, "").trim();
    kind = null;
    continue;
  }
  const h3 = /^###\s+(.+?)\s*$/.exec(line);
  if (h3 && !inFence) {
    kind = /132/.test(h3[1]) ? "short" : "long";
    continue;
  }
  if (/^```/.test(line)) {
    if (!inFence) {
      inFence = true;
      buf = [];
    } else {
      inFence = false;
      if (lang && kind) blocks.push({ lang, kind, body: buf.join("\n") });
    }
    continue;
  }
  if (inFence) buf.push(line);
}

const byLang = new Map();
for (const b of blocks) {
  if (!byLang.has(b.lang)) byLang.set(b.lang, {});
  byLang.get(b.lang)[b.kind] = b.body;
}

const problems = [];
for (const name of REQUIRED) {
  if (!byLang.has(name)) problems.push(`нет раздела: ${name}`);
}

function topWords(s) {
  const words = (s.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) || []).filter((w) => !STOP.has(w));
  const counts = new Map();
  for (const w of words) counts.set(w, (counts.get(w) || 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

console.log("язык           краткое  запас  полное   Instagram  повторы значимых слов");
console.log("--------------------------------------------------------------------------");

for (const name of REQUIRED) {
  const pair = byLang.get(name) || {};
  const short = pair.short || "";
  const long = pair.long || "";

  if (!short) problems.push(`${name}: нет краткого описания`);
  if (!long) problems.push(`${name}: нет полного описания`);
  if (short.length > LIMIT_SHORT) problems.push(`${name}: краткое ${short.length} знаков > ${LIMIT_SHORT}`);
  if (/\n/.test(short)) problems.push(`${name}: в кратком описании перенос строки`);
  if (long.length > LIMIT_LONG) problems.push(`${name}: полное ${long.length} > ${LIMIT_LONG}`);
  if (short.length > 40) {
    // одно и то же первое слово на всех языках — нормально, но повтор в 5+ раз нам не нужен
    const first = short.split(/\s+/)[0] || "";
    if ((long.match(new RegExp(first.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi")) || []).length > 5) {
      problems.push(`${name}: первое слово краткого описания повторяется в полном больше 5 раз`);
    }
  }

  const insta = (long.match(/instagram/gi) || []).length;
  if (insta > LIMIT_INSTA) problems.push(`${name}: «Instagram» встречается ${insta} раз`);

  const top = topWords(long);
  const worst = top.length ? top[0][1] : 0;
  if (worst > LIMIT_REPEAT) {
    problems.push(`${name}: слово «${top[0][0]}» повторяется ${worst} раз — риск «избыточных ключевых слов»`);
  }

  const label = top.slice(0, 3).map(([w, c]) => `${w}×${c}`).join(" ");
  console.log(
    `${name.padEnd(13)} ${String(short.length).padStart(4)}  ${String(LIMIT_SHORT - short.length).padStart(5)}  ` +
    `${String(long.length).padStart(6)}  ${String(insta).padStart(9)}  ${label}`
  );
}

const extra = [...byLang.keys()].filter((k) => !REQUIRED.includes(k));
if (extra.length) problems.push(`лишние разделы: ${extra.join(", ")}`);

if (problems.length) {
  console.log("");
  for (const p of problems) console.log("ОШИБКА: " + p);
  console.log(`\nзамечаний: ${problems.length}`);
  process.exit(1);
}

console.log("\nлимиты соблюдены, повторов сверх нормы нет");

// С ключом --write таблица ниже переписывается в конец DESCRIPTIONS.md,
// чтобы цифры в файле были замером, а не пересказом.
if (process.argv.includes("--write")) {
  const rows = [];
  for (const name of REQUIRED) {
    const pair = byLang.get(name) || {};
    const short = pair.short || "";
    const long = pair.long || "";
    const insta = (long.match(/instagram/gi) || []).length;
    const top = topWords(long);
    const worst = top.length ? top[0][1] : 0;
    rows.push(`| ${name} | ${short.length} | ${LIMIT_SHORT - short.length} | ${long.length} | ${insta} | ${worst} |`);
  }
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const section = [
    "",
    "---",
    "",
    "## Проверка (замер)",
    "",
    "Вывод `node check-descriptions.mjs` на " + today + ". Переписывается",
    "ключом `node check-descriptions.mjs --write`, вручную не править.",
    "",
    "| Язык | Краткое, знаков | Запас до " + LIMIT_SHORT + " | Полное, знаков | «Instagram» | Макс. повтор слова |",
    "|---|---|---|---|---|---|",
    ...rows,
    "",
    "Порог повторов: " + LIMIT_REPEAT + " для значимых слов (служебные не считаются), " +
      LIMIT_INSTA + " для «Instagram».",
    ""
  ].join("\n");

  const marker = "\n## Проверка (замер)";
  const md = fs.readFileSync(SRC, "utf8");
  const cut = md.indexOf(marker);
  const head = (cut >= 0 ? md.slice(0, cut) : md).replace(/\s*---\s*$/, "");
  fs.writeFileSync(SRC, head + section, "utf8");
  console.log("таблица замера записана в DESCRIPTIONS.md");
}
