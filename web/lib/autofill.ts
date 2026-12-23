import type { ParsedResume } from "@core/resume/parser";
import type { UserProfile } from "./user-store";
import type { Answer } from "./answers";

/**
 * One-click autofill. The user drags a bookmarklet to their bookmarks bar
 * once; on any application form (Naukri, Wellfound, Indeed, Greenhouse,
 * Lever, Ashby, Workday…) clicking it fills the empty fields from their
 * profile. If they clicked "Copy for autofill" in an apply kit first, the
 * job-specific cover letter and answers are used too (read from the
 * clipboard, only when the browser allows it).
 *
 * It never logs in, never stores passwords and never presses Submit.
 */

export interface AutofillData {
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  phone: string;
  location: string;
  city: string;
  linkedin: string;
  github: string;
  portfolio: string;
  years: string;
  notice: string;
  currentSalary: string;
  expectedSalary: string;
  workAuth: string;
  relocate: string;
  currentCompany: string;
  currentTitle: string;
  headline: string;
  coverLetter: string;
  whyCompany: string;
  aboutMe: string;
  note: string;
  pronouns: string;
}

function url(u: string): string {
  const t = u.trim();
  if (!t) return "";
  return /^https?:\/\//i.test(t) ? t : `https://${t}`;
}

/** Guess the current employer and title from the first experience line. */
function currentRole(parsed: ParsedResume | null): { company: string; title: string } {
  const exp = parsed?.sections.find((s) => s.kind === "experience");
  const first = exp?.lines.find((l) => l.trim() && !/^\s*[-•*·]/.test(l))?.trim() ?? "";
  const parts = first.split(/\s+[—–|@]\s+|\s+at\s+|,\s+/).map((p) => p.trim()).filter(Boolean);
  return { title: parts[0] ?? "", company: parts[1] ?? "" };
}

export function profileAutofillData(profile: UserProfile, email: string, parsed: ParsedResume | null): AutofillData {
  const a = profile.apply;
  const fullName = (parsed?.name || profile.name || "").trim();
  const [firstName, ...rest] = fullName.split(/\s+/);
  const location = profile.location || parsed?.location || "";
  const role = currentRole(parsed);
  const years = a.yearsExperience || (parsed?.yearsExperience ? String(Math.floor(parsed.yearsExperience)) : "");
  return {
    firstName: firstName ?? "",
    lastName: rest.join(" "),
    fullName,
    email: parsed?.email || email,
    phone: a.phone || parsed?.phone || "",
    location,
    city: location.split(",")[0]?.trim() ?? "",
    linkedin: url(a.linkedin),
    github: url(a.github),
    portfolio: url(a.portfolio),
    years,
    notice: a.noticePeriod,
    currentSalary: a.currentSalary,
    expectedSalary: a.expectedSalary,
    workAuth: a.workAuthorization,
    relocate: a.relocate === "yes" ? "Yes" : a.relocate === "no" ? "No" : "",
    currentCompany: role.company,
    currentTitle: role.title,
    headline: profile.headline,
    coverLetter: "",
    whyCompany: "",
    aboutMe: profile.bio || profile.headline,
    note: "",
    pronouns: a.pronouns,
  };
}

/** Job-specific values from an apply kit, for the clipboard hand-off. */
export function kitAutofillPayload(coverLetter: string, answers: Answer[], company = ""): string {
  const get = (id: string) => answers.find((x) => x.id === id)?.answer ?? "";
  return JSON.stringify({
    __careernorth: 1,
    at: Date.now(),
    company,
    coverLetter,
    whyCompany: get("why-company"),
    aboutMe: get("why-you"),
    note: get("cover-note"),
    expectedSalary: get("expected-ctc"),
    notice: get("notice"),
    workAuth: get("auth"),
  });
}

/**
 * The script that runs on the job site. Written as plain ES2017 so it works as a
 * bookmarklet without a build step. Rules are checked in order; the first rule
 * whose pattern matches the field's label wins.
 */
const FILLER = String.raw`
async function (base) {
  var d = Object.assign({}, base);
  try {
    if (navigator.clipboard && navigator.clipboard.readText) {
      var clip = await navigator.clipboard.readText();
      if (clip && clip.indexOf('"__careernorth"') !== -1) {
        var k = JSON.parse(clip);
        // Only use a kit copied in the last 2 hours, so an old cover letter never lands on another job.
        if (k.at && Date.now() - k.at < 7200000) {
          ["coverLetter", "whyCompany", "aboutMe", "note", "expectedSalary", "notice", "workAuth"].forEach(function (key) { if (k[key]) d[key] = k[key]; });
          d.__kitFor = k.company || "this job";
        }
      }
    }
  } catch (e) {}

  var RULES = [
    [/first.?name|given.?name|fname/i, "firstName"],
    [/last.?name|surname|family.?name|lname/i, "lastName"],
    [/preferred.?name/i, "firstName"],
    [/full.?name|^name$|your name|candidate name|^name\b/i, "fullName"],
    [/e-?mail/i, "email"],
    [/phone|mobile|contact.?number|whatsapp/i, "phone"],
    [/linked.?in/i, "linkedin"],
    [/git.?hub/i, "github"],
    [/portfolio|website|personal.?site|blog|other.?link|url/i, "portfolio"],
    [/cover.?letter|motivation/i, "coverLetter"],
    [/why .*(work|join|interest)|why (us|this company)|what interests you|why do you want/i, "whyCompany"],
    [/notice.?period|earliest.?start|start.?date|available to start|join(ing)? (date|time)/i, "notice"],
    [/current.*(ctc|salary|compensation|pay)|present.*(ctc|salary)/i, "currentSalary"],
    [/expect.*(ctc|salary|compensation|pay)|desired.*(salary|pay|compensation)|salary.?expectation/i, "expectedSalary"],
    [/authori[sz]ed|work.?permit|visa|sponsor|right to work|citizenship/i, "workAuth"],
    [/relocat/i, "relocate"],
    [/years? of (total |relevant |professional )?experience|total experience|experience \(years\)|how many years/i, "years"],
    [/current.*(company|employer|organi[sz]ation)|most recent (company|employer)|^company$/i, "currentCompany"],
    [/current.*(title|role|designation|position)|job title|designation/i, "currentTitle"],
    [/headline|professional title/i, "headline"],
    [/pronoun/i, "pronouns"],
    [/^city$|\bcity\b|current location|location|where are you based|address/i, "location"],
    [/about (yourself|you)|summary|tell us|introduce yourself|bio\b/i, "aboutMe"],
    [/anything else|additional information|comments|message to/i, "note"]
  ];

  function textOf(el) { return el ? (el.innerText || el.textContent || "").trim() : ""; }

  function labelFor(el) {
    var parts = [];
    if (el.id) {
      var lab = document.querySelector('label[for="' + (window.CSS && CSS.escape ? CSS.escape(el.id) : el.id) + '"]');
      if (lab) parts.push(textOf(lab));
    }
    var by = el.getAttribute("aria-labelledby");
    if (by) by.split(/\s+/).forEach(function (id) { parts.push(textOf(document.getElementById(id))); });
    parts.push(el.getAttribute("aria-label") || "", el.getAttribute("placeholder") || "");
    var wrap = el.closest("label");
    if (wrap) parts.push(textOf(wrap));
    if (!parts.join("").trim()) {
      var p = el.parentElement;
      for (var i = 0; i < 3 && p; i++, p = p.parentElement) {
        var t = textOf(p);
        if (t && t.length < 200) { parts.push(t); break; }
      }
    }
    parts.push(el.name || "", el.id || "", el.getAttribute("autocomplete") || "");
    return parts.join(" ").replace(/\s+/g, " ").trim();
  }

  function keyFor(el) {
    var ac = (el.getAttribute("autocomplete") || "").toLowerCase();
    if (ac === "given-name") return "firstName";
    if (ac === "family-name") return "lastName";
    if (ac === "name") return "fullName";
    if (ac === "email" || el.type === "email") return "email";
    if (ac === "tel" || el.type === "tel") return "phone";
    var label = labelFor(el);
    for (var i = 0; i < RULES.length; i++) if (RULES[i][0].test(label)) return RULES[i][1];
    return null;
  }

  function setValue(el, value) {
    var proto = el.tagName === "TEXTAREA" ? HTMLTextAreaElement.prototype : el.tagName === "SELECT" ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
    var setter = Object.getOwnPropertyDescriptor(proto, "value").set;
    setter.call(el, value);
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
    el.dispatchEvent(new Event("blur", { bubbles: true }));
  }

  function pickOption(sel, value) {
    var v = String(value).toLowerCase();
    var opts = Array.prototype.slice.call(sel.options);
    var hit = opts.find(function (o) { return o.text.trim().toLowerCase() === v; }) ||
      opts.find(function (o) { var t = o.text.trim().toLowerCase(); return t && v && (t.indexOf(v) === 0 || v.indexOf(t) === 0) && t.length > 1; });
    if (hit) { setValue(sel, hit.value); return true; }
    return false;
  }

  var filled = 0, skipped = 0;
  var fields = document.querySelectorAll("input, textarea, select");
  Array.prototype.forEach.call(fields, function (el) {
    if (el.disabled || el.readOnly) return;
    var type = (el.type || "").toLowerCase();
    if (/^(hidden|submit|button|reset|file|checkbox|radio|password|image|search|date|range|color)$/.test(type)) return;
    var r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) return;
    if (el.tagName !== "SELECT" && el.value && el.value.trim()) return;
    var key = keyFor(el);
    var value = key && d[key];
    if (!value) { if (key) skipped++; return; }
    if (el.tagName === "SELECT") {
      if (el.selectedIndex > 0) return;
      if (!pickOption(el, value)) return;
    } else {
      if (el.maxLength > 0 && value.length > el.maxLength) value = value.slice(0, el.maxLength);
      setValue(el, value);
    }
    el.style.outline = "2px solid #16a34a";
    el.style.outlineOffset = "1px";
    filled++;
  });

  var frames = document.querySelectorAll("iframe").length;
  var box = document.createElement("div");
  box.style.cssText = "position:fixed;z-index:2147483647;right:16px;bottom:16px;max-width:340px;padding:12px 14px;border-radius:10px;background:#0f172a;color:#fff;font:13px/1.45 system-ui,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.3)";
  box.textContent = "CareerNorth filled " + filled + " field" + (filled === 1 ? "" : "s") + " (outlined in green)." +
    (skipped ? " " + skipped + " need your input." : "") +
    (filled === 0 && frames ? " This form may be inside a frame: open the form on its own page and click again." : "") +
    (d.__kitFor ? " Used the cover letter and answers for " + d.__kitFor + "." : "") +
    " Attach your resume PDF, check everything, then press Submit yourself.";
  document.body.appendChild(box);
  setTimeout(function () { box.remove(); }, 9000);
}`;

/** The javascript: URL for the bookmark. Contains only the user's own application details. */
export function bookmarkletHref(data: AutofillData): string {
  const code = `(${FILLER.trim()})(${JSON.stringify(data)})`;
  return `javascript:${encodeURIComponent(code.replace(/\n\s*/g, "\n"))}`;
}
