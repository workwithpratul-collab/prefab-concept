// The builder's side: who to call, what they designed, and how many homes the factory can still take.
import { ROOT } from "../config.js";
import { clearLeads, readLeads, saveLeads } from "../data/store.js";
import { decode, dollars } from "../domain/home.js";
import {
  ago,
  ask,
  callList,
  fit,
  homeName,
  LEVELS,
  line,
  OWN,
  PAY,
  SLOTS,
  STAGE_NAMES,
  STAGES,
  summary,
  WHEN,
  WHO,
  worth,
} from "../domain/leads.js";
import { all, el, need } from "./dom.js";
import { drawPlan, sayPlan } from "./plan.js";

/** @typedef {import("../domain/leads.js").Lead} Lead */

export function startOffice() {
  let leads = readLeads();
  const box = /** @type {HTMLDialogElement} */ (need("dialog.who"));

  /** @param {Lead} l */
  const badge = (l) => el("span", `level ${fit(l).level}`, LEVELS[fit(l).level]);
  /** @param {Lead} l @param {string} cls */
  const pic = (l, cls) => {
    const d = decode(l.design);
    const i = el("img", cls);
    i.src = `${ROOT}plan/${d.feet}-${d.clad}-day.webp`;
    i.alt = "";
    i.loading = "lazy";
    return i;
  };

  function draw() {
    const now = Date.now();
    const fresh = leads.filter((l) => l.stage === "new");
    const open = leads.filter((l) => l.stage === "new" || l.stage === "visit");
    const sum = (/** @type {Lead[]} */ x) => dollars(x.reduce((n, l) => n + worth(l), 0));
    need(".office-sum").textContent =
      `${fresh.length === 1 ? "1 new enquiry" : `${fresh.length} new enquiries`}. ` +
      `${sum(open)} of homes still to agree, ${sum(leads.filter((l) => l.stage === "permit" || l.stage === "factory"))} on the way.`;

    const calls = callList(leads);
    need(".calls").replaceChildren(
      ...calls.map((l) => {
        const li = el("li");
        const words = el("div");
        const h = el("h3");
        h.append(l.name, badge(l));
        const why = fit(l).why;
        words.append(
          h,
          el("p", "", `${homeName(l)}, ${dollars(worth(l))}. Wrote ${ago(l.at, now)}.`),
          el("p", "note", `This person ${why.slice(0, -1).join(", ")} and ${why.at(-1)}.`),
          el("p", "calls-ask", ask(l)),
        );
        const b = el("button", "fold-button small", "Open");
        b.type = "button";
        b.setAttribute("aria-label", `Open ${l.name}`);
        b.addEventListener("click", () => show(l.id));
        li.append(pic(l, "calls-pic"), words, b);
        return li;
      }),
    );
    if (!calls.length)
      need(".calls").append(el("li", "none", "Everyone has had a call. Nothing is waiting."));

    const { inside, next, free } = line(leads);
    need(".line-say").textContent = free
      ? `Room for ${free === 1 ? "one more home" : `${free} more homes`} before the next one waits.`
      : "Full. A new order starts when the next home leaves.";
    need(".slots").replaceChildren(
      ...Array.from({ length: Math.max(SLOTS, inside.length + next.length) }, (_, i) => {
        const l = inside[i] ?? next[i - inside.length];
        const li = el("li", l ? (i < inside.length ? "in" : "next") : "free");
        if (l) {
          const b = el("button");
          b.type = "button";
          b.append(
            el("strong", "", l.name.replace("Sample: ", "")),
            el("span", "", i < inside.length ? "Being built" : "Waiting for the permit"),
          );
          b.addEventListener("click", () => show(l.id));
          li.append(b);
        } else li.append(el("span", "", "Free"));
        return li;
      }),
    );

    need(".people").replaceChildren(
      ...STAGES.map((s) => {
        const mine = leads.filter((l) => l.stage === s);
        const part = el("section", "stage-group");
        const h = el("h3", "", STAGE_NAMES[s]);
        h.append(el("span", "num", String(mine.length)));
        part.append(h);
        const list = el("ul");
        for (const l of mine) {
          const li = el("li");
          const b = el("button", "person");
          b.type = "button";
          b.append(
            el("strong", "", l.name),
            el("span", "", homeName(l)),
            el("span", "num", dollars(worth(l))),
          );
          if (s === "new") b.append(badge(l));
          b.addEventListener("click", () => show(l.id));
          li.append(b);
          list.append(li);
        }
        if (!mine.length) list.append(el("li", "none", "Nobody here."));
        part.append(list);
        return part;
      }),
    );
  }

  /** @param {string} id */
  function show(id) {
    const l = leads.find((x) => x.id === id);
    if (!l) return;
    const root = need(".who-in", box);
    root.replaceChildren();
    const h = el("h2", "mid", l.name);
    h.id = "who-name";
    const x = el("button", "plain", "Close");
    x.type = "button";
    x.addEventListener("click", () => box.close());
    const top = el("div", "who-top");
    top.append(h, x);
    const art = el("div", "who-pic");
    const d = decode(l.design);
    drawPlan(d).then((c) => {
      c.setAttribute("role", "img");
      c.setAttribute("aria-label", sayPlan(d));
      art.replaceChildren(c);
    });
    const facts = el("dl", "who-facts");
    for (const [k, v] of [
      ["Home", `${homeName(l)}, ${dollars(worth(l))}`],
      ["Where", l.address],
      ["Phone", l.phone || "Not given"],
      ["Email", l.email],
      ["For", WHO[l.who]],
      ["Start", WHEN[l.when]],
      ["House", OWN[l.own]],
      ["Paying with", PAY[l.pay]],
      ["Yard", l.fits],
    ]) {
      if (!v) continue;
      const row = el("div");
      row.append(el("dt", "", String(k)), el("dd", "", v));
      facts.append(row);
    }
    const copy = el("button", "fold-button small", "Copy all of it");
    copy.type = "button";
    copy.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(summary(l));
        copy.textContent = "Copied";
      } catch {
        copy.textContent = "Copying is blocked here";
      }
    });
    const pick = el("div", "field");
    const lab = el("label", "", "Where it stands");
    lab.htmlFor = "who-stage";
    const sel = el("select");
    sel.id = "who-stage";
    for (const s of STAGES) {
      const o = el("option", "", STAGE_NAMES[s]);
      o.value = s;
      o.selected = s === l.stage;
      sel.append(o);
    }
    sel.addEventListener("change", () => {
      const stage = /** @type {import("../domain/leads.js").Stage} */ (sel.value);
      leads = leads.map((y) => (y.id === id ? { ...y, stage } : y));
      saveLeads(leads);
      draw();
    });
    pick.append(lab, sel);
    root.append(top, art, el("p", "who-ask", ask(l)), facts, pick, copy);
    box.showModal();
  }
  box.addEventListener("click", (e) => e.target === box && box.close());
  need("#reset").addEventListener("click", () => {
    clearLeads();
    leads = readLeads();
    draw();
    all("h1")[0].scrollIntoView({ block: "center" });
  });
  draw();
}
