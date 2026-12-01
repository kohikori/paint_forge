(() => {
  const root = document.querySelector("#app");
  const K = "paintForgeState1";
  const blank = () => ({ owned: {}, schemes: [], dark: false });
  let state;
  try {
    state = JSON.parse(localStorage.getItem(K)) || blank();
    if (!state.owned || !Array.isArray(state.schemes)) state = blank();
  } catch (e) {
    state = blank();
  }
  let selected = null;
  const $ = (s) => root.querySelector(s),
    $$ = (s) => [...root.querySelectorAll(s)];
  const save = () => {
    try {
      localStorage.setItem(K, JSON.stringify(state));
    } catch (e) {
      toast("Could not save. Export a backup.");
    }
    renderAll();
  };
  const toast = (m) => {
    const t = $("#toast");
    t.textContent = m;
    t.style.display = "block";
    setTimeout(() => (t.style.display = "none"), 1700);
  };
  if (state.dark) document.body.classList.add("dark");
  const families = [
      "Red",
      "Pink",
      "Purple",
      "Blue",
      "Teal",
      "Green",
      "Yellow",
      "Orange",
      "Flesh",
      "Brown",
      "Bone",
      "White",
      "Grey",
      "Black",
      "Silver",
      "Gold",
      "Bronze",
    ],
    types = ["Base", "Layer", "Shade", "Contrast", "Metallic", "Dry"];
  families.forEach((x) => $("#family").insertAdjacentHTML("beforeend", `<option>${x}</option>`));
  types.forEach((x) => $("#type").insertAdjacentHTML("beforeend", `<option>${x}</option>`));
  function filtered() {
    let q = $("#search").value.toLowerCase(),
      f = $("#family").value,
      t = $("#type").value,
      o = $("#ownedOnly").checked;
    return PAINTS.filter(
      (p) =>
        (!q || [p.name, ...Object.values(p.alts)].join(" ").toLowerCase().includes(q)) &&
        (!f || p.family === f) &&
        (!t || p.type === t) &&
        (!o || state.owned[p.id]),
    );
  }
  function txtTone(p) {
    let cs = (p.bg || "").match(/#[0-9A-Fa-f]{6}/g) || [p.hex];
    if (p.type === "Metallic") cs = [p.hex];
    let L =
      cs.reduce((a, c) => {
        let n = parseInt(c.slice(1), 16),
          f = (v) => {
            v /= 255;
            return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
          };
        return a + 0.2126 * f((n >> 16) & 255) + 0.7152 * f((n >> 8) & 255) + 0.0722 * f(n & 255);
      }, 0) / cs.length;
    return L > 0.5 ? "onLight" : "onDark";
  }
  function tile(p) {
    return `<button class="paint ${txtTone(p)}" data-id="${p.id}" style="background:${p.bg || p.hex}" aria-label="${p.name}"><b>${p.name}</b><span class="tb tb-${p.range}" title="${p.range}${p.type === "Metallic" ? " (metallic)" : ""}">${p.range[0]}</span>${state.owned[p.id] ? '<span class="ownedMark">✓</span>' : ""}</button>`;
  }
  function bindTiles() {
    $$(".paint").forEach((b) => (b.onclick = () => openPaint(+b.dataset.id)));
  }
  function renderLibrary() {
    let ps = filtered();
    $("#status").textContent = `${ps.length} paints shown · ${PAINTS.length} current Citadel paints`;
    const typeOrder = ["Base", "Layer", "Shade", "Contrast", "Metallic", "Dry"];
    const fam = [
      "Red",
      "Pink",
      "Purple",
      "Blue",
      "Teal",
      "Green",
      "Yellow",
      "Orange",
      "Flesh",
      "Brown",
      "Bone",
      "White",
      "Grey",
      "Black",
      "Silver",
      "Gold",
      "Bronze",
    ];
    const fi = (f) => {
      let k = fam.indexOf(f);
      return k < 0 ? 99 : k;
    };
    $("#grid").innerHTML = typeOrder
      .map((t) => {
        let tp = ps
          .filter((p) => p.type === t)
          .sort((a, b) => fi(a.family) - fi(b.family) || a.lum - b.lum || a.hue - b.hue);
        if (!tp.length) return "";
        return `<section class="typeGroup"><h2 class="typeTitle">${t} <span class="cnt">${tp.length}</span></h2><div class="chromaticRing">${tp.map(tile).join("")}</div></section>`;
      })
      .join("");
    bindTiles();
  }
  function noAlt(p) {
    let msg =
      p.range === "Contrast"
        ? "No brand publishes Contrast conversion charts, and none of the measured-colour matches I found came within ΔE 5 of this paint in Speedpaint or Xpress Color."
        : p.range === "Dry"
          ? "No brand publishes Dry-paint conversions, and this colour isn't shared with any Citadel Base or Layer paint."
          : "Not listed on the Army Painter or Two Thin Coats conversion charts, and I found no measured-colour match within ΔE 5 in the brands you use.";
    return `<div class="noalt"><b>No compelling alternative</b>${msg} You may need to keep buying the Citadel pot or mix your own.</div>`;
  }
  function openPaint(id) {
    selected = PAINTS.find((p) => p.id === id);
    let q = state.owned[id] || 0;
    let options = Object.entries(selected.alts).filter((x) => x[1]);
    $("#detail").innerHTML =
      `<div class="hero ${txtTone(selected)}" style="background:${selected.bg || selected.hex}"><h2>${selected.name}</h2></div><div class="badges"><span class="badge">Citadel ${selected.range}${selected.type === "Metallic" ? " (metallic)" : ""}</span><span class="badge">${selected.family}</span><span class="badge">${selected.hex}</span><span class="badge ver-official">Official swatch</span></div><p class="muted swnote">${selected.note}</p><h3>Closest alternatives</h3>${selected.twin ? `<p class="twin">Same official colour as <b>${selected.twin}</b>. These are that paint's alternatives. They aren't drybrush formulas, so let them thicken on the palette first.</p>` : ""}<div class="alts">${
        options.length
          ? options
              .map(([b, n]) => {
                let sr = (selected.asrc || {})[b] || "";
                let cls = /^Official/.test(sr)
                  ? "src-off"
                  : /ΔE|Painter-verified/.test(sr)
                    ? "src-meas"
                    : /^Same/.test(sr)
                      ? "src-twin"
                      : "src-com";
                return `<div class="alt"><b>${b}</b>${n}<span class="src ${cls}">${sr}</span></div>`;
              })
              .join("")
          : noAlt(selected)
      }</div><div class="actions"><div class="qty"><button id="minus">−</button><b>${q} owned</b><button id="plus">+</button></div><select id="addTo"><option value="">Add to scheme…</option>${state.schemes.map((s) => `<option value="${s.id}">${s.name}</option>`).join("")}</select></div><p class="muted">Official picks are each brand's own judgement by eye. ΔE is a screen-colour distance: under 3 looks the same, 3–5 is close. Always test on a spare model.</p>`;
    $("#modal").classList.add("open");
    $("#modal").setAttribute("aria-hidden", "false");
    $("#modal .sheetBody").scrollTop = 0;
    $("#minus").onclick = () => {
      if (q > 0) {
        state.owned[id] = --q;
        if (!q) delete state.owned[id];
        save();
        openPaint(id);
      }
    };
    $("#plus").onclick = () => {
      state.owned[id] = ++q;
      save();
      openPaint(id);
    };
    $("#addTo").onchange = (e) => {
      let s = state.schemes.find((x) => x.id === e.target.value);
      if (s && !s.paints.includes(id)) {
        s.paints.push(id);
        save();
        toast("Added to scheme");
      }
      e.target.value = "";
    };
  }
  function renderOwned() {
    let ps = PAINTS.filter((p) => state.owned[p.id]);
    $("#ownedCount").textContent = ps.length ? `(${ps.length})` : "";
    $("#ownedGrid").innerHTML = ps.length
      ? ps.map(tile).join("")
      : '<p class="muted">No paints logged yet.</p>';
    bindTiles();
  }
  function renderSchemes() {
    let el = $("#schemeList");
    el.innerHTML = state.schemes.length
      ? state.schemes
          .map(
            (s) =>
              `<article class="scheme"><div class="schemeHead"><div><h3>${esc(s.name)}</h3><p class="muted">${esc(s.notes || "No notes")}</p></div><button class="danger delScheme" data-id="${s.id}">Delete</button></div><div class="chips">${
                s.paints.length
                  ? s.paints
                      .map((id) => {
                        let p = PAINTS.find((x) => x.id === id);
                        return p
                          ? `<button class="chip schemePaint" data-paint="${id}" data-scheme="${s.id}"><div class="swatch" style="background:${p.hex}"></div>${p.name}<br><small>tap to view</small></button>`
                          : "";
                      })
                      .join("")
                  : '<span class="muted">Add paints from the Library.</span>'
              }</div></article>`,
          )
          .join("")
      : '<p class="muted">No schemes yet.</p>';
    $$(".schemePaint").forEach((b) => (b.onclick = () => openPaint(+b.dataset.paint)));
    $$(".delScheme").forEach(
      (b) =>
        (b.onclick = () => {
          if (confirm("Delete this scheme?")) {
            state.schemes = state.schemes.filter((s) => s.id !== b.dataset.id);
            save();
          }
        }),
    );
  }
  function esc(s) {
    return String(s).replace(
      /[&<>"']/g,
      (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
    );
  }
  function renderAll() {
    renderLibrary();
    renderOwned();
    renderSchemes();
  }
  $$("nav button").forEach(
    (b) =>
      (b.onclick = () => {
        $$("nav button,.tab").forEach((x) => x.classList.remove("active"));
        b.classList.add("active");
        $("#" + b.dataset.tab).classList.add("active");
      }),
  );
  ["search", "family", "type", "ownedOnly"].forEach((id) =>
    $("#" + id).addEventListener(id === "search" ? "input" : "change", renderLibrary),
  );
  $("#close").onclick = () => $("#modal").classList.remove("open");
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") document.querySelectorAll(".modal.open").forEach((m) => m.classList.remove("open"));
  });
  $("#modal").onclick = (e) => {
    if (e.target.id === "modal") $("#modal").classList.remove("open");
  };
  $("#newScheme").onclick = () => $("#schemeModal").classList.add("open");
  $("#closeScheme").onclick = () => $("#schemeModal").classList.remove("open");
  $("#schemeForm").onsubmit = (e) => {
    e.preventDefault();
    let n = $("#schemeName").value.trim();
    if (!n) return;
    state.schemes.push({
      id: crypto.randomUUID(),
      name: n,
      notes: $("#schemeNotes").value.trim(),
      paints: [],
    });
    e.target.reset();
    $("#schemeModal").classList.remove("open");
    save();
    toast("Scheme created");
  };
  $("#theme").onclick = () => {
    state.dark = !state.dark;
    document.body.classList.toggle("dark", state.dark);
    save();
  };
  $("#export").onclick = () => {
    let a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: "application/json" }));
    a.download = "paint-forge-backup.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  $("#import").onchange = async (e) => {
    try {
      let x = JSON.parse(await e.target.files[0].text());
      if (!x.owned || !Array.isArray(x.schemes)) throw 0;
      state = x;
      save();
      toast("Backup imported");
    } catch {
      alert("That file is not a valid Paint Forge backup.");
    }
  };
  $("#reset").onclick = () => {
    if (confirm("Delete inventory and schemes from this browser?")) {
      state = { owned: {}, schemes: [], dark: false };
      save();
    }
  };
  renderAll();
})();
