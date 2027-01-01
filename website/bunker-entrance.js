// The bunker as the website's entrance: the landing's door, the game in its frame, the Service Desk, the Mine's
// Shift Console, the Pension Office's savings book, Hydroponics' mixing tank, the Vault's treasury desk and the Reactor Room's
// controls.
//
// The page keeps the wallet and every transaction. The game (bunker/, built into website/bunker/) only says which
// service somebody asked for, and is told what to react to; the two talk by message, same origin only
// (bunker/src/site.ts is the other end).
//
// A service's screen is a new layout over the tested code in index.html: the pieces that code fills in and listens to
// (found by id) are moved into the screen while it is open and put back when it closes. Nothing here builds, prices or
// sends a transaction.
//
// Addresses: #bunker, #bunker/<room>, #bunker/<room>/<service>. A phone that drops the page while the wallet app is
// open comes back to the same room and the same screen.
(function () {
  const $ = id => document.getElementById(id);
  const make = html => { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstChild; };
  const phone = () => window.innerWidth <= 760;

  // ---------- the page round the game ----------
  const root = make(`
<div id="bunker" hidden>
  <div class="bk-load" id="bk-load">
    <div class="bk-load-in">
      <img src="assets/logo.webp" width="120" height="120" alt="">
      <p class="bk-load-t" id="bk-load-t">Going down</p>
      <p class="bk-load-s" id="bk-load-s">Doris is putting the lights on.</p>
      <p class="bk-load-s" id="bk-load-d" role="status" hidden>The bunker is slow to answer. The Service Desk is open.</p>
      <p class="bk-load-x" id="bk-load-x" hidden><a href="#home">Use the classic site</a></p>
    </div>
  </div>
  <button type="button" id="bk-desk-btn" aria-haspopup="dialog" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 17a8 8 0 0 1 16 0zM2.500 20.500h19M12 9V6M9.500 5.500h5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg><span class="long">Service Desk</span><span class="short">Desk</span></button>
  <div class="bk-away" id="bk-away" hidden></div>
  <dialog class="bk-leave" id="bk-leave" aria-labelledby="bk-leave-t">
    <b id="bk-leave-t">Leaving the bunker?</b>
    <p>The surface remains the surface.</p>
    <div><button type="button" id="bk-stay" autofocus>Stay</button><button type="button" id="bk-go">Back to the surface</button></div>
  </dialog>

  <section class="dk" id="dk" role="dialog" aria-label="Service Desk" tabindex="-1" hidden>
    <header><b>Service Desk</b><span>Every department, no walking</span><button type="button" class="bk-x" data-close aria-label="Close">Close</button></header>
    <div class="dk-wallet"><span id="dk-who">No wallet connected</span><button type="button" id="dk-connect">Connect wallet</button></div>
    <div class="dk-list" id="dk-list"></div>
    <footer><a href="#home">Use the classic site</a><a href="#">Back to the surface</a></footer>
  </section>

  <section class="mc" id="mc" role="dialog" aria-label="Shift Console" tabindex="-1" data-mode="take" hidden>
    <i class="mc-rivet a"></i><i class="mc-rivet b"></i><i class="mc-rivet c"></i><i class="mc-rivet d"></i>
    <header class="mc-top">
      <div class="mc-plate"><b>Shift Console</b><span>Mine No. 1</span></div>
      <div class="mc-jackpot" data-slot="jackpot"></div>
      <button type="button" class="bk-x" data-close aria-label="Step away from the console">Close</button>
    </header>
    <nav class="mc-keys" role="tablist" aria-label="Console">
      <button type="button" role="tab" data-mode="take"><i></i>Take a shift</button>
      <button type="button" role="tab" data-mode="sched"><i></i>Schedule</button>
      <button type="button" role="tab" data-mode="report"><i></i>Report</button>
    </nav>
    <div class="mc-screen"><div class="mc-glass" id="mc-glass">
      <div class="mc-page" data-page="take"><div data-slot="worker"></div><div data-slot="quote"></div>
        <div class="mc-emp"><span>YOUR NAME ON THE TERMINAL</span><div><b id="mc-emp-name"></b><button type="button" id="mc-emp-edit"></button></div><p id="mc-emp-say" role="status"></p><button type="button" id="mc-emp-put" hidden>Put it on the terminal</button><div data-slot="name" hidden></div></div>
        <div data-slot="message"></div><div data-slot="board"><p class="mc-wait">Reading the last five shifts…</p></div></div>
      <div class="mc-page" data-page="sched" data-slot="sched"></div>
      <div class="mc-page" data-page="report"><div data-slot="records"></div></div>
    </div></div>
    <div class="mc-side">
      <div class="mc-pay" data-slot="pay"></div>
      <div class="mc-lever" id="mc-lever"><div class="mc-slot" aria-hidden="true"><i class="mc-arm"><i class="mc-knob"></i></i></div><i class="mc-lamp" aria-hidden="true"></i><div class="mc-go" data-slot="go"></div></div>
      <div class="mc-ticket"><p class="mc-ready" id="mc-ready">Ticket printer ready.</p><div data-slot="status"></div><div data-slot="owed"></div></div>
      <div class="mc-small" data-slot="hint"></div>
    </div>
  </section>

  <section class="pb" id="pb" role="dialog" aria-label="Savings Book" tabindex="-1" hidden>
    <header class="pb-top"><div class="pb-title"><b>Savings Book</b><span>Employee Pension</span></div><div data-slot="tag"></div><div data-slot="how"></div><button type="button" class="bk-x" data-close aria-label="Close the savings book">Close</button></header>
    <div class="pb-fund"><div data-slot="total"></div><div data-slot="paid"></div><div data-slot="apr"></div></div>
    <div class="pb-book">
      <div class="pb-holder"><span>Account holder</span><b id="pb-name"></b></div>
      <div class="pb-ladder" id="pb-ladder"><span>Patience is paid</span><ol>
        <li data-x="1"><b>1x</b><small>Day 0</small></li><li data-x="1.5"><b>1.5x</b><small>Day 3</small></li><li data-x="2"><b>2x</b><small>Day 7</small></li><li data-x="2.5"><b>2.5x</b><small>Day 14</small></li><li data-x="3"><b>3x</b><small>Day 28</small></li></ol></div>
      <p class="pb-intro">Put your CAPS in the book and draw USDG from every shift worked at the mine. The longer they stay, the more they earn.</p>
      <div data-slot="connect"></div><div data-slot="me"></div>
      <div class="pb-stamp" id="pb-stamp" aria-hidden="true"></div>
    </div>
  </section>

  <section class="fh" id="fh" role="dialog" aria-label="Hazard Pay" tabindex="-1" hidden>
    <header class="fh-top"><div class="fh-title"><b>Hazard Pay</b><span>The mixing tank</span></div><div data-slot="tag"></div><div data-slot="how"></div><button type="button" class="bk-x" data-close aria-label="Close the mixing tank">Close</button></header>
    <div class="fh-lamp" aria-hidden="true"></div>
    <div class="fh-line"><div data-slot="total"></div><div data-slot="apr"></div></div>
    <div class="fh-body">
      <div class="fh-glass" id="fh-glass" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
      <div class="fh-holder"><span>Tank attendant</span><b id="fh-name"></b></div>
      <p class="fh-intro">Pour ETH and CAPS into the company pool, and draw CAPS for every second you stay on the line. Bring only ETH or USDG if you like: the tank does the mixing.</p>
      <div data-slot="connect"></div><div data-slot="me"></div>
    </div>
  </section>

  <section class="vd" id="vd" role="dialog" aria-label="The Treasury" tabindex="-1" hidden>
    <header class="vd-top"><div class="vd-title"><b>The Treasury</b><span>Everything is counted</span></div><div data-slot="tag"></div><button type="button" class="bk-x" data-close aria-label="Close the treasury desk">Close</button></header>
    <div class="vd-keys" role="tablist" aria-label="Treasury desk">
      <button type="button" role="tab" data-tab="readout">Holdings</button><button type="button" role="tab" data-tab="auctions">Auctions</button><button type="button" role="tab" data-tab="ops">Operations</button>
    </div>
    <div class="vd-body" id="vd-body">
      <div data-slot="readout"></div>
      <p class="vd-word" data-for="auctions">The company pays USDG for everything it collects. What it asks in return falls every second. Hand it over at the right moment and the USDG is yours.</p>
      <div data-slot="auctions"></div>
      <p class="vd-word" data-for="ops">The company's money moves in steps, and somebody has to set them off. Anybody may.</p>
      <div data-slot="ops"></div>
    </div>
  </section>

  <section class="rc" id="rc" role="dialog" aria-label="Reactor Controls" tabindex="-1" hidden>
    <header class="rc-top"><div class="rc-title"><b>Reactor Controls</b><span>What goes in stays in</span></div><div data-slot="tag"></div><div data-slot="how"></div><button type="button" class="bk-x" data-close aria-label="Step away from the reactor controls">Close</button></header>
    <div class="rc-pipe" aria-hidden="true"><i></i><i></i><i></i></div>
    <div class="rc-body" id="rc-body">
      <div class="rc-board">
        <div class="rc-lamp" id="rc-lamp"><i aria-hidden="true"></i><div data-slot="state"></div></div>
        <div class="rc-dials"><div data-slot="price"></div><div data-slot="left"></div><div data-slot="back"></div><div data-slot="tvl"></div></div>
        <div class="rc-small"><div data-slot="nne"></div><div data-slot="vest"></div><div data-slot="age"></div></div>
      </div>
      <div class="rc-desk"><p class="rc-word" id="rc-word">Bring USDG, or NNE with USDG, and take CAPS at a discount, released over a few days. What you bring stays in the reactor for good.</p><div data-slot="desk"></div></div>
      <div data-slot="status"></div>
    </div>
  </section>
</div>`.replace(/(\d)\.500/g, "$1.5"));
  document.body.append(root);
  const slip = make(`<div class="slip" id="slip" role="status" hidden><b id="slip-from">Message from the mine</b><p id="slip-t"></p><div><button type="button" id="slip-reset" hidden>Restart the console</button><button type="button" id="slip-ok">Understood</button></div></div>`);
  document.body.append(slip);

  // ---------- the game in its frame ----------
  let employee = "", atCreator = false;
  let frame = null, ready = false, room = null, going = null, seen = false;
  const post = m => { if (ready && frame) frame.contentWindow.postMessage({ gf: "page", ...m }, location.origin); };
  const canDraw = () => { try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch (e) { return false; } };

  function trouble(title, words, waiting) {
    $("bk-load").hidden = false; $("bk-load-t").textContent = title; $("bk-load-s").textContent = words; $("bk-load-x").hidden = !!waiting;
  }
  // The game's own files, fetched ahead: all of them while he's still on the landing, and his uniform at the same time as
  // the scripts when the frame opens first (the frame asks for those itself). Only what the first room needs: the player's
  // own uniform and what hangs on the walls, not the staff.
  const SAVE = "gfi.employee.save.v2", SHEETS = ["standard", "utility", "lab", "dress"];
  let ahead = false;
  function fetchAhead(scripts) {
    if (ahead) return; ahead = true;
    let sheet = "stride";
    try { const s = JSON.parse(localStorage.getItem(SAVE)), e = s.rows.find(r => r.id === s.activeId); if (e) sheet = "crew-" + SHEETS[e.traits.outfit]; } catch (e) { /* no employee yet */ }
    const get = url => fetch(url, { priority: "low" }).then(r => r.ok ? r.text() : "", () => "");
    if (scripts) get("bunker/index.html").then(t => { for (const m of t.matchAll(/(?:src|href)="\.\/(assets\/[^"]+)"/g)) get("bunker/" + m[1]); });
    for (const m of ["posters", "news"]) get("bunker/" + m + "/manifest.json").then(t => { for (const w of t.matchAll(/"wall":\s*"([^"]+)"/g)) get("bunker/" + w[1]); });
    get("bunker/sprites/" + sheet + ".webp");
  }
  const sparing = () => { const c = navigator.connection; return !!c && (c.saveData || /2g/.test(c.effectiveType || "")); };
  window.addEventListener("load", () => setTimeout(() => { if (document.body.dataset.view === "landing" && !sparing() && canDraw()) fetchAhead(true); }, 600));

  let slow = 0;
  function load(want) {
    if (frame) return;
    if (!canDraw()) { trouble("The lift is out of order", "This browser can't draw the bunker. Everything also works on the classic site."); return; }
    frame = document.createElement("iframe");
    frame.title = "The bunker"; frame.id = "bk-frame"; frame.allow = "autoplay; fullscreen";
    const q = new URLSearchParams(location.search);   // ?quiet, ?speed and the like reach the game
    if (want && want !== "lobby") q.set("room", want);
    const s = q.toString();
    frame.src = "bunker/index.html" + (s ? "?" + s : "");
    root.prepend(frame); fetchAhead(false);
    frame.addEventListener("load", () => {   // the employee creator is a page of its own, without rooms or services
      const creating = /\/creator(\.html)?$/.test(frame.contentWindow.location.pathname);   // (Cloudflare drops the .html)
      root.classList.toggle("creating", creating); root.classList.remove("reading"); if (creating) ready = false; atCreator = creating;
      for (const what of ["pointerup", "keydown"]) frame.contentWindow.addEventListener(what, lay, { capture: true });
    });
    tooSlow();
  }
  function tooSlow() { clearTimeout(slow); slow = setTimeout(() => { if (!ready) trouble("Still going down", "The lift is slow today. You can wait, or use the classic site."); }, 20000); }
  /** The phone took the game's graphics away: it's starting again in the same room (bunker/src/relight.ts), or has given up (`stuck`). A screen that's open stays in view. */
  function dark(stuck) {
    ready = false; room = null; root.classList.remove("reading");
    if (stuck) { clearTimeout(slow); trouble("The lights keep going out", "This device may be short of memory. Close other tabs or apps and open the bunker again, or use the classic site."); return; }
    unhurried();
    if (!open && $("dk").hidden) trouble("The lights went out", "Doris is putting them back on.", true);
    tooSlow();
  }

  // Which address means what
  const parse = () => { const p = location.hash.slice(1).split("/"); return p[0] === "bunker" ? { room: p[1] || null, service: p[2] || null } : null; };
  const address = (r, s) => "#bunker" + (r || s ? "/" + (r || "lobby") : "") + (s ? "/" + s : "");
  const put = (hash, push) => { if (location.hash !== hash) history[push ? "pushState" : "replaceState"](push ? (laid ? { gf: "in" } : null) : history.state, "", hash); };

  // Back, out of the bunker. From his first room it would put him out on the landing, or off the site, and on a phone a
  // thumb dragged in from the edge of the screen means "back". So there's a doorstep under that first room: back comes to it,
  // still in the bunker, and asks. Back once more goes. It's laid at his first tap or key, as browsers pass over a step
  // that a page added by itself.
  let laid = false;
  const step = () => (history.state && history.state.gf) || "", leaving = $("bk-leave");
  function lay() {
    if (laid || !parse() || leaving.open) return;
    laid = true;
    if (step() === "in") return;   // (the page was opened again: it's there already)
    history.replaceState({ gf: "door" }, "", location.href); history.pushState({ gf: "in" }, "", location.href);
  }
  root.addEventListener("pointerup", lay, true); root.addEventListener("keydown", lay, true);
  window.addEventListener("popstate", () => { if (seen && parse() && step() === "door" && !leaving.open) leaving.showModal(); });   // (before sync() hears of it)
  function stay() { if (leaving.open) leaving.close(); laid = true; history.pushState({ gf: "in" }, "", address(room, open)); focusGame(); }
  leaving.addEventListener("cancel", e => { e.preventDefault(); stay(); });
  leaving.addEventListener("click", e => { if (e.target === leaving || e.target.id === "bk-stay") stay(); });   // (beside it counts as staying)
  $("bk-go").addEventListener("click", () => { leaving.close(); location.replace("#"); });

  function reveal() { if (room && !$("bk-load").hidden) { $("bk-load").hidden = true; unhurried(); focusGame(); cover(); } }

  /** Make what is shown match the address. */
  function sync() {
    const at = parse();
    if (leaving.open) { if (at) return; leaving.close(); }   // he's being asked: nothing moves
    if (!at) laid = false;
    root.hidden = !at; document.documentElement.classList.toggle("in-bunker", !!at);
    document.body.toggleAttribute("data-bunker", !!at);
    if (!at) { closeDesk(); showService(null); if (seen) { post({ type: "rest", on: true }); seen = false; } return; }
    document.body.dataset.view = "bunker"; $("radio").pause();   // the bunker has its own radio
    load(at.room);
    if (!seen) { seen = true; post({ type: "rest", on: false }); }
    reveal();
    if (ready && at.room && at.room !== room) { going = at.room; post({ type: "go", room: at.room }); }
    showService(at.service && SERVICES[at.service] ? at.service : null);
  }
  window.addEventListener("hashchange", sync); window.addEventListener("popstate", sync);

  window.addEventListener("message", e => {
    if (!frame || e.origin !== location.origin || e.source !== frame.contentWindow || !e.data || e.data.gf !== "game") return;
    const m = e.data;
    if (m.type === "ready") { ready = true; clearTimeout(slow); if (open || !$("dk").hidden) cover(); }
    else if (m.type === "reading") root.classList.toggle("reading", !!m.on);
    else if (m.type === "figures") figures();
    else if (m.type === "dark") dark(!!m.stuck);
    else if (m.type === "shared") { if (atDoor) atTheDoor(false); sharedGame(); }   // (the game started again: it says so if he's still at the door)
    else if (m.type === "asking") { clearTimeout(slow); $("bk-load").hidden = true; unhurried(); }   // a question of the shared game's, with no room behind it yet
    else if (m.type === "notice") showNotice(m.notice);
    else if (m.type === "pass") signedInAs(m.wallet);
    else if (m.type === "door") doorway(!!m.on);
    else if (m.type === "employee") { employee = String(m.name || "").trim().slice(0, 30); nameplate(); readBook(); who(); }
    else if (m.type === "service") openService(m.id);
    else if (m.type === "creator") { atCreator = true; tellCreator(); }
    else if (m.type === "connect") { if (window.GFWallet) window.GFWallet.open(); }
    else if (m.type === "name-check") checkName(String(m.name));
    else if (m.type === "employee-save") keepEmployee(m.employee);
    else if (m.type === "room") {
      ready = true; atCreator = false; clearTimeout(slow); setTimeout(meet, 1200);
      const had = going; room = m.id;
      if (going === room) going = null;
      const at = parse(); if (!at) { post({ type: "rest", on: true }); return; }   // quicker than the door: sync() shows it
      const first = !$("bk-load").hidden;
      reveal();
      // (The shared game's loading screen lets him at the Service Desk: what he opened meanwhile may be in another room.)
      if (together && first && !going && at.service && SERVICES[at.service] && at.room !== room) { going = at.room; post({ type: "go", room: at.room }); return; }
      if (backTo) { const s = backTo; backTo = null; openService(s); return; }   // from the employee creator, back to the console he left
      if (!going) {
        // He walked, or went back, somewhere else: the address follows, and a console stays in its own room.
        const keep = at.service && SERVICES[at.service] && (SERVICES[at.service].room === room || had) ? at.service : null;
        put(address(room, keep)); if (!keep) showService(null);
      }
      if (navigator.userActivation && navigator.userActivation.isActive) lay();   // he has only just pressed Enter
    }
  });

  // ---------- the shared bunker, if that is what's in the frame ----------
  // The game people play never says "shared", so none of this happens there. The shared one (bunker/src/net/page.ts) gives a
  // place to somebody else when nobody is there: it can't see clicks out here, in a terminal, nor that something waits in the
  // wallet, so it is told. What it has to say about his place is shown out here, over any terminal.
  let together = false, toldAt = 0, looking = 0;
  const pending = new Set();   // requests the wallet or the chain still has to answer
  const toShared = m => { if (together && frame) frame.contentWindow.postMessage({ gf: "page", ...m }, location.origin); };
  const tellBusy = () => toShared({ type: "busy", on: pending.size > 0 || looking > 0 });
  const notice = make('<div id="bk-place" role="status" hidden><span></span><div></div></div>');
  root.append(notice);
  /** Our server may be slow to answer, or not answer at all: the Service Desk stays within reach over the loading screen (#bunker.shared), and after a while that is said. */
  let late = 0;
  function unhurried() { clearTimeout(late); $("bk-load-d").hidden = true; }
  function sharedGame() {
    root.classList.add("shared"); unhurried(); late = setTimeout(() => { $("bk-load-d").hidden = $("bk-load").hidden; }, 4000);
    if (!together) for (const what of ["pointerdown", "keydown", "touchstart"]) window.addEventListener(what, () => { if (Date.now() - toldAt > 1000) { toldAt = Date.now(); toShared({ type: "active" }); } }, { capture: true, passive: true });
    together = true; showNotice(null); tellBusy();
  }
  function showNotice(n) {
    if (!together) return;
    notice.hidden = !n; notice.classList.toggle("small", !!(n && n.small));
    notice.firstChild.textContent = n ? String(n.text) : "";
    notice.lastChild.replaceChildren(...(n ? n.buttons : []).map(({ id, text }) => { const b = document.createElement("button"); b.type = "button"; b.textContent = text; if (id === "look") { lookButton = b; b.disabled = posting; } b.addEventListener("click", () => noticePressed(id)); return b; }));
  }

  // ---------- signing in, for the shared bunker only ----------
  // One gasless signature, then this browser is known there for a week by a cookie that no script can read. The server writes the
  // text, takes it once and checks who signed (world/server/wallets.ts). The game in the frame asks for nothing of the wallet's and passes on
  // only which one this browser is signed in with. None of
  // this happens in the game people play, nor where there are made-up employees only: `pass` stays undefined.
  const SIGN = { waiting: "Please sign in your wallet. It's gasless and sends no transaction.", refused: "Nothing was signed. You can try again, or look around as a visitor.",
    late: "That request is no longer valid. Please sign in again.", unsure: "Management couldn't check your signature just now. Please try again.",
    forged: "That signature doesn't belong to this wallet. Please try again.", failed: "We couldn't confirm that. Please try again.", forgotten: "You've been forgotten. You're welcome back as a new employee." };
  const HALF = "gf-signing", PERSONNEL = "Message from Personnel", LONGEST = 10 * 60e3, CONNECT = 2 * 60e3;
  let posting = false, lookButton;
  let pass, atDoor = false, want = null, signing = 0, signed = 0, stayed = null;   // `pass`: the wallet he's signed in with, null for none
  const half = v => { try { if (v === undefined) return sessionStorage.getItem(HALF); if (v) sessionStorage.setItem(HALF, v); else sessionStorage.removeItem(HALF); } catch (e) { /* private mode */ } return null; };
  function signSays(state) {
    if (atDoor) toShared({ type: "signing", text: SIGN[state], waiting: state === "waiting" });
    else tell(SIGN[state], { from: PERSONNEL, busy: state === "waiting", kind: state === "waiting" ? "" : "bad" });
  }
  /** Over, however it went. */
  function signDone() { posting = false; if (lookButton) lookButton.disabled = false; signing = 0; pending.delete("sign"); half(null); tellBusy(); }
  const askWorld = (path, m) => fetch(path, { method: "POST", body: JSON.stringify(m || {}), signal: AbortSignal.timeout(20000) }).then(async r => ({ ok: r.ok, m: await r.json().catch(() => ({})) }), () => ({ ok: false, m: {} }));
  /** Whatever may change the cookie, one tab at a time: an answer that comes late must not undo what another tab has done since. */
  const oneTab = f => navigator.locks ? navigator.locks.request("gf-pass", f) : f();
  /** `purpose`: "in", or "forget". Without a wallet he connects one first, and it goes on from there. */
  async function sign(purpose) {
    if (signing) return;
    const w = window.GFWallet, bad = why => { signDone(); signSays(purpose === "forget" ? "failed" : why in SIGN ? why : "unsure"); };
    if (!w || !w.sign) return bad("unsure");
    if (!account) { want = { purpose, until: Date.now() + CONNECT }; w.open(); return; }
    want = null;
    if (purpose === "forget" && stranger()) { insist(); return; }   // he's here as another: it would be the wrong one
    const mine = signing = ++signed, wallet = account.toLowerCase();
    pending.add("sign"); half(purpose); tellBusy(); signSays("waiting");
    const c = await askWorld("/challenge", { wallet, for: purpose }); if (mine !== signing) return;
    if (!c.ok) return bad("unsure");
    let signature, late = false;
    try { signature = await Promise.race([w.sign(c.m.text), nap(LONGEST).then(() => { late = true; throw new Error("late"); })]); }
    catch (e) { if (mine === signing) bad(late ? "late" : "refused"); return; }
    if (mine !== signing) return;
    const r = await oneTab(async () => {
      if (mine !== signing) return;
      // From dispatch the cookie may already have changed. Finish before allowing a visitor choice.
      posting = true;
      if (lookButton) lookButton.disabled = true;
      const r = await askWorld(purpose === "in" ? "/sign-in" : "/forget", { token: c.m.token, signature });
      if (r.ok && purpose === "forget" && navigator.locks) await askWorld("/pass", { clear: true });   // (without locks it stays till its week is over: it opens nothing)
      return r;
    }); if (!r || mine !== signing) return;
    if (!r.ok) {
      bad(String(r.m.why));
      if (r.m.why === "other") {   // another tab signed in as somebody else meanwhile, or out: the desk and the game both go by that
        const p = await askWorld("/pass"), now = p.m.wallet || null;
        if (p.ok && now !== pass) { signedInAs(now); toShared({ type: now ? "entered" : "left" }); }
      }
      return;
    }
    signDone(); if (!atDoor) hush();
    if (purpose === "in") { signedInAs(wallet); toShared({ type: "entered" }); }
    else { signedInAs(null); toShared({ type: "left", text: SIGN.forgotten }); }
  }
  async function signOut() {
    const wallet = pass;
    closeDesk();
    let out;
    const r = await oneTab(async () => {
      out = await askWorld("/sign-out", { wallet });
      if (!out.ok && out.m.why !== "other") return out;
      return askWorld("/pass", navigator.locks ? { clear: true } : {});
    });
    if (!r.ok && !out.ok) { tell(SIGN.failed, { from: PERSONNEL, kind: "bad" }); return; }
    signedInAs(r.m.wallet || null);   // (signed out, but no answer after it: out it is. The game looks again as it starts)
    toShared({ type: pass ? "entered" : "left" });
  }
  function noticePressed(id) {
    if (id === "sign") { sign("in"); return; }
    if (id === "keep") { keepBox.showModal(); return; }
    if (id === "look") { if (posting) return; want = null; if (signing) signDone(); }   // whatever the wallet still answers is too late
    toShared({ type: "pressed", id });
  }
  /** What he stands in front of meanwhile, as no room is drawn yet: the vault door of the entrance. */
  let vault = null;
  function atTheDoor(on) {
    atDoor = on; root.classList.toggle("at-door", on);
    if (on && !vault) root.prepend(vault = make('<div class="bk-vault" aria-hidden="true"><div class="ld-frame"><img class="ld-cap" src="assets/logo.webp" width="640" height="640" alt=""></div><i class="ld-beacon l"></i><i class="ld-beacon r"></i><div class="ld-step"></div></div>'));
  }
  function doorway(on) {
    atTheDoor(on);
    if (!on && !root.hidden && open === null && $("dk").hidden) { trouble("Going down", "Doris is putting the lights on.", true); tooSlow(); }
  }
  function signedInAs(wallet) {
    pass = wallet; if (wallet) stayed = null;
    deskSign(); askSwitch();
    // The phone dropped this page while the wallet was asking. If the answer got through all the same, he's in.
    const was = !signing && half();
    if (was) { half(null); if (!(was === "in" && pass)) setTimeout(() => signSays(was === "in" ? "late" : "failed"), 300); }
  }

  const switchBox = make('<div class="slip" id="switch-slip" role="dialog" aria-label="Message from Personnel" hidden><b>Message from Personnel</b><p>Another wallet is connected. You\'re still here as your first employee.</p><div><button type="button" id="switch-go">Switch employee</button><button type="button" id="switch-stay">Stay</button></div></div>');
  document.body.append(switchBox);
  /** Whether the wallet that's connected isn't the one he's here with. */
  const stranger = () => !!pass && !!account && account.toLowerCase() !== pass;
  function askSwitch() { if (account && !stranger()) stayed = null; switchBox.hidden = !stranger() || stayed === account || atDoor || !!signing || root.hidden; if (!switchBox.hidden) kinds.hidden = true; }
  const insist = () => { closeDesk(); stayed = null; askSwitch(); };
  const askForget = () => { if (stranger()) insist(); else forgetBox.showModal(); };
  $("switch-go").addEventListener("click", () => { switchBox.hidden = true; sign("in"); });
  $("switch-stay").addEventListener("click", () => { stayed = account; askSwitch(); focusGame(); });

  const keepBox = make(`<dialog class="bk-leave bk-keep" id="bk-keep" aria-labelledby="bk-keep-t"><b id="bk-keep-t">What we keep</b><div class="bk-keep-text">
    <p><strong>If you sign in,</strong> the shared bunker keeps:</p>
    <ul><li>a random employee number, and your wallet address as a code</li>
      <li>how often you spoke with the staff, which of their conversations you were there for, and a list of things you did, so nothing counts twice</li>
      <li>what Doris remembers: short notes with days, and how well you get on. Never your exact words</li>
      <li>your catches: which kinds, how many, and your biggest of each</li>
      <li>your room: its number, what stands in it and where</li>
      <li>your things: the furniture you've put away, each fish you have, with its size, and your materials</li>
      <li>your recipes, and on how many days you've picked something up</li>
      <li>the last day you picked something up, and what you found that day</li>
      <li>your mushroom bed: the day you planted it</li>
      <li>your bunker account: how many CAPS are in it</li>
      <li>your sign-in on this browser, for 7 days, with one cookie</li></ul>
    <p><strong>Other employees see</strong> your character, where you walk, what you catch and when you're busy. Never your wallet, or what you say to Doris. The map shows how many people are in each room, without names. You can switch yourself off there.</p>
    <p>Your room is open to everyone, also when you're away. They see its number, what stands in it and the fish in your tanks. Only you see what you've put away, your materials, recipes, finds and mushroom bed, and what's in your bunker account.</p>
    <p>People in your room can see the bubbles you send. We don't keep them.</p>
    <p><strong>Visitors</strong> are forgotten when they leave.</p>
    <p><strong>Kept separately:</strong> the employee you saved with your wallet (name, occupation, looks) is public and belongs to the website. Anything on the blockchain stays there.</p>
    <p><strong>After "Forget me"</strong> one code stays, so an old copy can't bring you back. It says nothing about you or your wallet.</p>
    <p><strong>Backups:</strong> we keep daily copies for 7 days. "Forget me" removes you from those at once. Our host, Cloudflare, keeps its own history for 30 days. You can't come back from that either.</p>
    <p><strong>Your internet address:</strong> we use it for a short time, so one computer can't keep everybody out. We don't store it. Cloudflare sees it, as with any website.</p>
    <p><strong>Our log</strong> notes connections and faults for 7 days, without names, wallets or addresses.</p>
    <p><strong>During the trial,</strong> a second cookie remembers your invitation for 30 days.</p></div>
    <div><button type="button" class="bk-main" id="bk-keep-x" autofocus>Close</button><button type="button" id="bk-keep-f">Forget me</button></div></dialog>`);
  const forgetBox = make(`<dialog class="bk-leave" id="bk-forget" aria-labelledby="bk-forget-t"><b id="bk-forget-t">Forget me for good?</b>
    <p>Doris and the staff will no longer know you, your room, everything in your inventory, your recipes, your mushroom bed and the CAPS in your bunker account will be gone, your Angler's Handbook will be empty, and you'll be signed out. This can't be undone. The CAPS in your wallet, your pension, shifts and saved employee don't change. Your wallet will ask for one gasless signature.</p>
    <div><button type="button" id="bk-forget-y">Forget me</button><button type="button" class="bk-main" id="bk-forget-n" autofocus>Keep me</button></div></dialog>`);
  root.append(keepBox, forgetBox);
  $("bk-keep-x").addEventListener("click", () => keepBox.close());
  $("bk-keep-f").addEventListener("click", () => { keepBox.close(); askForget(); });
  $("bk-forget-n").addEventListener("click", () => forgetBox.close());
  $("bk-forget-y").addEventListener("click", () => { forgetBox.close(); closeDesk(); sign("forget"); });

  /** Its three lines at the Service Desk. Made only where people sign in. */
  function deskSign() {
    if (!$("dk-sign")) {
      const list = $("dk-emp").parentNode;
      for (const [id, go] of [["dk-sign", () => { if (pass) signOut(); else { closeDesk(); sign("in"); } }], ["dk-keep", () => keepBox.showModal()], ["dk-forget", askForget]]) {
        const b = document.createElement("button"); b.type = "button"; b.id = id; b.append(document.createElement("b"), document.createElement("small")); b.addEventListener("click", go); list.append(b);
      }
      $("dk-keep").firstChild.textContent = "What we keep"; $("dk-keep").lastChild.textContent = "And what others see";
      $("dk-forget").firstChild.textContent = "Forget me"; $("dk-forget").lastChild.textContent = "For good, with one gasless signature";
    }
    $("dk-sign").firstChild.textContent = pass ? "Sign out" : "Sign in"; $("dk-sign").lastChild.textContent = pass ? window.GFNames.short(pass) : "It's gasless and sends no transaction";
  }

  const focusGame = () => { if (frame && !open && $("dk").hidden) frame.contentWindow.focus(); };

  /** What the page has read of the company, for the shift board and the console's own little screen. */
  function figures() {
    if (LIVE.epoch == null || LIVE.pot == null) return;
    const who = LIVE.worker ? window.GFNames.label(LIVE.worker) : "VACANT";
    $("ld-worker").textContent = LIVE.worker ? who : "Vacant"; $("ld-pot").textContent = $("t-pot").textContent;
    const s = LIVE.shift, d = 10 ** (LIVE.usdgDec ?? 6), price = s ? { read: s.obs / d, init: s.init / d, start: s.start, period: s.period, linear: s.linear } : null;
    post({ type: "figures", company: { price, worker: LIVE.worker, who, since: LIVE.since || 0, epoch: LIVE.epoch, pot: LIVE.pot, retired: LIVE.retired || 0, at: Date.now() } });
  }
  window.addEventListener("company-figures", figures); window.addEventListener("names-change", figures);
  let epoch = null;
  window.addEventListener("shift-change", () => { if (epoch != null && LIVE.epoch !== epoch) post({ type: "happened", what: "shift-change" }); epoch = LIVE.epoch; });

  // ---------- a service's screen ----------
  // Where each piece of the Shift page goes on the console. `up` takes the block a piece sits in.
  const SERVICES = {
    shift: { room: "mine", el: $("mc"), pieces: [
      ["worker", "#t-worker", ".cell"], ["jackpot", "#t-jp"], ["quote", "#m-take .m-quote"], ["message", "#m-msg", ".p-amount"], ["name", "#m-name-box"],
      ["pay", "#m-take .m-pay-with"], ["go", "#m-go"], ["status", "#m-status"], ["owed", "#m-owed"], ["hint", "#m-hint"],
      ["sched", "#m-sched"], ["records", "#s-records"], ["board", "#board"]] },
    pension: { room: "pension", el: $("pb"), pieces: [
      ["tag", "#p-tag"], ["how", "#pension .howto-link"], ["total", "#p-total", ".cell"], ["paid", "#p-paid", ".cell"], ["apr", "#p-apr", ".cell"],
      ["connect", "#p-connect"], ["me", "#p-me"]] },
    farm: { room: "hydroponics", el: $("fh"), pieces: [
      ["tag", "#f-tag"], ["how", "#lpfarm .howto-link"], ["total", "#f-total", ".cell"], ["apr", "#f-apr", ".cell"],
      ["connect", "#f-connect"], ["me", "#f-me"]],
      // The farm's code only reads the chain while its tab on the classic page is picked: it counts as picked while the tank is open.
      opened() { $("lpfarm").hidden = false; window.dispatchEvent(new Event("farm-shown")); }, closed() { $("lpfarm").hidden = !$("pension").hidden; } },
    vault: { room: "vault", el: $("vd"), pieces: [["tag", "#ro-tag"], ["readout", "#v-readout"], ["auctions", "#v-auctions"], ["ops", "#v-ops"]],
      // Pressing a tab makes the page read the chain again. The Reactor has a room of its own, so its tab isn't on the desk.
      opened() { setTab(TABS.find(t => !$("v-" + t).hidden) || "readout"); }, closed() { $("fill-dlg").close(); } },
    bonds: { room: "reactor", el: $("rc"), pieces: [
      ["tag", "#r-tag"], ["how", "#v-reactor .howto-link"], ["state", "#r-state", ".cell"], ["price", "#r-price", ".cell"], ["left", "#r-left", ".cell"], ["back", "#r-back", ".cell"],
      ["tvl", "#r-tvl", ".cell"], ["nne", "#r-nne", ".cell"], ["vest", "#r-vest", ".cell"], ["age", "#r-age", ".cell"], ["desk", "#v-reactor .r-desk"], ["status", "#r-status"]],
      // The bonds' code reads the chain while its tab is up, or this screen (index.html, "here"); told now, it reads at once.
      opened() { $("rc-body").scrollTop = 0; window.dispatchEvent(new Event("reactor-shown")); } },
  };
  let open = null, borrowed = [], backTo = null;
  function borrow(s) {
    for (const [slot, sel, up] of s.pieces) {
      let node = document.querySelector(sel); if (node && up) node = node.closest(up);
      const to = s.el.querySelector('[data-slot="' + slot + '"]');
      if (!node || !to) { console.error("[bunker] missing piece", slot); continue; }
      const mark = document.createComment(slot); node.replaceWith(mark); to.append(node); borrowed.push([mark, node]);
    }
  }
  function giveBack() { for (const [mark, node] of borrowed.reverse()) mark.replaceWith(node); borrowed = []; }

  function showService(id) {
    if (id === open) return;
    if (open) { SERVICES[open].el.hidden = true; giveBack(); if (open === "shift") classicName(); if (SERVICES[open].closed) SERVICES[open].closed(); }
    open = id;
    if (id) { closeDesk(); borrow(SERVICES[id]); SERVICES[id].el.hidden = false; readMode(); nameplate(); readBook(); SERVICES[id].el.focus({ preventScroll: true }); if (SERVICES[id].opened) SERVICES[id].opened(); }
    cover(); if (!id) focusGame();
  }
  /** Open a service from the game or the Service Desk: he's taken to its room, its screen opens over it. */
  function openService(id, mode) {
    if (!SERVICES[id]) { location.hash = "#" + id; return; }   // not down here yet: the classic page
    put(address(SERVICES[id].room, id), true); sync();
    if (mode) setMode(mode);
  }
  function closeService() { if (!open) return; put(address(room || SERVICES[open].room)); showService(null); }

  /** Tell the game how much of the view a screen covers, so he stays in sight beside it. */
  function cover() {
    const el = open ? SERVICES[open].el : $("dk").hidden ? null : $("dk");
    $("bk-away").hidden = !el; root.classList.toggle("busy", !!el);
    if (!el) { post({ type: "panel", open: false }); return; }
    const r = { w: el.offsetWidth, h: el.offsetHeight };
    post({ type: "panel", open: true, service: open, right: phone() ? 0 : r.w + 24, bottom: phone() ? r.h : 0 });
  }
  window.addEventListener("resize", () => { if (open || !$("dk").hidden) cover(); });
  root.addEventListener("click", e => {
    if (e.target.id === "bk-away" || e.target.closest("[data-close]")) { if (!$("dk").hidden) closeDesk(); else closeService(); }
  });
  document.addEventListener("keydown", e => {
    if (e.key !== "Escape" || root.hidden || document.querySelector("dialog[open], w3m-modal.open")) return;
    if (!$("dk").hidden) closeDesk(); else closeService();
  });

  // ---------- the Shift Console ----------
  // The three keys press the page's own tabs, so its code knows what is showing; the console follows what they show.
  const mc = $("mc"), KEYS = { take: ["s-tab-shift", "m-tab-take"], sched: ["s-tab-shift", "m-tab-sched"], report: ["s-tab-records"] };
  function setMode(m) { KEYS[m].forEach(id => $(id).click()); readMode(); $("mc-glass").scrollTop = 0; }
  function readMode() {
    const m = !$("s-records").hidden ? "report" : !$("m-sched").hidden ? "sched" : "take";
    if (mc.dataset.mode !== m) mc.dataset.mode = m;
    mc.querySelectorAll(".mc-keys button").forEach(b => b.setAttribute("aria-selected", b.dataset.mode === m));
  }
  mc.querySelectorAll(".mc-keys button").forEach(b => b.addEventListener("click", () => setMode(b.dataset.mode)));

  // The lever is the page's own button; it stays down while the wallet is being asked, and the lamp shows how it went.
  const lever = $("mc-lever");
  function readLever() {
    const said = $("m-status").textContent, asking = /confirm in your wallet/i.test(said) && $("m-go").disabled;
    lever.classList.toggle("down", asking); lever.classList.toggle("off", $("m-go").disabled && !asking);
    lever.dataset.lamp = asking ? "wait" : /^> (Welcome|Your pay)/.test(said) ? "good" : said ? "stop" : "";
    $("mc-ready").hidden = !!said;
  }
  const watch = new MutationObserver(readLever);
  watch.observe($("m-go"), { attributes: true, attributeFilter: ["disabled"], childList: true, characterData: true, subtree: true });
  watch.observe($("m-status"), { childList: true, characterData: true, subtree: true });
  readLever();
  window.addEventListener("shift-taken", () => { if (/^> Welcome/.test($("m-status").textContent)) post({ type: "happened", what: "shift-taken" }); });

  // ---------- the savings book ----------
  // The page's pension code fills in every figure; the book adds whose it is, and marks the seniority he has reached.
  function readBook() {
    const name = employee || onChain() || (account ? window.GFNames.short(account) : "Not identified yet");
    for (const id of ["pb-name", "fh-name"]) if ($(id).textContent !== name) $(id).textContent = name;
    const has = account ? parseFloat($("p-mult").textContent) || 0 : 0;
    $("pb-ladder").querySelectorAll("li").forEach(li => { const x = +li.dataset.x; li.classList.toggle("done", x <= has); li.toggleAttribute("aria-current", x === has); });
  }
  new MutationObserver(readBook).observe($("p-mult"), { childList: true, characterData: true, subtree: true });
  const STAMPS = { "pension-stake": "Paid in", "pension-claim": "Paid out", "pension-withdraw": "Withdrawn" };
  let stampOff = 0;
  /** Something went through at the counter: the room hears of it, and the book is stamped. */
  function stampBook(what) {
    post({ type: "happened", what });
    const s = $("pb-stamp"); s.textContent = STAMPS[what]; s.classList.remove("on"); void s.offsetWidth; s.classList.add("on");
    clearTimeout(stampOff); stampOff = setTimeout(() => s.classList.remove("on"), 5000);
  }

  // ---------- the mixing tank ----------
  // The page's farm code fills in every figure; the tank stands higher once he has LP in it, and boils up when something goes through.
  new MutationObserver(() => $("fh-glass").classList.toggle("in", /[1-9]/.test($("f-staked").textContent))).observe($("f-staked"), { childList: true, characterData: true, subtree: true });
  let boilOff = 0;
  function boil(what) {
    post({ type: "happened", what });
    const g = $("fh-glass"); g.classList.add("boil"); clearTimeout(boilOff); boilOff = setTimeout(() => g.classList.remove("boil"), 4000);
  }

  // ---------- the treasury desk ----------
  // Its three keys press the page's own tabs; the page's vault code does the rest, the fill panel included.
  const TABS = ["readout", "auctions", "ops"], vd = $("vd");
  function setTab(t) { $("v-tab-" + t).click(); vd.dataset.tab = t; vd.querySelectorAll(".vd-keys button").forEach(b => b.setAttribute("aria-selected", b.dataset.tab === t)); $("vd-body").scrollTop = 0; }
  vd.querySelectorAll(".vd-keys button").forEach(b => b.addEventListener("click", () => setTab(b.dataset.tab)));
  const counted = what => post({ type: "happened", what });

  // ---------- the reactor controls ----------
  // The page's bonds code fills in every figure; the lamp follows what it says of the reactor, and the lights go up when something goes through.
  const readLamp = () => { $("rc-lamp").dataset.on = /online/i.test($("r-state").textContent) ? "yes" : /offline/i.test($("r-state").textContent) ? "no" : ""; };
  new MutationObserver(readLamp).observe($("r-state"), { childList: true, characterData: true, subtree: true }); readLamp();
  let surgeOff = 0;
  function surge(what) {
    post({ type: "happened", what });
    const s = $("rc"); s.classList.add("surge"); clearTimeout(surgeOff); surgeOff = setTimeout(() => s.classList.remove("surge"), 5000);
  }

  // Who keeps a record on the chain of what each address did there, and where.
  const COUNTERS = {
    pension: { at: LIVE.pension, from: "Message from the Pension Office", done: stampBook },
    farm: { at: LIVE.farm && LIVE.farm.farm, from: "Message from Hydroponics", done: boil },
    vault: { from: "Message from the Treasury", done: counted },
    bonds: { from: "Message from the Reactor Room", done: surge },
  };
  const counter = kind => COUNTERS[String(kind || "").split("-")[0]];

  // ---------- his name ----------
  // The name on the terminal is his employee's, from the creator (the game says who he is). Others only see it once it is
  // saved on the chain, one confirmation in the wallet: the page's own name form does that, filled in and pressed from here.
  let account = null;
  const onChain = () => account ? window.GFNames.get(account) : "";
  function typeName(v) { const i = $("m-name"); if (i.value !== v) { i.value = v; i.dispatchEvent(new Event("input")); } }
  /** The Shift page shows the form itself: leave it as it was found. */
  function classicName() { if (account) typeName(onChain()); }
  function nameplate() {
    if (open !== "shift") return;
    const old = onChain(), note = $("m-name-note").textContent, put = $("mc-emp-put"), same = employee && employee === old;
    const show = (id, t) => { if ($(id).textContent !== t) $(id).textContent = t; };
    if (employee && account && !same) typeName(employee);
    const can = !!employee && !!account && !same && !$("m-name-save").disabled;
    show("mc-emp-name", employee || old || "No employee yet"); show("mc-emp-edit", employee ? "Change" : "Create your employee");
    show("mc-emp-say", !employee ? (old ? "Create your employee to change it." : "Your employee's name goes on the terminal.")
      : !account ? "Connect your wallet to put it on the terminal." : same ? "Other workers see this name."
      : note === "Taken" ? "Another worker has this name. Give your employee a different one."
      : /^Letters/.test(note) ? "The terminal only takes letters, digits, spaces, - _ and . (up to 20)."
      : note === "Available" ? (old ? "The terminal still says " + old + "." : "Other workers see your wallet address for now.") : note);
    put.hidden = !can;
  }
  setInterval(nameplate, 1000);
  new MutationObserver(nameplate).observe($("m-name-note"), { childList: true, characterData: true, subtree: true });
  window.addEventListener("names-change", () => { nameplate(); readBook(); who(); tellCreator(); });
  $("mc-emp-put").addEventListener("click", () => $("m-name-save").click());
  $("mc-emp-edit").addEventListener("click", () => openCreator());
  /** The employee creator, in the game's frame. Afterwards he's back where he was. */
  function openCreator() {
    if (!frame || !ready) return;
    backTo = open; closeDesk(); closeService(); frame.contentWindow.location.href = "bunker/creator.html";
  }

  // ---------- his employee, kept with his wallet ----------
  // The browser's copy is the quick one; the wallet's (one per wallet, _worker.js) comes back on any device. Saving in the
  // creator asks the wallet twice at most: a free signature over the employee, then the transaction that reserves the name.
  // Neither copy replaces a different one unasked.
  const TRAITS = ["face", "skin", "hair", "colour", "eyes", "eyeColour", "brow", "nose", "age", "facial", "glasses", "hat", "build", "height", "outfit", "fabric", "trim", "boots", "walk", "idle", "mood"];
  const employeeText = (wallet, e) => ["Glowing Futures Inc. (glowingfutures.xyz)", "Keep my employee with this wallet. This is free and sends no transaction.", "",
    "Wallet: " + wallet, "Name: " + e.name, "Occupation: " + e.job, "Looks: " + TRAITS.map(k => e.traits[k]).join("-"), "Employee: " + e.id, "Saved: " + new Date(e.at).toISOString()].join("\n");
  const alike = (a, b) => a.name === b.name && a.job === b.job && TRAITS.every(k => a.traits[k] === b.traits[k]);
  const nap = ms => new Promise(ok => setTimeout(ok, ms));
  const memo = { get(k) { try { return JSON.parse(localStorage.getItem(k) || "{}") || {}; } catch (e) { return {}; } }, set(k, a, v) { try { localStorage.setItem(k, JSON.stringify({ ...memo.get(k), [a]: v })); } catch (e) { /* private mode */ } } };
  const SEEN = "gf-kept-seen-v1", LEFT = "gf-kept-left-v1";   // per wallet: the last kept save this browser knows; the pair he chose to leave as it is
  function mine() {
    try { const s = JSON.parse(localStorage.getItem(SAVE)), e = s.rows.find(r => r.id === s.activeId); return e && e.traits && typeof e.name === "string" ? e : null; } catch (e) { return null; }
  }
  // What this wallet keeps: undefined while it isn't known (or can't be), null for nothing.
  let kept, skew = 0, reading = Promise.resolve();
  function readKept(a) {
    kept = undefined; if (!a) return;
    reading = fetch("/employee?wallet=" + a, { cache: "no-store" }).then(r => r.ok ? r.json() : null).then(j => {
      if (a !== account || !j || !("employee" in j)) return;
      kept = j.employee; skew = j.now - Date.now(); who(); meet();
    }).catch(() => {});
  }
  const toCreator = m => { if (atCreator && frame) frame.contentWindow.postMessage({ gf: "page", ...m }, location.origin); };
  const tellCreator = () => toCreator({ type: "wallet", wallet: account ? { address: account, short: window.GFNames.short(account), name: onChain() } : null });

  /** Whether a name is free, from the page's own name form: ok, mine, taken, bad or unknown. */
  let asking = 0;
  async function nameState(v) {
    const turn = ++asking, until = Date.now() + 15000, note = $("m-name-note");
    while (Date.now() < until) {
      if (turn !== asking || !account) return null;
      typeName(v);   // (again if the form has just been filled with the name on the chain)
      const t = note.textContent;
      if (t === "Your name" || v === onChain()) return "mine";
      if (t === "Available") return "ok"; if (t === "Taken") return "taken"; if (/^Letters/.test(t)) return "bad"; if (/^No answer/.test(t)) return "unknown";
      if (/^(Cancelled|Not saved|Saved|Cleared)/.test(t)) $("m-name").dispatchEvent(new Event("input"));   // what became of the last try: ask again
      await nap(120);
    }
    return "unknown";
  }
  let keeping = false;
  async function checkName(name) { if (keeping) return; const state = await nameState(name); if (state) toCreator({ type: "name", name, state }); }

  let saving = 0;
  async function keepEmployee(e) { keeping = true; try { await keep(e); } finally { keeping = false; } }
  async function keep(e) {
    const turn = ++saving, a = account, w = window.GFWallet, now = () => turn === saving && a === account;
    const step = words => { if (now()) toCreator({ type: "saving", words }); };
    // He may have gone into the bunker meanwhile: then only bad news is worth a slip.
    const done = (ok, words) => { if (turn !== saving) return; who(); if (atCreator) toCreator({ type: "saved", ok, words }); else if (!ok) tell(words, { kind: "bad" }); };
    if (!a || !w) return done(false, "Saved on this browser only. Connect your wallet to reserve the name.");
    step("Checking the name\u2026");
    const name = await nameState(e.name); await reading;
    if (!now() || !name) return done(false, "Saved on this browser only. The wallet changed meanwhile. Save again to use this one.");
    if (name === "taken") return done(false, "Another worker has this name. Your employee is saved on this browser: give them a different name to reserve it.");
    const reserve = name === "ok"; let said = "";
    if (kept === undefined || !w.sign) said = " They couldn't be kept with your wallet just now. Save again later.";
    else if (!kept || !alike(kept, e)) {
      if (kept && memo.get(SEEN)[a] !== kept.at && !confirm("Your wallet already keeps " + kept.name + ", saved on " + new Date(kept.at).toLocaleDateString() + ".\n\nReplace them with " + e.name + "?"))
        return done(false, "Your wallet still keeps " + kept.name + ". " + e.name + " is saved on this browser only.");
      step((reserve ? "Step 1 of 2: sign" : "Sign") + " in your wallet. It's free, and keeps your employee with it.");
      const save = { id: e.id, name: e.name, job: e.job, traits: Object.fromEntries(TRAITS.map(k => [k, e.traits[k]])), at: Math.max(Math.round(Date.now() + skew), kept ? kept.at + 1 : 0) };
      let signature;
      try { signature = await w.sign(employeeText(a.toLowerCase(), save)); }
      catch (err) { return done(false, "Saved on this browser only. Nothing was signed, so your wallet doesn't keep this employee yet" + (reserve ? " and the name isn't reserved." : ".")); }
      const r = await fetch("/employee", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ wallet: a.toLowerCase(), employee: save, signature }) }).catch(() => null);
      if (r && r.ok) { if (a === account) kept = save; memo.set(SEEN, a, save.at); }
      else if (r && r.status === 409) { readKept(a); return done(false, "Another device saved a newer employee with this wallet. Yours is saved on this browser. Save again to choose."); }
      else said = " They couldn't be kept with your wallet just now. Save again later.";
      if (!now()) return done(false, "Saved on this browser only. The wallet changed meanwhile.");
    }
    if (reserve) {
      step((said ? "Confirm" : "Last step: confirm") + " the name in your wallet. There's a small network fee.");
      if (await nameState(e.name) === "ok" && now()) {
        const note = $("m-name-note"); $("m-name-save").click();
        while (turn === saving && /^(Confirm|Available)/.test(note.textContent)) await nap(200);
        if (onChain() !== e.name) return done(false, (/^Taken/.test(note.textContent) ? "Another worker was quicker and has this name now." : /^Cancelled/.test(note.textContent) ? "The name isn't reserved: the wallet cancelled it." : "The name couldn't be reserved.")
          + (said ? " Your employee is saved on this browser." : " Your employee is saved."));
      } else return done(false, "The name couldn't be reserved just now." + (said || " Your employee is saved."));
    }
    // (Settled for good: the pair he may have left apart is one again.)
    done(!said, (name === "unknown" ? "Saved. The chain didn't answer, so the name couldn't be reserved. Save again later."
      : name === "bad" ? "Saved. This name can't go on the terminal, so it isn't reserved." : "Saved. " + e.name + " is on file.") + said);
  }

  /** A wallet that keeps an employee, and a browser with none or another one. */
  const kinds = make('<div class="slip" id="who-slip" role="dialog" aria-label="Message from Personnel" hidden><b>Message from Personnel</b><p id="who-t"></p><div><button type="button" id="who-here"></button><button type="button" id="who-kept"></button></div></div>');
  document.body.append(kinds);
  let returned = 0;
  function meet() {
    if (!kinds.hidden) kinds.hidden = true;
    askSwitch(); if (stranger()) return;   // (first which employee he is, then how they look)
    if (!kept || !ready || atCreator || root.hidden || !room || !slip.hidden || !frame) return;
    const here = mine(), a = account, theirs = kept, back = () => { memo.set(SEEN, a, theirs.at); returned = theirs.at; ready = false; frame.contentWindow.postMessage({ gf: "page", type: "employee-back", employee: { version: 1, ...theirs } }, location.origin); };
    if (here && alike(here, theirs)) { memo.set(SEEN, a, theirs.at); return; }
    if (!here && !employee) { if (returned !== theirs.at) { back(); tell("Welcome back. Your wallet kept " + theirs.name + " for you.", { kind: "good" }); } return; }
    const pair = theirs.at + "|" + (here ? [here.id, here.name, here.job, ...TRAITS.map(k => here.traits[k])].join() : employee);
    if (memo.get(LEFT)[a] === pair || returned === theirs.at) return;
    const mineName = here ? here.name : employee;
    $("who-t").textContent = "Your wallet keeps " + theirs.name + ", saved on " + new Date(theirs.at).toLocaleDateString() + ". This browser has " + (mineName === theirs.name ? "a different version of them" : mineName) + ". A wallet keeps one employee. Who is coming to work?";
    $("who-here").textContent = mineName === theirs.name ? "This browser's" : mineName; $("who-kept").textContent = mineName === theirs.name ? "My wallet's" : theirs.name;
    $("who-here").onclick = () => { kinds.hidden = true; memo.set(LEFT, a, pair); if (here) { memo.set(SEEN, a, theirs.at); keepEmployee(here); } };
    $("who-kept").onclick = () => { kinds.hidden = true; back(); };
    kinds.hidden = false;
  }

  // ---------- the Service Desk ----------
  const old = (label, note, href) => ({ label, note, href, old: true });
  const DESK = [
    ["You", [{ label: "Your employee", note: "Create one", id: "dk-emp", go: () => openCreator() }]],
    ["Mine", [{ label: "Shift Console", note: "Take or schedule a shift, jackpot, your name, records", go: () => openService("shift", "take") }]],
    ["Pension Office", [{ label: "Employee Pension", note: "Your savings book: stake, claim, withdraw", go: () => openService("pension") }]],
    ["Hydroponics", [{ label: "Hazard Pay", note: "The mixing tank: zap in, stake LP, claim, withdraw", go: () => openService("farm") }]],
    ["Vault", [{ label: "The Treasury", note: "The treasury desk: holdings, auctions, operations", go: () => openService("vault") }]],
    ["Reactor Room", [{ label: "Reactor bonds", note: "The reactor controls: bond, redeem, your notes", go: () => openService("bonds") }]],
    ["Lobby", [{ label: "Discord", note: "The other break room", href: "https://discord.gg/d4H5AxTJT7", out: true },
      { label: "Break room", note: "On Telegram", href: "https://t.me/GlowingFuturesBreakRoom", out: true },
      { label: "X", note: "@GlowingFutures", href: "https://x.com/GlowingFutures", out: true },
      { label: "CAPS contract address", note: "Copy it", id: "dk-ca", go: () => { $("ca-addr").click(); $("dk-ca").querySelector("small").textContent = "Copied"; } },
      old("Prospectus", "The company, its accounts and its plans", "#company"), old("Public information films", "Three on file", "#home"),
      { label: "Company Bulletin", note: "Opens in a new tab", href: "/bulletin", out: true }, { label: "Whitepaper", note: "Opens in a new tab", href: "/whitepaper", out: true }]],
  ];
  for (const [name, items] of DESK) {
    const g = document.createElement("section"), h = document.createElement("h3"), ul = document.createElement("div");
    h.textContent = name; g.append(h, ul); $("dk-list").append(g);
    for (const it of items) {
      const b = document.createElement(it.href ? "a" : "button"), t = document.createElement("b"), n = document.createElement("small");
      t.textContent = it.label; n.textContent = it.note; b.append(t, n); if (it.id) b.id = it.id;
      if (it.href) { b.href = it.href; if (it.out) { b.target = "_blank"; b.rel = "noopener"; } } else { b.type = "button"; b.addEventListener("click", it.go); }
      if (it.old) { const e = document.createElement("em"); e.textContent = "Classic site"; b.append(e); }
      ul.append(b);
    }
  }
  function openDesk() { closeService(); $("dk").hidden = false; $("bk-desk-btn").setAttribute("aria-expanded", "true"); cover(); $("dk").focus({ preventScroll: true }); }
  function closeDesk() { if ($("dk").hidden) return; $("dk").hidden = true; $("bk-desk-btn").setAttribute("aria-expanded", "false"); cover(); focusGame(); }
  $("bk-desk-btn").addEventListener("click", () => $("dk").hidden ? openDesk() : closeDesk());
  $("dk-connect").addEventListener("click", () => window.GFWallet && window.GFWallet.open());
  window.addEventListener("wallet-change", e => {
    const a = e.detail.address; if (a !== account) { account = a; readKept(a); tellCreator(); askSwitch(); if (a && want) { const { purpose, until } = want; want = null; if (Date.now() < until) sign(purpose); } }
    who(); nameplate(); readBook();
    $("dk-connect").textContent = a ? "Wallet" : "Connect wallet";
  });

  function who() {
    $("dk-who").textContent = (employee ? employee + " \u00b7 " : "") + (account ? window.GFNames.short(account) : employee ? "no wallet connected" : "No wallet connected");
    $("dk-emp").querySelector("small").textContent = employee ? employee + ". Change the name or the looks" : "Create one, with a name for the terminal";
    const here = account && kept !== undefined && mine();
    if (here) $("dk-emp").querySelector("small").textContent = employee + (kept && alike(kept, here) ? ". Kept with your wallet" : ". Only saved on this browser. Save them again to keep them with your wallet");
  }
  who();

  // ---------- the landing's door ----------
  $("ld-enter").addEventListener("click", e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { location.hash = "#bunker"; return; }
    document.body.classList.add("ld-open"); load(null);   // the game starts loading while the door rolls
    setTimeout(() => { location.hash = "#bunker"; }, 1150);
    setTimeout(() => document.body.classList.remove("ld-open"), 1800);
  });

  // ---------- back from the wallet app ----------
  // A phone may drop this page while the wallet app is in front, and with it the answer to what was being signed. So
  // each request is noted before it goes (what it was, never keys or signatures) and crossed off when it is answered.
  // One still on file when the page starts again, or when the visitor is back and no answer comes, is looked up on the chain.
  const KEY = "gf-asked-v1", HOUR = 3600e3, MINED = "0x1370903d27242f38e218dd67602b91c750a7d6ad0fbd80f0e3a1e8eed7e9c6b6";
  const file = {
    get() { try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { return null; } },
    set(v) { try { if (v) localStorage.setItem(KEY, JSON.stringify(v)); else localStorage.removeItem(KEY); } catch (e) { /* private mode */ } },
  };
  const pad = a => a.toLowerCase().replace(/^0x/, "").padStart(64, "0");
  async function ask(method, params) {
    for (const url of method === "eth_getLogs" ? [...LIVE.rpcs].reverse() : LIVE.rpcs) {
      try {
        const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }) });
        if (!r.ok) continue; const j = await r.json(); if (j.result !== undefined && j.result !== null) return j.result;
      } catch (e) { /* next endpoint */ }
    }
    return null;
  }
  const read = (to, data) => ask("eth_call", [{ to, data }, "latest"]);
  const KINDS = { "0xd95878c9": "take", "0x095ea7b3": "approve", "0x3593564c": "swap", "0x31b0459f": "claim", "0xff575e65": "order", "0x40e58ee5": "cancel", "0xc47f0027": "name" };
  // The pension's calls and the LP farm's look the same, so these only count when they go to one of the two.
  const STAKING = { "0xa694fc3a": "stake", "0x3d18b912": "claim", "0x2e1a7d4d": "withdraw", "0xe9fad8ee": "withdraw" };
  // Filling an auction in USDG or in the asset itself, and running the maintenance: these calls are like no others.
  const VAULT_KINDS = { "0xb4387ca9": "vault-fill", "0x445837f3": "vault-fill", "0xd0b775af": "vault-run" };
  // Bonding in USDG or with NNE, and claiming, at the bond desk; redeeming, at the reactor's own vault.
  const BOND_KINDS = { "0x6f197e7c": "bonds-bond", "0xe7aa8897": "bonds-bond", "0x4e71d92d": "bonds-claim" };
  const kindOf = tx => {
    const f = (tx.data || "").slice(0, 10), to = a => !!a && String(tx.to).toLowerCase() === a.toLowerCase();
    if (VAULT_KINDS[f]) return VAULT_KINDS[f];
    if (LIVE.reactor && to(LIVE.reactor.bonds)) return BOND_KINDS[f] || "other";
    if (LIVE.reactor && to(LIVE.reactor.vault)) return f === "0x1170637a" ? "bonds-redeem" : "other";
    for (const c in COUNTERS) if (to(COUNTERS[c].at)) return STAKING[f] ? c + "-" + STAKING[f] : "other";
    if (LIVE.farm && to(LIVE.farm.zap)) return f === "0x1cf2cc31" ? "farm-zap" : "other";
    return KINDS[f] || "other";
  };

  const waiting = new Map();   // the requests this page is still holding an answer for
  function keepNote() {
    const w = window.GFWallet; if (!w || w.noted) return;
    const send = w.send.bind(w); w.noted = true;
    w.send = tx => {
      const from = w.address(), note = { id: Date.now() + "-" + Math.random().toString(36).slice(2, 7), at: Date.now(), kind: kindOf(tx),
        to: tx.to, from, epoch: LIVE.epoch, spender: tx.data && tx.data.slice(10, 74), amount: tx.data && tx.data.slice(74, 138) };
      waiting.set(note.id, note); pending.add(note.id); tellBusy();
      if (from) {
        file.set(note);
        // How far the account and the chain had got, to tell a request that never arrived from one that failed. Not waited for.
        Promise.all([ask("eth_getTransactionCount", [from, "latest"]), ask("eth_blockNumber", [])]).then(([n, b]) => {
          note.nonce = n; note.block = b; const f = file.get(); if (f && f.id === note.id) file.set(note);
        });
      }
      const over = () => { waiting.delete(note.id); pending.delete(note.id); tellBusy(); const f = file.get(); if (f && f.id === note.id) file.set(null); if (telling === note.id) hush(); };
      return send(tx).then(h => { over(); if (counter(note.kind)) counter(note.kind).done(note.kind); return h; }, e => { over(); throw e; });
    };
  }
  window.addEventListener("wallet-ready", keepNote); keepNote();

  const SAID = {
    take: "You are on shift, employee. The shift went through while you were in your wallet.",
    approve: "Your approval went through. One step is left: do the same again to finish.",
    swap: "Your ETH was changed into USDG, and the USDG is in your wallet. Pick USDG and take the shift again to finish.",
    claim: "Your pay from the last shift is in your wallet.",
    order: "Your request went through. Check your scheduled shifts.", cancel: "Your cancellation went through.", name: "Your new name is on file.",
    "pension-stake": "Welcome to the pension, employee. Your CAPS are in the savings book.", "pension-claim": "Your USDG is in your wallet. Your seniority is untouched.",
    "pension-withdraw": "Your withdrawal went through. The CAPS are in your wallet.",
    "farm-zap": "Clocked in. Your liquidity is mixed, staked and on the line.", "farm-stake": "Your LP is on the line. Hazard pay starts now.",
    "farm-claim": "Your hazard pay is in your wallet.", "farm-withdraw": "Your withdrawal went through. The LP is in your wallet.",
    "vault-fill": "Auction filled. The USDG is in your wallet and the asset is in the vault.", "vault-run": "Your maintenance request reached the chain. The list under Operations shows what is left to do.",
    "bonds-bond": "Bonded. Your CAPS are released over the next days: see Notes.", "bonds-claim": "The CAPS released so far are in your wallet.",
    "bonds-redeem": "Your CAPS are decommissioned. Your share of the vault and the reactor is in your wallet.", other: "Your request went through.",
  };
  /** true: it went through. false: it reached the chain and failed. null: no sign of it yet. */
  async function outcome(n) {
    const count = await ask("eth_getTransactionCount", [n.from, "latest"]);
    const moved = n.nonce != null && count != null && BigInt(count) > BigInt(n.nonce);
    if (n.kind === "take") {
      const slot = await read(LIVE.mine, "0x1a88bc66");
      if (slot && n.epoch != null) {
        const h = slot.slice(2), w = i => h.slice(i * 64, i * 64 + 64), b = Number(BigInt("0x" + w(0))) / 32;
        if (Number(BigInt("0x" + w(b))) > n.epoch && "0x" + w(b + 4).slice(24) === n.from.toLowerCase()) return true;
      }
      if (moved && n.block) {   // somebody else may have taken over since: look for the shift itself
        const logs = await ask("eth_getLogs", [{ address: LIVE.mine, topics: [MINED, null, "0x" + pad(n.from)], fromBlock: n.block, toBlock: "latest" }]);
        if (logs && logs.length) return true;
        return logs && Date.now() - (n.movedAt || (n.movedAt = Date.now())) > 15000 ? false : null;   // give the log a moment to turn up
      }
      return null;
    }
    if (n.kind === "approve") { const a = await read(n.to, "0xdd62ed3e" + pad(n.from) + n.spender); if (moved && a && n.amount && BigInt(a) >= BigInt("0x" + n.amount)) return true; }
    if (n.kind === "claim") { const o = await read(LIVE.mine, "0xe7452fbe" + pad(n.from)); return moved && o ? BigInt(o) === 0n : null; }
    if (n.kind === "vault-fill" && n.block) {   // a fill pays its USDG straight to him
      if (!moved) return null;
      const logs = await ask("eth_getLogs", [{ address: LIVE.usdg, topics: ["0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef", null, "0x" + pad(n.from)], fromBlock: n.block, toBlock: "latest" }]);
      if (logs && logs.length) return true;
      return logs && Date.now() - (n.movedAt || (n.movedAt = Date.now())) > 15000 ? false : null;
    }
    // The pension and the farm note everything in and out under his address (a zap stakes for him, so it's there too); so do the bond desk and the reactor's vault, whichever he asked.
    const book = counter(n.kind) && (counter(n.kind).at || (n.kind.startsWith("bonds-") && n.to));
    if (book && n.block) {
      if (!moved) return null;
      const logs = await ask("eth_getLogs", [{ address: book, topics: [null, "0x" + pad(n.from)], fromBlock: n.block, toBlock: "latest" }]);
      if (logs && logs.length) return true;
      return logs && Date.now() - (n.movedAt || (n.movedAt = Date.now())) > 15000 ? false : null;
    }
    return moved ? true : null;
  }
  let telling = null, turn = 0;
  function tell(words, o) {
    $("slip-from").textContent = o && o.from ? o.from : o && counter(o.about) ? counter(o.about).from : "Message from the mine";
    $("slip-t").textContent = words; slip.dataset.kind = (o && o.kind) || ""; $("slip-reset").hidden = !(o && o.reset); $("slip-ok").hidden = !!(o && o.busy); slip.hidden = false;
  }
  function hush() { slip.hidden = true; telling = null; turn++; setTimeout(meet, 400); }
  $("slip-ok").addEventListener("click", () => { hush(); });
  $("slip-reset").addEventListener("click", () => location.reload());

  /** The same, and the shared game knows it's being looked into. */
  const look = (n, here) => { looking++; tellBusy(); return lookUp(n, here).finally(() => { looking--; tellBusy(); }); };
  /** Find out what became of a request. `here`: this page still waits for its answer too, so it only speaks up with news. */
  async function lookUp(n, here) {
    if (telling === n.id) return;
    telling = n.id;
    const mine = ++turn, until = Date.now() + 120000, wait = ms => new Promise(ok => setTimeout(ok, ms));
    if (!here) tell("Checking what became of your last request.", { busy: true, about: n.kind });
    while (Date.now() < until) {
      const r = await outcome(n).catch(() => null);
      if (mine !== turn) return;
      if (r !== null) {
        if (here) { await wait(6000); if (mine !== turn || !waiting.has(n.id)) return; }   // its own answer may be a moment behind
        file.set(null); pending.delete(n.id);
        tell(r ? SAID[n.kind] : n.kind === "take" ? "Your request reached the mine but did not go through. Somebody may have taken the shift first. Check the price and try again."
          : "Your request reached the chain but did not go through.", { kind: r ? "good" : "bad", reset: here, about: n.kind });
        if (r && counter(n.kind) && n.kind !== "vault-run") counter(n.kind).done(n.kind);   // a maintenance run leaves no name behind, so nobody can say it was his
        if (r && n.kind === "take") post({ type: "happened", what: "shift-taken" });
        window.dispatchEvent(new Event("shift-taken"));   // the page reads its figures again
        return;
      }
      await wait(4000);
      if (mine !== turn) return;
    }
    if (here) { telling = null; return; }
    file.set(null);
    tell("No sign of your last request on the chain. If your wallet shows no transaction, nothing was sent. If it is still waiting there, confirm or reject it first.", { kind: "bad", about: n.kind });
  }
  const left = file.get();
  if (left && left.from && Date.now() - left.at < HOUR) look(left, false); else if (left) file.set(null);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) setTimeout(() => { const n = [...waiting.values()].pop(); if (n && n.from && !document.hidden) look(n, true); }, 8000);
  });

  sync();
})();
