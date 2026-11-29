// Shared helpers for the HTTP-level E2E suites. They drive the app the way a
// browser without JS would: read a page, copy a form's hidden action fields, POST.
// Run against `next start` with LEAD_BRIDGE_FAKE_AI=1 and a temp data dir (see run.mjs).

export const BASE = process.env.E2E_BASE ?? "http://127.0.0.1:3100";

// --- reading pages -----------------------------------------------------------

export const decode = (s) =>
  s
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");

export const text = async (url) => (await fetch(url)).text();

/** Absolute URL of a redirect's Location header. */
export const abs = (res) => new URL(res.headers.get("location"), BASE).toString();

/**
 * Visible text: drops the sidebar (which lists everyone) and scripts, and turns
 * tags into spaces. React separates text parts with comments, so allow
 * whitespace in checks (e.g. /2\s*명/).
 */
export const visible = (html) =>
  html
    .replace(/<aside[\s\S]*?<\/aside>/g, "")
    .replace(/<script[\s\S]*?<\/script>/g, "")
    .replace(/<[^>]+>/g, " ");

/** Attributes of one tag as an object (React's attribute order varies). */
export const attrs = (tag) =>
  Object.fromEntries([...tag.matchAll(/([\w-]+)="([^"]*)"/g)].map((m) => [m[1], decode(m[2])]));

/** All <input> tags of a page, as attribute objects. */
export const inputs = (html) => [...html.matchAll(/<input[^>]*>/g)].map((m) => attrs(m[0]));

/** A person page's property rows only (the AI summary and timeline quote memo text). */
export const profileOf = (html) => {
  const start = html.indexOf(">관계 유형<");
  const end = html.indexOf('id="follow-ups-heading"');
  return visible(html.slice(Math.max(start, 0), end > start ? end : undefined));
};

/** A person page's 할 일 section. */
export const followUpSection = (html) => {
  const start = html.indexOf('id="follow-ups-heading"');
  const end = html.indexOf('id="notes-heading"');
  return start < 0 ? "" : visible(html.slice(start, end > start ? end : undefined));
};

/** A person page's AI summary callout (between the title and the 할 일 section). */
export const summaryArea = (html) => {
  const end = html.indexOf('id="follow-ups-heading"');
  const start = html.lastIndexOf("<h1", end);
  return start < 0 || end < 0 ? "" : visible(html.slice(start, end));
};

// --- submitting forms -----------------------------------------------------------

// Forms are found by a marker string they contain: streamed HTML doesn't keep screen order.
export const PERSON_FORM = 'name="name"';
export const NOTE_FORM = 'aria-label="기록 내용"'; // text note (the audio form also has metOn)
export const AUDIO_FORM = 'name="audio"';
export const REANALYZE_FORM = 'aria-label="메모"'; // review page memo / transcript
export const REVIEW_FORM = 'name="summary"'; // review page suggestions (also the note edit form)
export const ADD_FOLLOW_UP_FORM = 'name="text"';
export const TRASH = "lucide-trash"; // the delete form on person / note pages

/**
 * Action fields for a form picked by `marker`. Without `buttonLabel` the form's
 * own action is used; with it, the formAction of the button with that label.
 */
async function formFields(url, marker, buttonLabel) {
  const html = await text(url);
  const form = html
    .split("<form")
    .slice(1)
    .map((f) => f.split("</form>")[0])
    .find((f) => f.includes(marker));
  if (!form) throw new Error(`no form containing ${marker} on ${url}`);
  const hidden = [...form.matchAll(/<input type="hidden" name="([^"]+)"(?: value="([^"]*)")?/g)].map((m) => [
    decode(m[1]),
    decode(m[2] ?? ""),
  ]);
  let ref;
  const fields = [];
  if (buttonLabel) {
    const button = [...form.matchAll(/<button([^>]*)>([\s\S]*?)<\/button>/g)].find((b) => b[2].includes(buttonLabel));
    const name = button?.[1].match(/name="(\$ACTION_REF_(\d+))"/);
    if (!name) throw new Error(`no action button "${buttonLabel}" on ${url}`);
    fields.push([decode(name[1]), ""]);
    ref = name[2];
  } else {
    // An action with no bound arguments is rendered as a single "$ACTION_ID_<id>" field.
    const byId = hidden.find(([k]) => k.startsWith("$ACTION_ID_"));
    if (byId) return [byId];
    const own = hidden.find(([k]) => k.startsWith("$ACTION_REF_"));
    if (!own) throw new Error(`form ${marker} has no action fields`);
    fields.push(own);
    ref = own[0].slice("$ACTION_REF_".length);
  }
  for (const [k, v] of hidden) {
    if (k.startsWith(`$ACTION_${ref}:`) || k === "$ACTION_KEY") fields.push([k, v]);
  }
  return fields;
}

/** Submits the form found by `marker` on `url`. Entries are [name, value] or [name, Blob, filename]. */
export async function submit(url, entries, marker, buttonLabel) {
  const fd = new FormData();
  for (const [k, v] of await formFields(url, marker, buttonLabel)) fd.append(k, v);
  for (const [k, v, filename] of entries) {
    if (v instanceof Blob) fd.append(k, v, filename);
    else fd.append(k, v);
  }
  return fetch(url, { method: "POST", body: fd, redirect: "manual" });
}

// --- common flows -----------------------------------------------------------------

export async function addPerson(name, extra = []) {
  const res = await submit(`${BASE}/people/new`, [["name", name], ...extra], PERSON_FORM);
  if (res.status !== 303) throw new Error(`creating ${name} failed (${res.status})`);
  return abs(res);
}

export const deletePerson = (personUrl) => submit(personUrl, [], TRASH);

/** Adds a text note and approves every suggestion on the review page. Returns the review URL. */
export async function addReviewedNote(personUrl, metOn, body, summary = `요약 ${metOn}`) {
  let res = await submit(personUrl, [["metOn", metOn], ["body", body]], NOTE_FORM);
  const review = abs(res);
  const entries = [["summary", summary]];
  for (const i of inputs(await text(review))) {
    if (["apply_field", "tag", "relationshipType", "apply_followup"].includes(i.name)) entries.push([i.name, i.value]);
    else if (i.name?.startsWith("value_") || i.name?.startsWith("followup_")) entries.push([i.name, i.value ?? ""]);
  }
  res = await submit(review, entries, REVIEW_FORM);
  if (res.status !== 303) throw new Error(`applying review failed (${res.status})`);
  return review;
}

// --- reporting ----------------------------------------------------------------------

/** Collects PASS/FAIL lines for one suite. */
export function suite(name) {
  const results = [];
  return {
    check(label, cond) {
      results.push({ label, ok: !!cond });
    },
    report() {
      const failed = results.filter((r) => !r.ok);
      console.log(`\n== ${name}: ${results.length - failed.length}/${results.length} passed`);
      for (const r of results) console.log(`${r.ok ? "  PASS" : "  FAIL"}  ${r.label}`);
      return failed.length === 0;
    },
  };
}
