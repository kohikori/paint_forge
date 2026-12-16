(() => {
  const root = document.querySelector("#app");
  const APP_VERSION = "2.5"; // keep in step with VERSION in sw.js and CHANGELOG.md
  const K = "paintForgeState1";
  const blank = () => ({ owned: {}, custom: [], schemes: [], wish: [], dark: false, view: "type" });

  // Older backups have no `custom` list; fill it in so they keep working.
  function normalise(x) {
    if (!x || typeof x !== "object" || !x.owned || !Array.isArray(x.schemes)) return null;
    if (!Array.isArray(x.custom)) x.custom = [];
    if (!Array.isArray(x.wish)) x.wish = [];
    x.schemes.forEach((s) => {
      if (!Array.isArray(s.paints)) s.paints = [];
      if (!Array.isArray(s.photos)) s.photos = [];
      if (!Array.isArray(s.areas)) s.areas = [];
    });
    return x;
  }
  let state;
  try {
    state = normalise(JSON.parse(localStorage.getItem(K))) || blank();
  } catch (e) {
    state = blank();
  }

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
  let toastTimer;
  const toast = (m, action) => {
    const t = $("#toast"),
      b = $("#toastAct");
    $("#toastMsg").textContent = m;
    b.hidden = !action;
    if (action) {
      b.textContent = action.label;
      b.onclick = () => {
        t.style.display = "none";
        action.fn();
      };
    }
    t.style.display = "flex";
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (t.style.display = "none"), action ? 4500 : 1900);
  };
  const uid = () =>
    crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2);
  function esc(s) {
    return String(s).replace(
      /[&<>"']/g,
      (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
    );
  }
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

  // ---------- Other brands ----------
  const BRANDS = [
    ["Army Painter Fanatic", "AP"],
    ["Army Painter Speedpaint", "SP"],
    ["Vallejo Game Color", "VG"],
    ["Vallejo Model Color", "VM"],
    ["Vallejo Xpress", "VX"],
    ["Pro Acryl", "PA"],
    ["Two Thin Coats", "2T"],
    ["AK 3rd Gen", "AK"],
    ["Scale75", "75"],
    ["Reaper", "RM"],
    ["Other", "?"],
  ];
  const brandAbbr = (b) => (BRANDS.find((x) => x[0] === b) || ["", "?"])[1];
  const norm = (s) =>
    String(s || "")
      .toLowerCase()
      .replace(/\(.*?\)/g, "")
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  // Every alternative named in the data, by brand, pointing back to its Citadel paint.
  const KNOWN = {};
  PAINTS.forEach((p) =>
    Object.entries(p.alts || {}).forEach(([b, n]) => {
      if (!n) return;
      (KNOWN[b] = KNOWN[b] || new Map());
      if (!KNOWN[b].has(n)) KNOWN[b].set(n, p);
    }),
  );
  const customRef = (c) => "c:" + c.id;
  const findCustom = (brand, name) =>
    state.custom.find((c) => c.brand === brand && norm(c.name) === norm(name));
  // Does the user own a non-Citadel paint listed as an alternative to Citadel paint p?
  function altOwned(p) {
    return state.custom.some(
      (c) =>
        c.qty > 0 &&
        (c.link === p.id || (p.alts && p.alts[c.brand] && norm(p.alts[c.brand]) === norm(c.name))),
    );
  }

  // A "ref" is a Citadel paint id (number) or "c:<id>" for another brand.
  const parseRef = (s) => (/^c:/.test(s) ? s : +s);
  function lookup(ref) {
    if (typeof ref === "string") {
      const c = state.custom.find((x) => customRef(x) === ref);
      return c && { ref, custom: c, name: c.name, hex: c.hex, bg: null, brand: c.brand };
    }
    const p = PAINTS.find((x) => x.id === ref);
    return p && { ref, p, name: p.name, hex: p.hex, bg: p.bg, brand: "Citadel" };
  }
  function openRef(ref) {
    typeof ref === "string" ? openCustom(ref.slice(2)) : openPaint(ref);
  }

  // ---------- Modals ----------
  const stack = [];
  // While a pop-up is open, pin the page underneath so swipes on iPhone can't scroll it,
  // then put it back exactly where it was.
  let lockY = 0;
  function lockPage(on) {
    const b = document.body;
    if (on && !b.classList.contains("modalLock")) {
      lockY = window.scrollY;
      b.style.top = `-${lockY}px`;
      b.classList.add("modalLock");
    } else if (!on && b.classList.contains("modalLock")) {
      b.classList.remove("modalLock");
      b.style.top = "";
      window.scrollTo(0, lockY);
    }
  }
  function openModal(id) {
    const m = $("#" + id);
    m.classList.add("open");
    m.setAttribute("aria-hidden", "false");
    const b = m.querySelector(".sheetBody");
    if (b) b.scrollTop = 0;
    const i = stack.indexOf(id);
    if (i > -1) stack.splice(i, 1);
    stack.push(id); // newest modal always sits on top
    stack.forEach((x, k) => ($("#" + x).style.zIndex = 20 + k * 2));
    lockPage(true);
  }
  function closeModal(id) {
    const m = $("#" + id);
    m.classList.remove("open");
    m.setAttribute("aria-hidden", "true");
    const i = stack.indexOf(id);
    if (i > -1) stack.splice(i, 1);
    if (!stack.length) lockPage(false);
  }
  $$(".modal").forEach((m) => {
    m.addEventListener("click", (e) => {
      if (e.target === m) closeModal(m.id);
    });
    m.querySelectorAll(".close").forEach((b) => (b.onclick = () => closeModal(m.id)));
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (stack.length) closeModal(stack[stack.length - 1]);
    else if (selecting) stopSelecting();
  });

  // ---------- Scheme photos ----------
  // Photos live in IndexedDB on this device (localStorage is far too small for them).
  // Each scheme keeps an ordered list of photo ids; the first one is the cover.
  const PhotoDB = (() => {
    let dbp;
    const open = () =>
      (dbp =
        dbp ||
        new Promise((res, rej) => {
          const r = indexedDB.open("paintForgePhotos", 1);
          r.onupgradeneeded = () => r.result.createObjectStore("photos", { keyPath: "id" });
          r.onsuccess = () => res(r.result);
          r.onerror = () => rej(r.error);
        }));
    const run = (mode, fn) =>
      open().then(
        (db) =>
          new Promise((res, rej) => {
            const t = db.transaction("photos", mode);
            const req = fn(t.objectStore("photos"));
            t.oncomplete = () => res(req && req.result);
            t.onerror = () => rej(t.error);
          }),
      );
    return {
      put: (rec) => run("readwrite", (st) => st.put(rec)),
      get: (id) => run("readonly", (st) => st.get(id)),
      del: (id) => run("readwrite", (st) => st.delete(id)),
      keys: () => run("readonly", (st) => st.getAllKeys()),
      clear: () => run("readwrite", (st) => st.clear()),
    };
  })();
  const photoUrls = new Map(); // "id:thumb" / "id:full" -> object URL
  async function photoUrl(id, kind) {
    const k = id + ":" + kind;
    if (photoUrls.has(k)) return photoUrls.get(k);
    const rec = await PhotoDB.get(id);
    if (!rec) return "";
    const u = URL.createObjectURL(kind === "thumb" ? rec.thumb : rec.full);
    photoUrls.set(k, u);
    return u;
  }
  function hydratePhotos(scope) {
    scope.querySelectorAll("img[data-photo]").forEach(async (img) => {
      const u = await photoUrl(img.dataset.photo, img.dataset.kind || "thumb");
      if (u && img.isConnected) img.src = u;
    });
  }
  function loadImage(src) {
    return new Promise((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = rej;
      i.src = src;
    });
  }
  function canvasBlob(c, q) {
    return new Promise((res) => c.toBlob(res, "image/jpeg", q));
  }
  // Browsers apply the photo's EXIF rotation when drawing an <img>, so phone photos stay upright.
  async function shrink(img, max, q) {
    const r = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas");
    c.width = Math.round(img.naturalWidth * r);
    c.height = Math.round(img.naturalHeight * r);
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    return canvasBlob(c, q);
  }
  let photoTarget = null;
  function pickPhotos(schemeId) {
    photoTarget = schemeId;
    $("#photoInput").click();
  }
  $("#photoInput").onchange = async (e) => {
    const files = [...e.target.files];
    e.target.value = "";
    const s = state.schemes.find((x) => x.id === photoTarget);
    if (!s || !files.length) return;
    toast(`Adding ${files.length} photo${files.length > 1 ? "s" : ""}…`);
    let added = 0;
    for (const f of files) {
      const src = URL.createObjectURL(f);
      try {
        const img = await loadImage(src);
        const rec = { id: uid(), full: await shrink(img, 2048, 0.86), thumb: await shrink(img, 480, 0.8) };
        await PhotoDB.put(rec);
        s.photos.push(rec.id);
        added++;
      } catch (err) {
        console.warn("photo failed", err);
      } finally {
        URL.revokeObjectURL(src);
      }
    }
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    save();
    toast(added ? `Added ${added} photo${added > 1 ? "s" : ""} to ${s.name}` : "Couldn't read that photo");
  };
  // Delete stored photos that no scheme uses any more (after a scheme or photo was deleted).
  async function cleanPhotos() {
    try {
      const used = new Set(state.schemes.flatMap((s) => s.photos));
      for (const k of await PhotoDB.keys()) if (!used.has(k)) await PhotoDB.del(k);
    } catch (e) {}
  }
  function photosHtml(s) {
    if (!s.photos.length)
      return `<button type="button" class="addPhotos" data-id="${s.id}">+ Add photos of the finished models</button>`;
    const thumbs = s.photos
      .slice(1)
      .map(
        (id, i) =>
          `<button type="button" class="photoThumb" data-id="${s.id}" data-i="${i + 1}" aria-label="Photo ${i + 2}"><img data-photo="${id}" data-kind="thumb" alt="" /></button>`,
      )
      .join("");
    return `<div class="schemePhotos"><button type="button" class="photoHero" data-id="${s.id}" data-i="0" aria-label="Open photos of ${esc(s.name)}"><img data-photo="${s.photos[0]}" data-kind="full" alt="${esc(s.name)}, photo 1 of ${s.photos.length}" />${s.photos.length > 1 ? `<span class="photoCount">1 / ${s.photos.length}</span>` : ""}</button><div class="photoStrip">${thumbs}<button type="button" class="addPhotoTile" data-id="${s.id}" aria-label="Add photos">+</button></div></div>`;
  }

  // Photo viewer
  let lb = { s: null, i: 0 };
  async function showPhoto() {
    const { s, i } = lb;
    $("#lbCount").textContent = `${s.name} · ${i + 1} of ${s.photos.length}`;
    $("#lbPrev").hidden = $("#lbNext").hidden = s.photos.length < 2;
    $("#lbCover").disabled = i === 0;
    $("#lbImg").src = await photoUrl(s.photos[i], "full");
  }
  function openPhoto(schemeId, i) {
    const s = state.schemes.find((x) => x.id === schemeId);
    if (!s || !s.photos.length) return;
    lb = { s, i: Math.max(0, Math.min(i, s.photos.length - 1)) };
    $("#lbImg").removeAttribute("src");
    openModal("photoModal");
    showPhoto();
  }
  const step = (d) => {
    const n = lb.s.photos.length;
    lb.i = (lb.i + d + n) % n;
    showPhoto();
  };
  $("#lbPrev").onclick = () => step(-1);
  $("#lbNext").onclick = () => step(1);
  document.addEventListener("keydown", (e) => {
    if (!$("#photoModal").classList.contains("open") || lb.s.photos.length < 2) return;
    if (e.key === "ArrowLeft") step(-1);
    if (e.key === "ArrowRight") step(1);
  });
  let touchX = null;
  $(".lbStage").addEventListener("touchstart", (e) => (touchX = e.touches[0].clientX), { passive: true });
  $(".lbStage").addEventListener("touchend", (e) => {
    if (touchX === null || lb.s.photos.length < 2) return;
    const dx = e.changedTouches[0].clientX - touchX;
    touchX = null;
    if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
  });
  $("#lbCover").onclick = () => {
    const { s, i } = lb;
    const [id] = s.photos.splice(i, 1);
    s.photos.unshift(id);
    lb.i = 0;
    save();
    showPhoto();
    toast("Set as cover photo");
  };
  $("#lbDelete").onclick = () => {
    const { s, i } = lb;
    const id = s.photos[i];
    s.photos.splice(i, 1);
    save();
    if (!s.photos.length) closeModal("photoModal");
    else {
      lb.i = Math.min(i, s.photos.length - 1);
      showPhoto();
    }
    toast("Photo deleted", {
      label: "Undo",
      fn: () => {
        if (!s.photos.includes(id)) s.photos.splice(i, 0, id);
        save();
      },
    });
  };
  $("#lbShare").onclick = async () => {
    const rec = await PhotoDB.get(lb.s.photos[lb.i]);
    if (rec) shareFiles([new File([rec.full], `${slug(lb.s.name)}-${lb.i + 1}.jpg`, { type: "image/jpeg" })], lb.s.name);
  };

  // ---------- Sharing ----------
  const slug = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "scheme";
  function recipeText(s) {
    const items = s.paints.map(lookup).filter(Boolean);
    let t = `${s.name}: paint scheme\n`;
    if (s.notes) t += `\n${s.notes}\n`;
    if (s.areas.length) {
      t += "\nWhat went where\n";
      s.areas.forEach((a) => {
        t += `\n${a.name}\n`;
        a.steps.forEach((st, i) => {
          const it = lookup(st.ref);
          if (!it) return;
          t += `${i + 1}. ${st.role}: ${it.brand === "Citadel" ? it.name : `${it.name} (${it.brand})`}${st.note ? ` (${st.note})` : ""}\n`;
        });
      });
      if (items.length) t += "\nAll paints\n";
    }
    if (items.length) {
      t += "\n";
      groupScheme(items).forEach((g) => {
        t += `${g.type}: ${g.list.map((it) => (it.brand === "Citadel" ? it.name : `${it.name} (${it.brand})`)).join(", ")}\n`;
      });
    }
    return t.trim();
  }
  async function shareFiles(files, title, text) {
    const data = { files, title };
    if (text) data.text = text;
    try {
      if (navigator.canShare && navigator.canShare(data)) return await navigator.share(data);
    } catch (e) {
      if (e.name === "AbortError") return;
    }
    // No share sheet (most desktop browsers): download instead.
    files.forEach((f, i) =>
      setTimeout(() => {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(f);
        a.download = f.name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      }, i * 300),
    );
    if (text) copyText(text, "Downloaded. Paint list copied too.");
    else toast(files.length > 1 ? "Photos downloaded" : "Downloaded");
  }
  async function copyText(t, msg) {
    try {
      await navigator.clipboard.writeText(t);
    } catch (e) {
      const ta = document.createElement("textarea");
      ta.value = t;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    toast(msg || "Paint list copied");
  }
  function wrapLines(ctx, text, maxW, maxLines) {
    const out = [];
    for (const para of text.split(/\n+/)) {
      let line = "";
      for (const w of para.split(/\s+/)) {
        const tryL = line ? line + " " + w : w;
        if (ctx.measureText(tryL).width > maxW && line) {
          out.push(line);
          line = w;
        } else line = tryL;
      }
      if (line) out.push(line);
    }
    if (out.length > maxLines) {
      out.length = maxLines;
      out[maxLines - 1] = out[maxLines - 1].replace(/\s*\S*$/, "") + "…";
    }
    return out;
  }
  // One shareable image: cover photo on top, then the scheme name, notes, what went where and every
  // paint with its swatch. The layout runs twice: once to measure the height, once to draw.
  async function makeCard(s) {
    const W = 1080,
      P = 72,
      colW = (W - P * 2 - 40) / 2;
    const items = s.paints.map(lookup).filter(Boolean);
    const groups = items.length ? groupScheme(items) : [];
    const areas = s.areas.filter((a) => a.steps.some((st) => lookup(st.ref)));
    try {
      await document.fonts.load('64px "PFCinzel"');
    } catch (e) {}
    let photo = null;
    if (s.photos.length) {
      try {
        photo = await loadImage(await photoUrl(s.photos[0], "full"));
      } catch (e) {}
    }
    const F = {
      head: '600 64px "PFCinzel", Georgia, serif',
      sect: '600 38px "PFCinzel", Georgia, serif',
      body: '400 32px -apple-system, "Segoe UI", Roboto, sans-serif',
      small: '600 24px -apple-system, "Segoe UI", Roboto, sans-serif',
      paint: '500 30px -apple-system, "Segoe UI", Roboto, sans-serif',
      note: 'italic 400 26px -apple-system, "Segoe UI", Roboto, sans-serif',
    };
    const photoH = photo ? Math.round(Math.min(1.25, photo.naturalHeight / photo.naturalWidth) * W) : 0;
    const c = document.createElement("canvas"),
      ctx = c.getContext("2d");
    function swatch(x, y, hex) {
      ctx.beginPath();
      ctx.arc(x + 20, y + 20, 20, 0, Math.PI * 2);
      ctx.fillStyle = hex;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#ffffff55";
      ctx.stroke();
    }
    function fit(text, maxW) {
      let t = text;
      while (ctx.measureText(t).width > maxW && t.length > 3) t = t.slice(0, -2) + "…";
      return t;
    }
    function rule(y) {
      ctx.fillStyle = "#3a4a55";
      ctx.fillRect(P, y, W - P * 2, 2);
    }
    function layout(draw) {
      ctx.textBaseline = "top";
      let y = photoH + P;
      ctx.font = F.head;
      const title = wrapLines(ctx, s.name, W - P * 2, 2);
      if (draw) {
        ctx.fillStyle = "#f4f1e8";
        title.forEach((l, i) => ctx.fillText(l, P, y + i * 76));
      }
      y += title.length * 76;
      if (draw) {
        ctx.font = F.small;
        ctx.fillStyle = "#e27a4d";
        const meta = [`${items.length} paint${items.length === 1 ? "" : "s"}`];
        if (areas.length) meta.push(`${areas.length} area${areas.length === 1 ? "" : "s"}`);
        if (s.photos.length > 1) meta.push(`${s.photos.length} photos`);
        ctx.fillText(meta.join("  ·  ").toUpperCase(), P, y + 4);
      }
      y += 46;
      if (s.notes) {
        ctx.font = F.body;
        const lines = wrapLines(ctx, s.notes, W - P * 2, 6);
        y += 24;
        if (draw) {
          ctx.fillStyle = "#d9d4c7";
          lines.forEach((l, i) => ctx.fillText(l, P, y + i * 44));
        }
        y += lines.length * 44;
      }
      if (areas.length) {
        y += 50;
        if (draw) {
          ctx.font = F.sect;
          ctx.fillStyle = "#f4f1e8";
          ctx.fillText("What went where", P, y);
        }
        y += 56;
        areas.forEach((a) => {
          y += 22;
          if (draw) {
            ctx.font = F.small;
            ctx.fillStyle = "#e27a4d";
            ctx.fillText(a.name.toUpperCase(), P, y);
            rule(y + 32);
          }
          y += 46;
          a.steps.forEach((st) => {
            const it = lookup(st.ref);
            if (!it) return;
            const nameX = P + 56;
            if (draw) {
              swatch(P, y, it.hex);
              ctx.font = F.small;
              const roleW = ctx.measureText(st.role.toUpperCase()).width;
              ctx.fillStyle = "#9fb3bf";
              ctx.fillText(st.role.toUpperCase(), W - P - roleW, y + 9);
              ctx.font = F.paint;
              ctx.fillStyle = "#f4f1e8";
              const label = it.brand === "Citadel" ? it.name : `${it.name} (${it.brand})`;
              ctx.fillText(fit(label, W - P - nameX - roleW - 24), nameX, y + 3);
            }
            y += 52;
            if (st.note) {
              ctx.font = F.note;
              const nl = wrapLines(ctx, st.note, W - P - nameX, 2);
              if (draw) {
                ctx.fillStyle = "#b9b4a8";
                nl.forEach((l, i) => ctx.fillText(l, nameX, y - 6 + i * 34));
              }
              y += nl.length * 34 + 4;
            }
            y += 6;
          });
        });
      }
      if (groups.length) {
        if (areas.length) {
          y += 50;
          if (draw) {
            ctx.font = F.sect;
            ctx.fillStyle = "#f4f1e8";
            ctx.fillText("All paints", P, y);
          }
          y += 56;
        }
        groups.forEach((g) => {
          y += 30;
          if (draw) {
            ctx.font = F.small;
            ctx.fillStyle = "#9fb3bf";
            ctx.fillText(g.type.toUpperCase(), P, y);
            rule(y + 32);
          }
          y += 40;
          if (draw)
            g.list.forEach((it, k) => {
              const x = P + (k % 2) * (colW + 40),
                yy = y + Math.floor(k / 2) * 64 + 10;
              swatch(x, yy, it.hex);
              ctx.font = F.paint;
              ctx.fillStyle = "#f4f1e8";
              const name = fit(it.name, colW - 60);
              ctx.fillText(name, x + 56, yy + 3);
              if (it.brand !== "Citadel") {
                const nw = ctx.measureText(name).width;
                ctx.font = F.small;
                ctx.fillStyle = "#9fb3bf";
                if (nw + 70 + ctx.measureText(it.brand).width < colW) ctx.fillText(it.brand, x + 70 + nw, yy + 9);
              }
            });
          y += Math.ceil(g.list.length / 2) * 64;
        });
      }
      return y + 90;
    }
    c.width = W;
    c.height = 10;
    const h = layout(false);
    c.height = h; // resizing clears the canvas and its settings
    ctx.fillStyle = "#1f2b33";
    ctx.fillRect(0, 0, W, h);
    if (photo) {
      const r = Math.max(W / photo.naturalWidth, photoH / photo.naturalHeight);
      const sw = W / r,
        sh = photoH / r;
      ctx.drawImage(photo, (photo.naturalWidth - sw) / 2, (photo.naturalHeight - sh) / 2, sw, sh, 0, 0, W, photoH);
    }
    layout(true);
    ctx.font = F.small;
    ctx.fillStyle = "#7d8d97";
    ctx.textBaseline = "top";
    ctx.fillText("Made with Paint Forge", P, h - 60);
    return canvasBlob(c, 0.9);
  }
  // Build the card and gather the photos when the sheet opens, so tapping a share button can open
  // the share sheet straight away (iPhone only allows it right after a tap).
  let shareCtx = null;
  async function openShare(schemeId) {
    const s = state.schemes.find((x) => x.id === schemeId);
    if (!s) return;
    shareCtx = { s, card: null, photos: null };
    const ctx = shareCtx;
    $("#shareTitle").textContent = `Share ${s.name}`;
    $("#sharePhotos").hidden = !s.photos.length;
    $("#sharePhotosSub").textContent = `All ${s.photos.length} photo${s.photos.length === 1 ? "" : "s"}, with the paint list as text.`;
    $("#shareCard").disabled = true;
    const prev = $("#cardPreview");
    if (prev.src) URL.revokeObjectURL(prev.src);
    prev.removeAttribute("src");
    openModal("shareModal");
    const blob = await makeCard(s);
    ctx.card = new File([blob], `${slug(s.name)}-scheme.jpg`, { type: "image/jpeg" });
    if (shareCtx !== ctx) return;
    prev.src = URL.createObjectURL(blob);
    $("#shareCard").disabled = false;
    ctx.photos = [];
    for (const [i, id] of s.photos.entries()) {
      const rec = await PhotoDB.get(id);
      if (rec) ctx.photos.push(new File([rec.full], `${slug(s.name)}-${i + 1}.jpg`, { type: "image/jpeg" }));
    }
  }
  $("#shareCard").onclick = () => shareCtx && shareCtx.card && shareFiles([shareCtx.card], shareCtx.s.name);
  $("#sharePhotos").onclick = () =>
    shareCtx && shareCtx.photos && shareFiles(shareCtx.photos, shareCtx.s.name, recipeText(shareCtx.s));
  $("#shareText").onclick = () => shareCtx && copyText(recipeText(shareCtx.s));

  // ---------- Recipe PDF (v2.5) ----------
  // Same layout as the printed Krieg bases recipe: paint list with "Have it" boxes, then numbered steps per area.
  // jsPDF and the Cinzel font load only when a PDF is first made.
  let pdfLib = null;
  function loadPdfLib() {
    if (pdfLib) return pdfLib;
    pdfLib = (async () => {
      if (!window.jspdf)
        await new Promise((res, rej) => {
          const sc = document.createElement("script");
          sc.src = "jspdf.umd.min.js";
          sc.onload = res;
          sc.onerror = rej;
          document.head.appendChild(sc);
        });
      const buf = await (await fetch("cinzel.ttf")).arrayBuffer();
      let bin = "";
      const u8 = new Uint8Array(buf);
      for (let i = 0; i < u8.length; i += 0x8000) bin += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
      return { jsPDF: window.jspdf.jsPDF, cinzel: btoa(bin) };
    })().catch((e) => {
      pdfLib = null;
      throw e;
    });
    return pdfLib;
  }
  const PDF_BRANDS = [
    ["Pro Acryl", "Pro Acryl"],
    ["Army Painter Fanatic", "AP Fanatic"],
  ];
  async function makeRecipePdf(s) {
    const { jsPDF, cinzel } = await loadPdfLib();
    const doc = new jsPDF({ unit: "pt", format: "letter" });
    doc.addFileToVFS("Cinzel.ttf", cinzel);
    doc.addFont("Cinzel.ttf", "Cinzel", "normal");
    doc.setProperties({ title: `${s.name} recipe`, creator: "Paint Forge" });
    const W = 612, H = 792, ML = 40, MR = 40, CW = W - ML - MR;
    const ACC = "#c0542b", INK = "#25231f", MUT = "#6f6a60", LINE = "#d8d1c2", NOTE = "#f6efe6";
    // Standard PDF fonts only cover Western characters: swap the few others we might meet.
    const clean = (t) =>
      String(t || "")
        .replace(/[→➔]/g, "->")
        .replace(/[✓✔]/g, "v")
        .replace(/[^\x00-\xFF–—‘’“”•…€]/g, "");
    const font = (f, sz, col, bold) => {
      doc.setFont(f === "Cinzel" ? "Cinzel" : "helvetica", f === "Cinzel" ? "normal" : bold ? "bold" : "normal");
      doc.setFontSize(sz);
      doc.setTextColor(col);
    };
    const text = (t, x, y, opt) => doc.text(clean(t), x, y, opt);
    const wrap = (t, w) => doc.splitTextToSize(clean(t), w);
    let page = 1;
    const footer = () => {
      font("", 7, MUT);
      text(`${s.name} · Paint Forge recipe`, ML, H - 28);
      text(`Page ${page}`, W - MR, H - 28, { align: "right" });
    };
    const newPage = () => {
      footer();
      doc.addPage();
      page++;
      return 48;
    };
    const swatch = (x, y, hex, sz) => {
      doc.setFillColor(hex || "#888888");
      doc.setDrawColor("#9a958b");
      doc.setLineWidth(0.5);
      doc.roundedRect(x, y, sz, sz, 3, 3, "FD");
    };
    // Real form checkboxes, so the PDF can be ticked in Files or Acrobat; drawn boxes if that fails.
    let boxN = 0;
    const box = (x, y, checked) => {
      doc.setDrawColor(INK);
      doc.setLineWidth(0.8);
      doc.rect(x, y, 9, 9);
      try {
        const cb = new doc.AcroFormCheckBox();
        cb.fieldName = `cb${++boxN}`;
        cb.Rect = [x, y, 9, 9];
        cb.appearanceState = checked ? "On" : "Off";
        cb.value = checked ? "On" : "Off";
        cb.color = ACC;
        cb.fontSize = 8; // the default auto size draws a clipped tick
        cb.borderWidth = 0;
        doc.addField(cb);
      } catch (e) {
        if (checked) {
          doc.setDrawColor(ACC);
          doc.setLineWidth(1.4);
          doc.lines([[2, 2.5], [3.5, -5.5]], x + 1.5, y + 4);
        }
      }
    };
    const section = (y, t) => {
      font("Cinzel", 13, INK);
      text(t, ML, y);
      return y + 16;
    };
    const note = (y, t) => {
      font("", 7.6, "#5f5a51");
      const ls = wrap(t, CW - 20);
      const h = ls.length * 10 + 10;
      if (y + h > H - 50) y = newPage();
      doc.setFillColor(NOTE);
      doc.rect(ML, y, CW, h, "F");
      doc.setFillColor(ACC);
      doc.rect(ML, y, 2.2, h, "F");
      font("", 7.6, "#5f5a51");
      ls.forEach((l, i) => text(l, ML + 10, y + 12 + i * 10));
      return y + h + 14;
    };
    const info = (ref) => {
      const it = lookup(ref);
      if (!it) return null;
      return {
        name: it.name,
        brand: it.brand,
        hex: it.hex,
        alts: it.p ? it.p.alts || {} : null,
        own: isOwned(ref),
      };
    };
    const altLine = (i) => {
      if (!i.alts) return i.brand;
      const bits = PDF_BRANDS.filter(([b]) => i.alts[b]).map(([b, short]) => `${short}: ${i.alts[b]}`);
      return bits.join(" · ") || "No listed alternative";
    };
    const fit = (t, w) => {
      t = clean(t);
      while (t.length > 1 && doc.getTextWidth(t) > w) t = t.slice(0, -2) + "…";
      return t;
    };

    // ---- Title
    let y = 60;
    const refs = [];
    s.areas.forEach((a) => a.steps.forEach((st) => refs.includes(st.ref) || refs.push(st.ref)));
    s.paints.forEach((r) => refs.includes(r) || refs.push(r));
    const paints = refs.map(info).filter(Boolean);
    font("Cinzel", 24, INK);
    wrap(s.name, CW).slice(0, 2).forEach((l, i) => {
      font("Cinzel", 24, INK);
      text(l, ML, y + i * 26);
      if (i) y += 26;
    });
    y += 16;
    const areaCount = s.areas.filter((a) => a.steps.length).length;
    font("", 9, MUT);
    text(
      [areaCount ? `${areaCount} area${areaCount === 1 ? "" : "s"}` : "", `${paints.length} paint${paints.length === 1 ? "" : "s"}`, "from Paint Forge"]
        .filter(Boolean)
        .join(" · "),
      ML,
      y,
    );
    y += 10;
    doc.setDrawColor(ACC);
    doc.setLineWidth(1.2);
    doc.line(ML, y, W - MR, y);
    y += 26;
    if (s.notes && s.notes.trim()) {
      y = section(y, "Notes");
      y = note(y - 6, s.notes.trim()) + 4;
    }

    // ---- Paint list
    if (paints.length) {
      y = section(y, "Paint List");
      const cols = [ML, ML + 185, ML + 320, ML + 460];
      font("", 8, INK, true);
      ["Paint", PDF_BRANDS[0][0], PDF_BRANDS[1][1], "Have it"].forEach((t, i) => text(t, cols[i], y));
      y += 5;
      doc.setDrawColor(INK);
      doc.setLineWidth(0.8);
      doc.line(ML, y, W - MR, y);
      y += 14;
      paints.forEach((i) => {
        if (y > H - 60) {
          y = newPage() + 6;
        }
        swatch(ML, y - 9, i.hex, 13);
        font("", 8.2, INK);
        text(fit(i.name, 155), ML + 20, y);
        if (i.alts) {
          text(fit(i.alts[PDF_BRANDS[0][0]] || "—", 128), cols[1], y);
          text(fit(i.alts[PDF_BRANDS[1][0]] || "—", 128), cols[2], y);
        } else {
          font("", 8.2, MUT);
          text(fit(i.brand, 128), cols[1], y);
        }
        box(cols[3] + 10, y - 7, i.own);
        doc.setDrawColor(LINE);
        doc.setLineWidth(0.5);
        doc.line(ML, y + 7, W - MR, y + 7);
        y += 18.5;
      });
      font("", 6.8, MUT);
      const disc = wrap(
        "Swatches are approximate screen colours; real paint and printed colours vary. Ticks show paints marked as owned in Paint Forge when this was made.",
        CW,
      );
      disc.forEach((l, k) => text(l, ML, y + k * 9));
      y += disc.length * 9 + 26;
    }

    // ---- Steps, numbered across the whole scheme
    let n = 1;
    const lw = CW * 0.55;
    s.areas
      .filter((a) => a.steps.length)
      .forEach((a) => {
        if (y > H - 160) y = newPage();
        y = section(y, a.name) + 2;
        a.steps.forEach((st) => {
          const i = info(st.ref);
          font("", 8.2, INK);
          const dl = st.note ? wrap(st.note, lw - 46) : [];
          const h = Math.max(14 + dl.length * 11, 30) + 10;
          if (y + h > H - 50) y = newPage();
          box(ML + 2, y, false);
          font("", 9.5, ACC, true);
          text(String(n++), ML + 18, y + 8);
          font("", 8.6, INK, true);
          text(st.role, ML + 44, y + 7);
          if (/^optional/i.test(st.note || "")) {
            const tw = doc.getTextWidth(st.role);
            font("", 7, ACC);
            text("OPTIONAL", ML + 44 + tw + 6, y + 7);
          }
          font("", 8.2, INK);
          dl.forEach((l, k) => text(l, ML + 44, y + 19 + k * 11));
          if (i) {
            swatch(ML + lw + 6, y + 1, i.hex, 16);
            font("", 8.2, INK, true);
            text(fit(i.name, CW - lw - 30), ML + lw + 28, y + 7);
            font("", 6.5, MUT);
            text(fit(altLine(i), CW - lw - 30), ML + lw + 28, y + 17);
          }
          y += h;
          doc.setDrawColor(LINE);
          doc.setLineWidth(0.5);
          doc.line(ML, y - 4, W - MR, y - 4);
          y += 4;
        });
        y += 14;
      });

    // ---- Room for notes
    if (y > H - 150) y = newPage();
    y = section(y, "Your Recipe") + 6;
    doc.setDrawColor(LINE);
    doc.setLineWidth(0.6);
    while (y < H - 70) {
      doc.line(ML, y, W - MR, y);
      y += 20;
    }
    footer();
    return doc.output("blob");
  }
  $("#sharePdf").onclick = async () => {
    if (!shareCtx) return;
    const s = shareCtx.s;
    const btn = $("#sharePdf");
    btn.disabled = true;
    try {
      const blob = await makeRecipePdf(s);
      const file = new File([blob], `${slug(s.name)}-recipe.pdf`, { type: "application/pdf" });
      try {
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], title: `${s.name} recipe` });
          return;
        }
      } catch (e) {
        if (e.name === "AbortError") return;
        if (e.name === "NotAllowedError")
          return toast("Recipe PDF ready", {
            label: "Save",
            fn: () => navigator.share({ files: [file], title: `${s.name} recipe` }).catch(() => {}),
          });
      }
      const a = document.createElement("a");
      a.href = URL.createObjectURL(file);
      a.download = file.name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    } catch (e) {
      console.warn("pdf failed", e);
      toast("Couldn't make the PDF. Check your connection and try again");
    } finally {
      btn.disabled = false;
    }
  };

  // Backups store photos as data URLs so a single JSON file can move everything to a new phone.
  const toDataUrl = (blob) =>
    new Promise((res) => {
      const r = new FileReader();
      r.onload = () => res(r.result);
      r.readAsDataURL(blob);
    });
  const fromDataUrl = (u) => fetch(u).then((r) => r.blob());

  // ---------- What went where ----------
  // Each scheme can be split into areas of the model (Greatcoat, Armour, Base…), each listing its
  // paints in the order they were used, with a role (Base, Shade, Highlight…) and an optional note.
  const ROLES = ["Base", "Layer", "Shade", "Wash", "Highlight", "Edge", "Drybrush", "Glaze", "Contrast", "Technical", "Varnish"];
  const roleFor = (it) =>
    ({ Shade: "Shade", Dry: "Drybrush", Contrast: "Contrast", Layer: "Layer", Base: "Base", Metallic: "Base" })[
      it && it.p ? it.p.type : ""
    ] || "Base";
  const wgwOpen = new Set();
  function areasHtml(s) {
    if (!s.areas.length)
      return s.paints.length
        ? `<button type="button" class="addAreas editAreas" data-id="${s.id}">+ What went where</button>`
        : "";
    const body = s.areas
      .map(
        (a) =>
          `<div class="wgwArea"><h5>${esc(a.name)}</h5>${
            a.steps.length
              ? `<ol>${a.steps
                  .map((st) => {
                    const it = lookup(st.ref);
                    return `<li><span class="wgwSw" style="background:${it ? it.bg || it.hex : "#888"}"></span><span class="wgwText"><span class="wgwName">${it ? esc(it.name) : "Removed paint"}${it && it.brand !== "Citadel" ? ` <small>${esc(it.brand)}</small>` : ""}</span><span class="wgwRole">${esc(st.role)}</span>${st.note ? `<span class="wgwNote">${esc(st.note)}</span>` : ""}</span></li>`;
                  })
                  .join("")}</ol>`
              : '<p class="muted wgwEmpty">No paints yet.</p>'
          }</div>`,
      )
      .join("");
    return `<details class="wgw" data-id="${s.id}"${wgwOpen.has(s.id) ? " open" : ""}><summary>What went where <span>${s.areas.length} area${s.areas.length === 1 ? "" : "s"}</span></summary>${body}<button type="button" class="secondary editAreas wgwEdit" data-id="${s.id}">Edit what went where</button></details>`;
  }
  let areaScheme = null,
    pickArea = null;
  function openAreas(id) {
    areaScheme = state.schemes.find((x) => x.id === id);
    if (!areaScheme) return;
    pickArea = null;
    $("#areaTitle").textContent = `What went where · ${areaScheme.name}`;
    renderAreaEditor();
    openModal("areaModal");
    if (!areaScheme.areas.length) setTimeout(() => $("#areaNewName").focus(), 250);
  }
  function renderAreaEditor() {
    const s = areaScheme;
    const items = s.paints.map(lookup).filter(Boolean);
    $("#areaList").innerHTML = s.areas
      .map((a, ai) => {
        const steps = a.steps
          .map((st, si) => {
            const it = lookup(st.ref);
            return `<li class="stepEd"><span class="wgwSw" style="background:${it ? it.bg || it.hex : "#888"}"></span><div class="stepMain"><b>${it ? esc(it.name) : "Removed paint"}</b><div class="stepRow"><select class="stepRole" data-a="${ai}" data-s="${si}" aria-label="Role">${ROLES.map((r) => `<option${r === st.role ? " selected" : ""}>${r}</option>`).join("")}</select><input class="stepNote" data-a="${ai}" data-s="${si}" maxlength="120" placeholder="Note (optional)" value="${esc(st.note || "")}" /></div></div><div class="stepBtns"><button type="button" class="mv" data-act="stepUp" data-a="${ai}" data-s="${si}" aria-label="Move up"${si ? "" : " disabled"}>↑</button><button type="button" class="mv" data-act="stepDown" data-a="${ai}" data-s="${si}" aria-label="Move down"${si < a.steps.length - 1 ? "" : " disabled"}>↓</button><button type="button" class="mv del" data-act="stepDel" data-a="${ai}" data-s="${si}" aria-label="Remove">×</button></div></li>`;
          })
          .join("");
        const picking = pickArea === ai;
        const chooser = picking
          ? items.length
            ? `<div class="stepPick">${groupScheme(items)
                .map(
                  (g) =>
                    `<h6>${g.type}</h6><div class="stepPickList">${g.list.map((it) => `<button type="button" class="stepPickBtn" data-act="addStep" data-a="${ai}" data-ref="${it.ref}"><span class="wgwSw" style="background:${it.bg || it.hex}"></span>${esc(it.name)}</button>`).join("")}</div>`,
                )
                .join("")}</div>`
            : '<p class="muted">This scheme has no paints yet. Add some with "Edit paints" first.</p>'
          : "";
        return `<section class="areaEd"><div class="areaEdHead"><input class="areaName" data-a="${ai}" maxlength="40" value="${esc(a.name)}" aria-label="Area name" /><button type="button" class="mv" data-act="areaUp" data-a="${ai}" aria-label="Move area up"${ai ? "" : " disabled"}>↑</button><button type="button" class="mv" data-act="areaDown" data-a="${ai}" aria-label="Move area down"${ai < s.areas.length - 1 ? "" : " disabled"}>↓</button><button type="button" class="mv del" data-act="areaDel" data-a="${ai}" aria-label="Delete area">×</button></div>${steps ? `<ol class="stepList">${steps}</ol>` : ""}<button type="button" class="addStep" data-act="pick" data-a="${ai}">${picking ? "Close paint list" : "+ Add paint"}</button>${chooser}</section>`;
      })
      .join("");
  }
  const swap = (arr, i, j) => ([arr[i], arr[j]] = [arr[j], arr[i]]);
  $("#areaList").addEventListener("click", (e) => {
    const b = e.target.closest("[data-act]");
    if (!b || !areaScheme) return;
    const areas = areaScheme.areas,
      ai = +b.dataset.a,
      si = +b.dataset.s,
      a = areas[ai];
    switch (b.dataset.act) {
      case "pick":
        pickArea = pickArea === ai ? null : ai;
        renderAreaEditor();
        return;
      case "addStep": {
        const ref = parseRef(b.dataset.ref);
        a.steps.push({ ref, role: roleFor(lookup(ref)), note: "" });
        break;
      }
      case "stepUp":
        swap(a.steps, si, si - 1);
        break;
      case "stepDown":
        swap(a.steps, si, si + 1);
        break;
      case "stepDel":
        a.steps.splice(si, 1);
        break;
      case "areaUp":
        swap(areas, ai, ai - 1);
        pickArea = null;
        break;
      case "areaDown":
        swap(areas, ai, ai + 1);
        pickArea = null;
        break;
      case "areaDel": {
        const s = areaScheme;
        const [gone] = areas.splice(ai, 1);
        pickArea = null;
        toast(`Deleted ${gone.name}`, {
          label: "Undo",
          fn: () => {
            s.areas.splice(ai, 0, gone);
            save();
            if (areaScheme === s) renderAreaEditor();
          },
        });
        break;
      }
    }
    save();
    renderAreaEditor();
  });
  $("#areaList").addEventListener("change", (e) => {
    const t = e.target;
    if (!areaScheme || t.dataset.a === undefined) return;
    const a = areaScheme.areas[+t.dataset.a];
    if (t.classList.contains("areaName")) a.name = t.value.trim() || a.name;
    else if (t.classList.contains("stepRole")) a.steps[+t.dataset.s].role = t.value;
    else if (t.classList.contains("stepNote")) a.steps[+t.dataset.s].note = t.value.trim();
    save();
  });
  $("#areaNew").onsubmit = (e) => {
    e.preventDefault();
    const n = $("#areaNewName").value.trim();
    if (!n || !areaScheme) return;
    areaScheme.areas.push({ id: uid(), name: n, steps: [] });
    $("#areaNewName").value = "";
    pickArea = areaScheme.areas.length - 1; // open its paint list straight away
    save();
    renderAreaEditor();
    const last = $$(".areaEd").pop();
    if (last) last.scrollIntoView({ block: "start", behavior: "smooth" });
  };
  $(".areaDone").onclick = () => {
    // pick up a note or name still being typed
    const f = document.activeElement;
    if (f && f.closest && f.closest("#areaList")) f.dispatchEvent(new Event("change", { bubbles: true }));
    if (areaScheme && areaScheme.areas.length) wgwOpen.add(areaScheme.id);
    closeModal("areaModal");
    save();
  };

  // ---------- Tiles ----------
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
  const selMark = (ref) => (selected.has(ref) ? " sel" : "");
  // Paints are listed as rows: a round swatch, the name and range, and tags for owned / to buy.
  function rowHtml(ref, name, sub, sw, tags, label) {
    return `<button type="button" class="prow${selMark(ref)}" data-ref="${ref}" aria-label="${label}"><span class="psw" style="background:${sw}"></span><span class="ptxt"><b>${name}</b><small>${sub}</small></span>${tags ? `<span class="ptags">${tags}</span>` : ""}<span class="pchk" aria-hidden="true"></span></button>`;
  }
  function tile(p) {
    const own = state.owned[p.id]
      ? '<span class="ptag own">✓ Owned</span>'
      : altOwned(p)
        ? '<span class="ptag altown" title="You own an alternative">≈ Alt owned</span>'
        : "";
    const buy = onWish(p.id) ? '<span class="ptag buy">To buy</span>' : "";
    return rowHtml(p.id, esc(p.name), `Citadel ${p.range}${p.type === "Metallic" ? " · metallic" : ""}`, p.bg || p.hex, own + buy, esc(p.name));
  }
  function customTile(c) {
    const ref = customRef(c);
    const own = c.qty > 0 ? '<span class="ptag own">✓ Owned</span>' : "";
    const buy = onWish(ref) ? '<span class="ptag buy">To buy</span>' : "";
    return rowHtml(ref, esc(c.name), esc(c.brand), c.hex, own + buy, `${esc(c.name)}, ${esc(c.brand)}`);
  }
  function bindTiles(scope) {
    scope.querySelectorAll(".prow").forEach(
      (b) =>
        (b.onclick = () => {
          const ref = parseRef(b.dataset.ref);
          if (selecting) toggleSelect(ref, b);
          else openRef(ref);
        }),
    );
  }

  // ---------- Filters (multi-select) ----------
  const pickTypes = new Set(),
    pickFams = new Set();
  let ownedOnly = false;
  // A representative swatch for each colour family: its middle paint by lightness.
  const famSwatch = {};
  families.forEach((f) => {
    const ps = PAINTS.filter((p) => p.family === f && p.type !== "Contrast").sort((a, b) => a.lum - b.lum);
    const mid = ps[Math.floor(ps.length / 2)] || PAINTS.find((p) => p.family === f);
    famSwatch[f] = mid ? mid.bg || mid.hex : "#999";
  });
  const typeLetter = { Base: "B", Layer: "L", Shade: "S", Contrast: "C", Metallic: "M", Dry: "D" };
  function pillLabel(base, set) {
    const v = [...set];
    return v.length === 0 ? base : v.length === 1 ? v[0] : `${v[0]} +${v.length - 1}`;
  }
  function renderToolbar() {
    $("#typeBtn").textContent = pillLabel("Type", pickTypes);
    $("#famBtn").textContent = pillLabel("Colour", pickFams);
    $("#typeBtn").classList.toggle("on", pickTypes.size > 0);
    $("#famBtn").classList.toggle("on", pickFams.size > 0);
    $("#ownedOnly").setAttribute("aria-pressed", String(ownedOnly));
    $("#clearFilters").hidden = !(pickTypes.size || pickFams.size || ownedOnly || $("#search").value);
  }
  let filterKind = null; // "type" or "family"
  function openFilter(kind) {
    filterKind = kind;
    $("#filterTitle").textContent = kind === "type" ? "Paint type" : "Colour";
    renderFilterOpts();
    openModal("filterModal");
  }
  function renderFilterOpts() {
    const set = filterKind === "type" ? pickTypes : pickFams;
    const opts = filterKind === "type" ? types : families;
    $("#filterOpts").className = "filterOpts " + (filterKind === "type" ? "isType" : "isFam");
    $("#filterOpts").innerHTML = opts
      .map((o) => {
        const mark =
          filterKind === "type"
            ? `<i class="tb tb-${o === "Metallic" ? "Metal" : o}">${typeLetter[o]}</i>`
            : `<i class="dot" style="background:${famSwatch[o]}"></i>`;
        return `<button type="button" class="opt" data-v="${o}" aria-pressed="${set.has(o)}">${mark}<span>${o}</span><b class="optTick">✓</b></button>`;
      })
      .join("");
    $$("#filterOpts .opt").forEach(
      (b) =>
        (b.onclick = () => {
          const v = b.dataset.v;
          set.has(v) ? set.delete(v) : set.add(v);
          b.setAttribute("aria-pressed", String(set.has(v)));
          renderLibrary();
          updateFilterCount();
        }),
    );
    updateFilterCount();
  }
  function updateFilterCount() {
    const n = filtered().length;
    $("#filterDone").textContent = `Show ${n} paint${n === 1 ? "" : "s"}`;
  }
  $("#typeBtn").onclick = () => openFilter("type");
  $("#famBtn").onclick = () => openFilter("family");
  $("#filterDone").onclick = () => closeModal("filterModal");
  $("#filterClear").onclick = () => {
    (filterKind === "type" ? pickTypes : pickFams).clear();
    renderFilterOpts();
    renderLibrary();
  };
  $("#ownedOnly").onclick = () => {
    ownedOnly = !ownedOnly;
    renderLibrary();
  };
  $("#clearFilters").onclick = () => {
    pickTypes.clear();
    pickFams.clear();
    ownedOnly = false;
    $("#search").value = "";
    renderLibrary();
  };

  // ---------- Library ----------
  function filtered() {
    let q = $("#search").value.toLowerCase();
    return PAINTS.filter(
      (p) =>
        (!q || [p.name, ...Object.values(p.alts)].join(" ").toLowerCase().includes(q)) &&
        (!pickFams.size || pickFams.has(p.family)) &&
        (!pickTypes.size || pickTypes.has(p.type)) &&
        (!ownedOnly || state.owned[p.id] || altOwned(p)),
    );
  }
  const fi = (f) => {
    let k = families.indexOf(f);
    return k < 0 ? 99 : k;
  };
  // "By hue" lays every paint out in one grid, travelling round the colour wheel
  // (reds → purples → blues → greens → yellows → oranges → flesh → browns → bone),
  // then the neutrals and metals, each family dark to light.
  const byHue = (a, b) => fi(a.family) - fi(b.family) || a.lum - b.lum || a.hue - b.hue;
  function renderLibrary() {
    let ps = filtered();
    $("#status").textContent = `${ps.length} of ${PAINTS.length} paints`;
    renderToolbar();
    $("#legend").hidden = true;
    $("#grid").innerHTML = types
      .map((t) => {
        let tp = ps
          .filter((p) => p.type === t)
          .sort(byHue);
        if (!tp.length) return "";
        return `<section class="typeGroup" data-type="${t}"><h2 class="typeTitle">${t}<i class="tb tb-${t === "Metallic" ? "Metal" : t}" aria-hidden="true">${typeLetter[t]}</i><span class="cnt">${tp.length}</span></h2><div class="plist">${tp.map(tile).join("")}</div></section>`;
      })
      .join("") || '<p class="muted">No paints match these filters.</p>';
    bindTiles($("#grid"));
  }

  // ---------- Citadel paint detail ----------
  function noAlt(p) {
    let msg =
      p.range === "Contrast"
        ? "No brand publishes Contrast conversion charts, and none of the measured-colour matches I found came within ΔE 5 of this paint in Speedpaint or Xpress Color."
        : p.range === "Dry"
          ? "No brand publishes Dry-paint conversions, and this colour isn't shared with any Citadel Base or Layer paint."
          : "Not listed on the Army Painter or Two Thin Coats conversion charts, and I found no measured-colour match within ΔE 5 in the brands you use.";
    return `<div class="noalt"><b>No compelling alternative</b>${msg} You may need to keep buying the Citadel pot or mix your own.</div>`;
  }
  const schemesWith = (ref) => state.schemes.filter((s) => s.paints.includes(ref));
  function schemeShort(ref) {
    const n = schemesWith(ref).length;
    return n ? `In ${n} scheme${n > 1 ? "s" : ""}` : "Add to scheme";
  }
  function schemeBtnLabel(ref) {
    const n = schemesWith(ref).length;
    return `Add to scheme<small>${n ? `In ${n} scheme${n > 1 ? "s" : ""}` : "Not in a scheme yet"}</small>`;
  }
  let current = null;
  // refresh=true updates an already-open detail in place without bringing it to the front.
  function openPaint(id, refresh) {
    const p = PAINTS.find((x) => x.id === id);
    if (!p) return;
    current = id;
    let q = state.owned[id] || 0;
    let options = Object.entries(p.alts).filter((x) => x[1]);
    const sub = `Citadel ${p.range}${p.type === "Metallic" ? " metallic" : ""} · ${p.family}`;
    $("#detail").innerHTML = `<div class="hero ${txtTone(p)}" style="background:${p.bg || p.hex}"><span class="heroTag">${sub}</span><h2>${esc(p.name)}</h2></div><h3>Alternatives</h3><div class="alts">${
      options.length
        ? options
            .map(([b, n]) => {
              const mine = findCustom(b, n);
              const own = mine
                ? `<button type="button" class="ownAlt owned" data-open="${mine.id}">✓ Owned</button>`
                : `<button type="button" class="ownAlt" data-brand="${esc(b)}" data-name="${esc(n)}">+ I own this</button>`;
              return `<div class="alt"><div class="altText"><b>${esc(b)}</b>${esc(n)}</div>${own}</div>`;
            })
            .join("")
        : '<p class="muted noAltShort">No close alternative. Stick with the Citadel pot or mix your own.</p>'
    }</div>`;
    $("#detailFoot").innerHTML = `<div class="qty"><button type="button" id="minus" aria-label="One fewer">−</button><b>${q} owned</b><button type="button" id="plus" aria-label="One more">+</button></div><button type="button" id="wishBtn" class="footBtn${onWish(id) ? " on" : ""}">${onWish(id) ? "✓ To buy" : "+ To buy"}</button><button type="button" id="detailDone" class="primary footDone">Done</button>`;
    const keep = $("#modal .sheetBody").scrollTop;
    const wasOpen = $("#modal").classList.contains("open");
    if (!(refresh && wasOpen)) openModal("modal");
    if (wasOpen) $("#modal .sheetBody").scrollTop = keep;
    $("#minus").onclick = () => {
      if (q > 0) {
        state.owned[id] = --q;
        if (!q) delete state.owned[id];
        save();
        openPaint(id, true);
      }
    };
    $("#plus").onclick = () => {
      state.owned[id] = ++q;
      save();
      openPaint(id, true);
    };
    $("#detailDone").onclick = () => closeModal("modal");
    $("#wishBtn").onclick = () => {
      const was = onWish(id);
      toggleWish(id);
      toast(was ? "Removed from To Buy" : "Added to To Buy");
      openPaint(id, true);
    };
    $$("#detail .ownAlt").forEach(
      (b) =>
        (b.onclick = () => {
          if (b.dataset.open) return openCustom(b.dataset.open);
          state.custom.push({
            id: uid(),
            brand: b.dataset.brand,
            name: b.dataset.name,
            hex: p.hex,
            family: p.family,
            qty: 1,
            notes: "",
            link: p.id,
          });
          save();
          toast(`Logged ${b.dataset.name}`);
          openPaint(id, true);
        }),
    );
  }

  // ---------- Other-brand paint editor ----------
  $("#cBrand").insertAdjacentHTML("beforeend", `<option value="">Choose brand</option>`);
  BRANDS.forEach(([b]) => $("#cBrand").insertAdjacentHTML("beforeend", `<option>${esc(b)}</option>`));
  $("#cFamily").insertAdjacentHTML("beforeend", `<option value="">Not set</option>`);
  families.forEach((f) => $("#cFamily").insertAdjacentHTML("beforeend", `<option>${f}</option>`));
  let editing = null; // id of the custom paint being edited, or null for a new one
  let draftLink = null;
  let hexSet = false; // has a colour been chosen (picked from search or set by hand)?
  const UNSET_HEX = "#9a958b";
  function updatePreview() {
    const hex = $("#cHex").value;
    const name = $("#cName").value.trim();
    $("#cHexText").textContent = hexSet ? hex : "Not set, tap to choose";
    $("#customForm .colorField").classList.toggle("unset", !hexSet);
    const pv = $("#customPreview");
    if (hexSet) {
      pv.style.background = hex;
      pv.className = "customPreview " + txtTone({ hex });
      $("#customPreviewName").textContent = name || "New paint";
    } else {
      pv.style.background = "";
      pv.className = "customPreview empty";
      $("#customPreviewName").textContent = name ? `${name}: choose a colour below` : "Search for a paint, or type a new name";
    }
    updateSubmit();
  }
  function updateSubmit() {
    const ok = !!$("#cName").value.trim() && !!$("#cBrand").value;
    $("#customForm button[type=submit]").disabled = !ok;
    $("#cClear").style.visibility = $("#cName").value ? "visible" : "hidden";
  }
  function showLink() {
    const p = draftLink != null && PAINTS.find((x) => x.id === draftLink);
    $("#cLink").innerHTML = p
      ? `Listed as an alternative to Citadel <button type="button" class="linkBtn" data-id="${p.id}">${esc(p.name)}</button>.` +
        (editing ? "" : " Colour is approximate, so adjust it if yours looks different.")
      : "";
    const lb = $("#cLink .linkBtn");
    if (lb) lb.onclick = () => openPaint(+lb.dataset.id);
  }
  function matchKnown() {
    const m = KNOWN[$("#cBrand").value];
    const name = $("#cName").value;
    let hit = null;
    if (m) for (const [n, p] of m) if (norm(n) === norm(name)) hit = p;
    if (hit) {
      draftLink = hit.id;
      $("#cHex").value = hit.hex.toLowerCase();
      $("#cFamily").value = hit.family;
      hexSet = true;
    } else if (!editing) draftLink = null;
    showLink();
    updatePreview();
  }

  // ---- Search-as-you-type suggestions (v2.4) ----
  function suggestions(q) {
    const nq = norm(q);
    if (nq.length < 2) return [];
    const out = [];
    const seen = new Set();
    const score = (name) => {
      const n = norm(name);
      if (n.startsWith(nq)) return 0;
      if (n.split(" ").some((w) => w.startsWith(nq))) return 1;
      if (n.includes(nq)) return 2;
      return -1;
    };
    const add = (o) => {
      const sc = score(o.name);
      if (sc < 0) return;
      const k = o.brand + "|" + norm(o.name);
      if (seen.has(k)) return;
      seen.add(k);
      o.score = sc;
      out.push(o);
    };
    // The user's own paints first, then Citadel, then known other-brand matches
    state.custom.forEach((c) => {
      if (editing) return;
      add({ kind: "custom", brand: c.brand, name: c.name, hex: c.hex, sub: c.brand + (c.qty > 0 ? " · in My Paints" : onWish(customRef(c)) ? " · on To Buy" : ""), c });
    });
    if (!editing)
      PAINTS.forEach((p) => add({ kind: "citadel", brand: "Citadel", name: p.name, hex: p.hex, sub: "Citadel · " + p.range, p }));
    Object.entries(KNOWN).forEach(([brand, m]) =>
      m.forEach((p, n) => add({ kind: "known", brand, name: n, hex: p.hex, sub: `${brand} · close to ${p.name}`, p })),
    );
    const order = { custom: 0, citadel: 1, known: 2 };
    out.sort((a, b) => a.score - b.score || order[a.kind] - order[b.kind] || a.name.localeCompare(b.name));
    return out.slice(0, 6);
  }
  let sugList = [];
  function hl(name, q) {
    const i = name.toLowerCase().indexOf(q.trim().toLowerCase());
    if (!q.trim() || i < 0) return esc(name);
    const e = i + q.trim().length;
    return esc(name.slice(0, i)) + "<b>" + esc(name.slice(i, e)) + "</b>" + esc(name.slice(e));
  }
  function renderSuggest() {
    const q = $("#cName").value;
    const box = $("#cSuggest");
    sugList = suggestions(q);
    if (norm(q).length < 2 || (sugList.length === 1 && norm(sugList[0].name) === norm(q) && sugList[0].brand === $("#cBrand").value)) {
      box.hidden = true;
      $("#cName").setAttribute("aria-expanded", "false");
      return;
    }
    box.innerHTML =
      sugList
        .map(
          (o, i) =>
            `<button type="button" class="sugRow" role="option" data-i="${i}"><i class="sugSw" style="background:${esc(o.hex)}"></i><span class="sugTxt"><span class="sugName">${hl(o.name, q)}</span><span class="sugSub">${esc(o.sub)}</span></span>${o.kind === "citadel" ? '<span class="sugTag">Citadel</span>' : o.kind === "custom" ? '<span class="sugTag">Yours</span>' : ""}</button>`,
        )
        .join("") +
      `<button type="button" class="sugRow sugNew" data-i="-1"><i class="sugSw">+</i><span class="sugTxt"><span class="sugName">Add “${esc(q.trim())}” as a new paint</span></span></button>`;
    box.hidden = false;
    $("#cName").setAttribute("aria-expanded", "true");
  }
  function hideSuggest() {
    $("#cSuggest").hidden = true;
    $("#cName").setAttribute("aria-expanded", "false");
  }
  function pickSuggestion(o) {
    hideSuggest();
    if (!o) {
      // Keep the typed name as a new paint
      if (!editing) draftLink = null;
      showLink();
      updatePreview();
      if (!$("#cBrand").value) $("#cBrand").focus();
      else $("#cName").blur();
      return;
    }
    if (o.kind === "citadel") {
      const p = o.p;
      closeModal("customModal");
      if (wishMode) {
        if (!onWish(p.id)) {
          state.wish.push(p.id);
          save();
          toast(`${p.name} added to To Buy`);
        } else toast(`${p.name} is already on To Buy`);
      } else openPaint(p.id);
      return;
    }
    if (o.kind === "custom") {
      const c = o.c;
      if (wishMode) {
        closeModal("customModal");
        if (!onWish(customRef(c))) {
          state.wish.push(customRef(c));
          save();
          toast(`${c.name} added to To Buy`);
        } else toast(`${c.name} is already on To Buy`);
      } else openCustom(c.id);
      return;
    }
    $("#cBrand").value = o.brand;
    $("#cName").value = o.name;
    $("#cHex").value = o.hex.toLowerCase();
    $("#cFamily").value = o.p.family;
    draftLink = o.p.id;
    hexSet = true;
    showLink();
    updatePreview();
    $("#cName").blur();
  }
  $("#cSuggest").addEventListener("pointerdown", (e) => e.preventDefault()); // keep focus so blur doesn't hide the list first
  $("#cSuggest").addEventListener("click", (e) => {
    const b = e.target.closest(".sugRow");
    if (!b) return;
    const i = +b.dataset.i;
    pickSuggestion(i < 0 ? null : sugList[i]);
  });
  $("#cName").addEventListener("blur", () => setTimeout(hideSuggest, 150));
  $("#cName").addEventListener("focus", renderSuggest);
  $("#cName").addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !$("#cSuggest").hidden) {
      e.preventDefault();
      e.stopPropagation();
      hideSuggest();
    } else if (e.key === "Enter" && !$("#cSuggest").hidden) {
      e.preventDefault();
      pickSuggestion(sugList[0] || null);
    }
  });
  $("#cClear").onclick = () => {
    $("#cName").value = "";
    if (!editing) {
      draftLink = null;
      hexSet = false;
      $("#cBrand").value = "";
      $("#cFamily").value = "";
      $("#cHex").value = UNSET_HEX;
    }
    showLink();
    updatePreview();
    hideSuggest();
    $("#cName").focus();
  };

  let wishMode = false; // editor opened from To Buy "+ Add": saves to the list, not My Paints
  function openCustom(id, preset, forWish) {
    const c = id ? state.custom.find((x) => x.id === id) : null;
    if (id && !c) return;
    editing = c ? c.id : null;
    wishMode = !c && !!forWish;
    const d = c || Object.assign({ brand: "", name: "", hex: null, family: "", qty: 1, notes: "", link: null }, preset || {});
    hexSet = !!d.hex;
    $("#customTitle").textContent = c ? "Edit paint" : wishMode ? "Add to To Buy" : "Add paint";
    $("#cQtyWrap").style.display = wishMode ? "none" : "";
    $("#cBrand").value = d.brand;
    $("#cName").value = d.name;
    $("#cHex").value = (d.hex || UNSET_HEX).toLowerCase();
    $("#cFamily").value = d.family || "";
    $("#cQty").value = d.qty;
    $("#cNotes").value = d.notes || "";
    draftLink = d.link ?? null;
    hideSuggest();
    showLink();
    $("#cDelete").style.display = c ? "" : "none";
    $("#cWish").style.display = c ? "" : "none";
    if (c) {
      $("#cWish").textContent = onWish(customRef(c)) ? "✓ To buy" : "+ To buy";
      $("#cWish").classList.toggle("on", onWish(customRef(c)));
    }
    $("#customForm button[type=submit]").textContent = c ? "Save paint" : wishMode ? "Add to list" : "Add paint";
    updatePreview();
    openModal("customModal");
  }
  $("#cBrand").onchange = () => {
    matchKnown();
    if (!$("#cSuggest").hidden) renderSuggest();
  };
  $("#cName").addEventListener("input", () => {
    matchKnown();
    renderSuggest();
  });
  const onHex = () => {
    hexSet = true;
    updatePreview();
  };
  $("#cHex").addEventListener("input", onHex);
  $("#cHex").addEventListener("change", onHex);
  $("#addCustom").onclick = () => openCustom(null);
  $("#customForm").onsubmit = (e) => {
    e.preventDefault();
    const name = $("#cName").value.trim();
    if (!name) return;
    const brand = $("#cBrand").value;
    if (!brand) return $("#cBrand").focus();
    const dupe = findCustom(brand, name);
    if (wishMode && dupe) {
      if (!onWish(customRef(dupe))) state.wish.push(customRef(dupe));
      closeModal("customModal");
      save();
      return toast(`${dupe.name} added to To Buy`);
    }
    if (dupe && dupe.id !== editing) {
      toast("Already in My Paints, opening it");
      return openCustom(dupe.id);
    }
    const data = {
      brand,
      name,
      hex: hexSet ? $("#cHex").value : UNSET_HEX,
      family: $("#cFamily").value || "Grey",
      qty: wishMode ? 0 : Math.max(0, Math.min(99, parseInt($("#cQty").value, 10) || 0)),
      notes: $("#cNotes").value.trim(),
      link: draftLink,
    };
    if (editing) Object.assign(state.custom.find((x) => x.id === editing), data);
    else {
      const c = Object.assign({ id: uid() }, data);
      state.custom.push(c);
      if (wishMode) state.wish.push(customRef(c));
    }
    closeModal("customModal");
    save();
    if (current != null && $("#modal").classList.contains("open")) openPaint(current, true);
    toast(editing ? "Paint updated" : wishMode ? "Added to To Buy" : "Paint added");
  };
  $("#cWish").onclick = () => {
    if (!editing) return;
    const r = "c:" + editing,
      was = onWish(r);
    toggleWish(r);
    $("#cWish").textContent = was ? "+ To buy" : "✓ To buy";
    $("#cWish").classList.toggle("on", !was);
    toast(was ? "Removed from To Buy" : "Added to To Buy");
  };
  $("#cDelete").onclick = () => {
    if (!editing || !confirm("Delete this paint? It will also be removed from your schemes.")) return;
    const ref = "c:" + editing;
    state.custom = state.custom.filter((x) => x.id !== editing);
    state.schemes.forEach((s) => (s.paints = s.paints.filter((r) => r !== ref)));
    state.wish = state.wish.filter((r) => r !== ref);
    closeModal("customModal");
    save();
    if (current != null && $("#modal").classList.contains("open")) openPaint(current, true);
    toast("Paint deleted");
  };

  // ---------- My Paints ----------
  function renderOwned() {
    const cit = PAINTS.filter((p) => state.owned[p.id]).sort(
      (a, b) => fi(a.family) - fi(b.family) || a.lum - b.lum,
    );
    const others = state.custom
      .filter((c) => c.qty > 0 || !onWish(customRef(c)))
      .sort((a, b) => a.brand.localeCompare(b.brand) || fi(a.family) - fi(b.family) || a.name.localeCompare(b.name));
    const total = cit.length + others.length;
    $("#ownedCount").textContent = total || "";
    let html = "";
    if (cit.length)
      html += `<section class="typeGroup"><h2 class="typeTitle">Citadel <span class="cnt">${cit.length}</span></h2><div class="plist">${cit.map(tile).join("")}</div></section>`;
    const brands = [...new Set(others.map((c) => c.brand))];
    brands.forEach((b) => {
      const list = others.filter((c) => c.brand === b);
      html += `<section class="typeGroup"><h2 class="typeTitle">${esc(b)} <span class="cnt">${list.length}</span></h2><div class="plist">${list.map(customTile).join("")}</div></section>`;
    });
    $("#ownedGrid").innerHTML =
      html ||
      '<p class="muted">No paints logged yet. Mark Citadel paints owned from the Library, tap “+ I own this” on any alternative, or use “+ Add paint”.</p>';
    bindTiles($("#ownedGrid"));
  }

  // ---------- Schemes ----------
  // Group a scheme's paints by paint type, then order each group by colour family and lightness,
  // the same way the Library is ordered. Other-brand paints take the type of the Citadel paint they
  // are an alternative to; unlinked ones go in "Other brands".
  function hexLum(hex) {
    const n = parseInt(String(hex).slice(1), 16);
    return (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
  }
  function sortKey(it) {
    if (it.p) return { type: it.p.type, fam: it.p.family, lum: it.p.lum, hue: it.p.hue };
    const c = it.custom;
    const lp = c.link != null && PAINTS.find((x) => x.id === c.link);
    return { type: lp ? lp.type : "Other brands", fam: c.family, lum: hexLum(c.hex), hue: 0 };
  }
  function groupScheme(items) {
    const order = [...types, "Other brands"];
    const keyed = items.map((it) => ({ it, k: sortKey(it) }));
    return order
      .map((t) => ({
        type: t,
        list: keyed
          .filter((x) => x.k.type === t)
          .sort(
            (a, b) =>
              fi(a.k.fam) - fi(b.k.fam) ||
              a.k.lum - b.k.lum ||
              a.k.hue - b.k.hue ||
              (a.it.p ? 0 : 1) - (b.it.p ? 0 : 1) ||
              a.it.name.localeCompare(b.it.name),
          )
          .map((x) => x.it),
      }))
      .filter((g) => g.list.length);
  }
  function chipHtml(it, s) {
    return `<div class="chip"><button type="button" class="chipOpen" data-ref="${it.ref}"><div class="swatch" style="background:${it.bg || it.hex}"></div>${esc(it.name)}<small>${it.brand === "Citadel" ? "Citadel" : esc(it.brand)}</small></button><button type="button" class="chipRemove" data-ref="${it.ref}" data-scheme="${s.id}" aria-label="Remove ${esc(it.name)} from ${esc(s.name)}">×</button></div>`;
  }
  const paintsOpen = new Set();
  function renderSchemes() {
    let el = $("#schemeList");
    el.innerHTML = state.schemes.length
      ? state.schemes
          .map((s) => {
            const items = s.paints.map(lookup).filter(Boolean);
            const need = items.filter((it) => !isOwned(it.ref) && !onWish(it.ref)).length;
            const meta = [`${items.length} paint${items.length === 1 ? "" : "s"}`];
            if (s.areas.length) meta.push(`${s.areas.length} area${s.areas.length === 1 ? "" : "s"}`);
            if (s.photos.length) meta.push(`${s.photos.length} photo${s.photos.length === 1 ? "" : "s"}`);
            const groups = items.length ? groupScheme(items) : [];
            const strip = groups
              .flatMap((g) => g.list)
              .map((it) => `<span style="background:${it.bg || it.hex}"></span>`)
              .join("");
            return `<article class="scheme" data-id="${s.id}">${photosHtml(s)}<div class="schemeTop"><div class="schemeName"><h3>${esc(s.name)}</h3><p>${meta.join(" · ")}</p></div><button type="button" class="pillBtn editDetails" data-id="${s.id}">Edit</button></div>${
              items.length
                ? `<button type="button" class="colourStrip" data-id="${s.id}" aria-label="Show the paints in ${esc(s.name)}">${strip}</button>`
                : ""
            }${s.notes ? `<button type="button" class="schemeNoteBox editDetails" data-id="${s.id}" aria-label="Edit notes">${esc(s.notes)}</button>` : `<button type="button" class="addNotes editDetails" data-id="${s.id}">+ Add notes</button>`}${areasHtml(s)}${
              items.length
                ? `<details class="schemePaints" data-id="${s.id}"${paintsOpen.has(s.id) ? " open" : ""}><summary>Paints <span>${items.length}</span></summary>${groups
                    .map(
                      (g) =>
                        `<h4 class="chipGroup">${g.type} <span>${g.list.length}</span></h4><div class="chips">${g.list.map((it) => chipHtml(it, s)).join("")}</div>`,
                    )
                    .join("")}</details>`
                : '<p class="muted chipEmpty">No paints yet. Tap “+ Add paints”.</p>'
            }<div class="schemeBtns"><button type="button" class="primary editScheme" data-id="${s.id}">${items.length ? "Edit paints" : "+ Add paints"}</button><button type="button" class="slate shareScheme" data-id="${s.id}">Share</button></div>${need ? `<button type="button" class="wishBtn schemeWish" data-id="${s.id}">+ Add ${need} unowned paint${need === 1 ? "" : "s"} to To Buy</button>` : ""}</article>`;
          })
          .join("")
      : '<p class="muted">No schemes yet.</p>';
    $$(".chipOpen").forEach((b) => (b.onclick = () => openRef(parseRef(b.dataset.ref))));
    $$(".editScheme").forEach((b) => (b.onclick = () => editSchemePaints(b.dataset.id)));
    $$(".editDetails").forEach((b) => (b.onclick = () => openSchemeForm(b.dataset.id)));
    $$(".addPhotos,.addPhotoTile").forEach((b) => (b.onclick = () => pickPhotos(b.dataset.id)));
    $$(".photoHero,.photoThumb").forEach((b) => (b.onclick = () => openPhoto(b.dataset.id, +b.dataset.i)));
    $$(".shareScheme").forEach((b) => (b.onclick = () => openShare(b.dataset.id)));
    $$(".editAreas").forEach((b) => (b.onclick = () => openAreas(b.dataset.id)));
    $$(".schemePaints").forEach((d) =>
      d.addEventListener("toggle", () => (d.open ? paintsOpen.add(d.dataset.id) : paintsOpen.delete(d.dataset.id))),
    );
    $$(".colourStrip").forEach(
      (b) =>
        (b.onclick = () => {
          const d = $(`.schemePaints[data-id="${b.dataset.id}"]`);
          if (!d) return;
          d.open = !d.open;
          if (d.open) d.scrollIntoView({ block: "nearest", behavior: "smooth" });
        }),
    );
    $$(".wgw").forEach((d) =>
      d.addEventListener("toggle", () => (d.open ? wgwOpen.add(d.dataset.id) : wgwOpen.delete(d.dataset.id))),
    );
    hydratePhotos(el);
    $$(".schemeWish").forEach(
      (b) =>
        (b.onclick = () => {
          const s = state.schemes.find((x) => x.id === b.dataset.id);
          if (!s) return;
          const add = s.paints.filter((r) => lookup(r) && !isOwned(r) && !onWish(r));
          state.wish.push(...add);
          save();
          toast(`Added ${add.length} to To Buy`, {
            label: "Undo",
            fn: () => {
              state.wish = state.wish.filter((r) => !add.includes(r));
              save();
            },
          });
        }),
    );
    $$(".chipRemove").forEach(
      (b) =>
        (b.onclick = () => {
          const s = state.schemes.find((x) => x.id === b.dataset.scheme);
          const ref = parseRef(b.dataset.ref);
          if (!s) return;
          const i = s.paints.indexOf(ref);
          s.paints = s.paints.filter((r) => r !== ref);
          save();
          const it = lookup(ref);
          toast(`Removed ${it ? it.name : "paint"} from ${s.name}`, {
            label: "Undo",
            fn: () => {
              if (!s.paints.includes(ref)) s.paints.splice(i, 0, ref);
              save();
            },
          });
        }),
    );
  }
  function newScheme(name, notes) {
    const s = { id: uid(), name, notes: notes || "", paints: [], photos: [], areas: [] };
    state.schemes.push(s);
    return s;
  }

  // ---------- Scheme picker ----------
  // One paint: tap a scheme to add or remove it, and the picker stays open.
  // Several paints: tap a scheme to add them all, and the picker closes.
  let pickRefs = [];
  function openPicker(refs) {
    pickRefs = refs.slice();
    renderPicker();
    $("#pickNewName").value = "";
    openModal("pickModal");
  }
  function renderPicker() {
    const many = pickRefs.length > 1;
    const one = !many && lookup(pickRefs[0]);
    $("#pickTitle").textContent = many ? `Add ${pickRefs.length} paints to a scheme` : "Add to scheme";
    $("#pickHint").textContent = many
      ? "Tap a scheme to add all the selected paints. Paints already in it are skipped."
      : `Tap a scheme to add or remove ${one ? one.name : "this paint"}.`;
    $("#pickList").innerHTML = state.schemes.length
      ? state.schemes
          .map((s) => {
            const sw = s.paints
              .slice(0, 6)
              .map(lookup)
              .filter(Boolean)
              .map((it) => `<i style="background:${it.bg || it.hex}"></i>`)
              .join("");
            const has = many ? pickRefs.every((r) => s.paints.includes(r)) : s.paints.includes(pickRefs[0]);
            return `<button type="button" class="pickRow${has ? " on" : ""}" data-id="${s.id}" aria-pressed="${has}"><span class="pickSw">${sw || "<i></i>"}</span><span class="pickName">${esc(s.name)}<small>${s.paints.length} paint${s.paints.length === 1 ? "" : "s"}</small></span><span class="pickCheck">${has ? "✓" : "+"}</span></button>`;
          })
          .join("")
      : '<p class="muted">No schemes yet. Create one below.</p>';
    $$("#pickList .pickRow").forEach((b) => (b.onclick = () => pickScheme(b.dataset.id)));
  }
  function afterPick() {
    if (current != null && $("#modal").classList.contains("open")) openPaint(current, true);
    if (editing && $("#customModal").classList.contains("open"))
      if ($("#cScheme")) $("#cScheme").textContent = schemeShort("c:" + editing);
  }
  function pickScheme(id) {
    const s = state.schemes.find((x) => x.id === id);
    if (!s) return;
    if (pickRefs.length > 1) {
      const add = pickRefs.filter((r) => !s.paints.includes(r));
      s.paints.push(...add);
      save();
      closeModal("pickModal");
      stopSelecting();
      toast(add.length ? `Added ${add.length} to ${s.name}` : `All already in ${s.name}`);
    } else {
      const r = pickRefs[0];
      const had = s.paints.includes(r);
      s.paints = had ? s.paints.filter((x) => x !== r) : [...s.paints, r];
      save();
      renderPicker();
      afterPick();
      toast(had ? `Removed from ${s.name}` : `Added to ${s.name}`);
    }
  }
  $("#pickNew").onsubmit = (e) => {
    e.preventDefault();
    const n = $("#pickNewName").value.trim();
    if (!n) return $("#pickNewName").focus();
    const s = newScheme(n);
    $("#pickNewName").value = "";
    pickScheme(s.id);
  };

  // ---------- To Buy (shopping list) ----------
  // state.wish holds refs: a Citadel id, or "c:<id>" for another brand's paint.
  function onWish(ref) {
    return state.wish.includes(ref);
  }
  function toggleWish(ref) {
    state.wish = onWish(ref) ? state.wish.filter((r) => r !== ref) : [...state.wish, ref];
    save();
  }
  function isOwned(ref) {
    if (typeof ref === "number") {
      const p = PAINTS.find((x) => x.id === ref);
      return !!(state.owned[ref] || (p && altOwned(p)));
    }
    const c = state.custom.find((x) => customRef(x) === ref);
    return !!(c && c.qty > 0);
  }
  // Short alternative lines for the list, so you can grab a substitute if the store is out.
  function altLine(p) {
    const alts = Object.entries(p.alts || {}).filter((x) => x[1]);
    return alts.length
      ? `<span class="wishAlts">Or: ${alts.map(([b, n]) => `${esc(n)} <i>${brandAbbr(b)}</i>`).join(" · ")}</span>`
      : "";
  }
  function haveLine(p) {
    const mine = state.custom.filter(
      (c) => c.qty > 0 && (c.link === p.id || (p.alts && p.alts[c.brand] && norm(p.alts[c.brand]) === norm(c.name))),
    );
    return mine.length
      ? `<span class="wishHave">≈ You already own ${mine.map((c) => `${esc(c.name)} (${esc(c.brand)})`).join(", ")}</span>`
      : "";
  }
  function wishGroups() {
    const items = state.wish.map(lookup).filter(Boolean);
    const groups = [];
    types.forEach((t) => {
      const list = items.filter((it) => it.p && it.p.type === t).sort((a, b) => byHue(a.p, b.p));
      if (list.length) groups.push({ title: `Citadel ${t}`, list });
    });
    const others = items.filter((it) => it.custom);
    [...new Set(others.map((it) => it.brand))].sort().forEach((b) => {
      groups.push({
        title: b,
        list: others.filter((it) => it.brand === b).sort((a, c) => a.name.localeCompare(c.name)),
      });
    });
    return groups;
  }
  function renderWish() {
    const n = state.wish.filter((r) => lookup(r)).length;
    $("#wishCount").textContent = n || "";
    $("#shareList").disabled = !n;
    const groups = wishGroups();
    $("#wishList").innerHTML = groups.length
      ? groups
          .map(
            (g) =>
              `<h4 class="chipGroup">${esc(g.title)} <span>${g.list.length}</span></h4><div class="wishGroup">${g.list
                .map((it) => {
                  const sub = it.p
                    ? `${altLine(it.p)}${haveLine(it.p)}`
                    : it.custom.link != null && PAINTS.find((x) => x.id === it.custom.link)
                      ? `<span class="wishAlts">Alternative to Citadel ${esc(PAINTS.find((x) => x.id === it.custom.link).name)}</span>`
                      : "";
                  return `<div class="wishRow"><button type="button" class="wishOpen" data-ref="${it.ref}"><span class="wishSw" style="background:${it.bg || it.hex}"></span><span class="wishText"><b>${esc(it.name)}</b><small>${it.p ? `Citadel ${it.p.range}` : esc(it.brand)}</small></span></button><button type="button" class="gotIt" data-ref="${it.ref}" aria-label="Got ${esc(it.name)}">✓ Got it</button><button type="button" class="wishRemove" data-ref="${it.ref}" aria-label="Remove ${esc(it.name)} from To Buy">×</button>${sub ? `<div class="wishSub">${sub}</div>` : ""}</div>`;
                })
                .join("")}</div>`,
          )
          .join("")
      : '<p class="muted wishEmpty">Your list is empty. Add paints with “+ To buy” on any paint, the To buy button in Select mode, “+ Add unowned paints” on a scheme, or “+ Add” above.</p>';
    $$("#wishList .wishOpen").forEach((b) => (b.onclick = () => openRef(parseRef(b.dataset.ref))));
    $$("#wishList .wishRemove").forEach(
      (b) =>
        (b.onclick = () => {
          const r = parseRef(b.dataset.ref),
            i = state.wish.indexOf(r);
          state.wish.splice(i, 1);
          save();
          toast("Removed from To Buy", {
            label: "Undo",
            fn: () => {
              state.wish.splice(i, 0, r);
              save();
            },
          });
        }),
    );
    $$("#wishList .gotIt").forEach((b) => (b.onclick = () => gotIt(parseRef(b.dataset.ref))));
  }
  // Bought it: count it as owned (+1) and take it off the list, with Undo for mis-taps.
  function gotIt(r) {
    const i = state.wish.indexOf(r);
    if (i < 0) return;
    let undo;
    if (typeof r === "number") {
      const before = state.owned[r];
      state.owned[r] = (before || 0) + 1;
      undo = () => (before ? (state.owned[r] = before) : delete state.owned[r]);
    } else {
      const c = state.custom.find((x) => customRef(x) === r);
      const before = c.qty;
      c.qty = (c.qty || 0) + 1;
      undo = () => (c.qty = before);
    }
    state.wish.splice(i, 1);
    save();
    const it = lookup(r);
    toast(`${it ? it.name : "Paint"} moved to My Paints`, {
      label: "Undo",
      fn: () => {
        undo();
        state.wish.splice(i, 0, r);
        save();
      },
    });
  }
  function listText() {
    const lines = ["Paint Forge: to buy", ""];
    wishGroups().forEach((g) => {
      lines.push(g.title);
      g.list.forEach((it) => {
        let l = `- ${it.name}`;
        if (it.p) {
          const alts = Object.entries(it.p.alts || {}).filter((x) => x[1]);
          if (alts.length) l += ` (or ${alts.map(([b, n]) => `${b} ${n}`).join("; ")})`;
        }
        lines.push(l);
      });
      lines.push("");
    });
    return lines.join("\n").trim();
  }
  $("#shareList").onclick = async () => {
    const text = listText();
    try {
      if (navigator.share) return await navigator.share({ title: "Paint Forge: to buy", text });
    } catch (e) {
      if (e && e.name === "AbortError") return;
    }
    try {
      await navigator.clipboard.writeText(text);
      toast("List copied. Paste it into a note or message.");
    } catch (e) {
      toast("Couldn't share the list on this device");
    }
  };
  $("#addWish").onclick = () => openCustom(null, null, true);

  // ---------- Select mode ----------
  let selecting = false;
  const selected = new Set();
  function startSelecting() {
    selecting = true;
    document.body.classList.add("selecting");
    $$(".selectToggle").forEach((b) => (b.textContent = "Done"));
    updateSelBar();
  }
  function stopSelecting() {
    selecting = false;
    selected.clear();
    editScheme = null;
    document.body.classList.remove("selecting", "schemeEditing");
    $$(".selectToggle").forEach((b) => (b.textContent = "Select"));
    $$(".prow.sel").forEach((b) => b.classList.remove("sel"));
    updateSelBar();
  }
  function toggleSelect(ref, el) {
    selected.has(ref) ? selected.delete(ref) : selected.add(ref);
    // Same paint can appear in Library and My Paints; keep both tiles in step.
    $$(`.prow[data-ref="${ref}"]`).forEach((b) => b.classList.toggle("sel", selected.has(ref)));
    updateSelBar();
  }
  function updateSelBar() {
    const n = selected.size;
    $("#selBar").classList.toggle("show", selecting);
    const es = editScheme && state.schemes.find((x) => x.id === editScheme);
    $("#selCount").innerHTML = es
      ? `<small>Choosing paints for</small>${esc(es.name)} · ${n}`
      : n
        ? `${n} selected`
        : "Tap paints to select";
    $("#selWish").disabled = !n;
    const anyCit = [...selected].some((r) => typeof r === "number" && !state.owned[r]);
    $("#selOwned").disabled = !anyCit;
  }
  $$(".selectToggle").forEach((b) => (b.onclick = () => (selecting ? stopSelecting() : startSelecting())));
  $("#selDone").onclick = stopSelecting;

  // ---------- Editing a scheme's paints ----------
  // Opens the Library in select mode with the scheme's paints already ticked. Tick or untick
  // paints (search, filters, By hue and My Paints all work), then Save.
  let editScheme = null;
  const TITLES = { library: "Library", owned: "My Paints", shopping: "To Buy", schemes: "Schemes", backup: "Backup" };
  function setTitle(tab) {
    $("#screenTitle").textContent = TITLES[tab] || "Paint Forge";
  }
  function goTab(tab) {
    setTitle(tab);
    $$("nav button,.tab").forEach((x) => x.classList.remove("active"));
    const nb = $(`nav button[data-tab="${tab}"]`);
    if (nb) nb.classList.add("active");
    $("#" + tab).classList.add("active");
    window.scrollTo(0, 0);
  }
  function editSchemePaints(id) {
    const s = state.schemes.find((x) => x.id === id);
    if (!s) return;
    if (selecting) stopSelecting();
    goTab("library");
    selected.clear();
    s.paints.forEach((r) => lookup(r) && selected.add(r));
    editScheme = id;
    startSelecting();
    document.body.classList.add("schemeEditing");
    renderLibrary();
    renderOwned();
    updateSelBar();
  }
  function finishSchemeEdit(keep) {
    const s = editScheme && state.schemes.find((x) => x.id === editScheme);
    const id = editScheme;
    if (keep && s) {
      // Keep existing paints in their order, then append newly ticked ones.
      const sel = [...selected];
      s.paints = [...s.paints.filter((r) => selected.has(r)), ...sel.filter((r) => !s.paints.includes(r))];
    }
    stopSelecting();
    if (keep && s) save();
    goTab("schemes");
    const card = id && $(`.scheme[data-id="${id}"]`);
    if (card) card.scrollIntoView({ block: "start" });
    if (keep && s) toast(`Saved ${s.name}: ${s.paints.length} paint${s.paints.length === 1 ? "" : "s"}`);
  }
  $("#selSave").onclick = () => finishSchemeEdit(true);
  $("#selCancel").onclick = () => finishSchemeEdit(false);
  $("#selWish").onclick = () => {
    const add = [...selected].filter((r) => !onWish(r));
    state.wish.push(...add);
    save();
    stopSelecting();
    toast(add.length ? `Added ${add.length} to To Buy` : "Already on To Buy");
  };
  $("#selOwned").onclick = () => {
    let n = 0;
    selected.forEach((r) => {
      if (typeof r === "number" && !state.owned[r]) {
        state.owned[r] = 1;
        n++;
      }
    });
    save();
    toast(n ? `Marked ${n} Citadel paint${n > 1 ? "s" : ""} owned` : "Already owned");
    updateSelBar();
  };

  // ---------- App shell ----------
  function renderAll() {
    renderLibrary();
    renderOwned();
    renderWish();
    renderSchemes();
    if (selecting) updateSelBar();
  }
  $$("nav button").forEach(
    (b) =>
      (b.onclick = () => {
        $$("nav button,.tab").forEach((x) => x.classList.remove("active"));
        b.classList.add("active");
        $("#" + b.dataset.tab).classList.add("active");
        setTitle(b.dataset.tab);
        if (selecting && !["library", "owned"].includes(b.dataset.tab)) stopSelecting();
        window.scrollTo(0, 0);
      }),
  );
  $("#backupBtn").onclick = () => {
    $$("nav button,.tab").forEach((x) => x.classList.remove("active"));
    $("#backup").classList.add("active");
    setTitle("backup");
    if (selecting) stopSelecting();
    window.scrollTo(0, 0);
  };
  $("#search").addEventListener("input", renderLibrary);
  // One form for new schemes and for editing an existing scheme's name and notes.
  let detailsId = null;
  function openSchemeForm(id) {
    const s = id && state.schemes.find((x) => x.id === id);
    detailsId = s ? s.id : null;
    $("#schemeName").value = s ? s.name : "";
    $("#schemeNotes").value = s ? s.notes || "" : "";
    $("#schemeFormTitle").textContent = s ? "Edit scheme" : "New paint scheme";
    $("#schemeSubmit").textContent = s ? "Save changes" : "Create scheme";
    $("#schemeDelete").hidden = !s;
    const sel = $("#schemeCopy");
    sel.innerHTML =
      '<option value="">Blank scheme</option>' +
      state.schemes.map((x) => `<option value="${x.id}">Copy of ${esc(x.name)}</option>`).join("");
    $("#schemeCopyWrap").hidden = !!s || !state.schemes.length;
    $("#schemeCopyHint").hidden = true;
    openModal("schemeModal");
    if (s && !s.notes) setTimeout(() => $("#schemeNotes").focus(), 250);
  }
  $("#newScheme").onclick = () => openSchemeForm(null);
  $("#schemeDelete").onclick = () => {
    const i = state.schemes.findIndex((x) => x.id === detailsId);
    if (i < 0) return;
    const [gone] = state.schemes.splice(i, 1);
    detailsId = null;
    closeModal("schemeModal");
    save();
    toast(`Deleted ${gone.name}`, {
      label: "Undo",
      fn: () => {
        state.schemes.splice(i, 0, gone);
        save();
      },
    });
  };
  let autoFill = { name: "", notes: "" };
  $("#schemeCopy").onchange = () => {
    const src = state.schemes.find((x) => x.id === $("#schemeCopy").value);
    $("#schemeCopyHint").hidden = !src;
    const nm = $("#schemeName"),
      nt = $("#schemeNotes");
    // Fill the name and notes from the source, without overwriting anything typed by hand.
    if (!nm.value.trim() || nm.value === autoFill.name) nm.value = autoFill.name = src ? `${src.name} (copy)` : "";
    if (!nt.value.trim() || nt.value === autoFill.notes) nt.value = autoFill.notes = src ? src.notes || "" : "";
  };
  $("#schemeForm").onsubmit = (e) => {
    e.preventDefault();
    let n = $("#schemeName").value.trim();
    if (!n) return;
    if (detailsId) {
      const es = state.schemes.find((x) => x.id === detailsId);
      detailsId = null;
      closeModal("schemeModal");
      if (!es) return;
      es.name = n;
      es.notes = $("#schemeNotes").value.trim();
      save();
      toast(`Saved ${es.name}`);
      return;
    }
    const s = newScheme(n, $("#schemeNotes").value.trim());
    const src = state.schemes.find((x) => x.id === $("#schemeCopy").value);
    if (src) {
      s.paints = src.paints.slice();
      s.areas = src.areas.map((a) => ({ id: uid(), name: a.name, steps: a.steps.map((st) => ({ ...st })) }));
      // keep the copy right after its source
      state.schemes.splice(state.schemes.indexOf(s), 1);
      state.schemes.splice(state.schemes.indexOf(src) + 1, 0, s);
    }
    e.target.reset();
    autoFill = { name: "", notes: "" };
    closeModal("schemeModal");
    save();
    editSchemePaints(s.id);
    toast(src ? `Copied ${src.name}. Adjust the paints, then tap Save` : `Pick paints for ${s.name}, then tap Save`);
  };
  $("#theme").onclick = () => {
    state.dark = !state.dark;
    document.body.classList.toggle("dark", state.dark);
    save();
  };
  $("#export").onclick = async () => {
    let out = state;
    const ids = state.schemes.flatMap((x) => x.photos);
    if ($("#exportPhotos").checked && ids.length) {
      toast("Preparing backup with photos…");
      const photos = {};
      for (const id of ids) {
        const rec = await PhotoDB.get(id);
        if (rec) photos[id] = await toDataUrl(rec.full);
      }
      out = { ...state, photos };
    }
    const day = new Date().toISOString().slice(0, 10);
    const file = new File([JSON.stringify(out, null, 2)], `paint-forge-backup-${day}.json`, { type: "application/json" });
    // v2.4.3: on phones, open the share sheet (Save to Files sits in its list) instead of a download preview.
    const share = async () => {
      try {
        await navigator.share({ files: [file], title: "Paint Forge backup" });
        return "done";
      } catch (e) {
        if (e.name === "AbortError") return "done";
        if (e.name === "NotAllowedError") return "retry"; // the tap expired while photos were prepared
        return "fail";
      }
    };
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      const r = await share();
      if (r === "done") return;
      if (r === "retry") return toast("Backup ready", { label: "Save", fn: share });
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(file);
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  // A scheme file adds schemes (and any other-brand paints they need) without touching anything else.
  // Citadel paints are named, so the file works whatever ids this copy of the app uses.
  async function importSchemePack(pack) {
    const byName = new Map(PAINTS.map((p) => [p.name.toLowerCase(), p.id]));
    const keyRef = {};
    const added = { schemes: [], paints: 0, photos: 0, missing: [] };
    (pack.custom || []).forEach((cp) => {
      const hit = state.custom.find(
        (c) => c.brand.toLowerCase() === String(cp.brand).toLowerCase() && c.name.toLowerCase() === String(cp.name).toLowerCase(),
      );
      if (hit) {
        keyRef[cp.key] = "c:" + hit.id;
        return;
      }
      const c = {
        id: uid(),
        brand: String(cp.brand || "Other"),
        name: String(cp.name || "Paint"),
        hex: /^#[0-9a-f]{6}$/i.test(cp.hex || "") ? cp.hex : "#888888",
        family: families.includes(cp.family) ? cp.family : "Brown",
        qty: Math.max(0, parseInt(cp.qty, 10) || 0),
        notes: String(cp.notes || ""),
        link: cp.link ? byName.get(String(cp.link).toLowerCase()) || null : null,
      };
      state.custom.push(c);
      keyRef[cp.key] = "c:" + c.id;
      added.paints++;
    });
    const ref = (name) => {
      const n = String(name || "");
      if (n.startsWith("custom:")) return keyRef[n.slice(7)] || null;
      const id = byName.get(n.toLowerCase());
      if (id === undefined) added.missing.push(n);
      return id === undefined ? null : id;
    };
    for (const sp of pack.schemes || []) {
      let name = String(sp.name || "Imported scheme");
      if (state.schemes.some((x) => x.name.toLowerCase() === name.toLowerCase())) name += " (imported)";
      const paints = [...new Set((sp.paints || []).map(ref).filter((r) => r !== null))];
      const areas = (sp.areas || []).map((a) => ({
        id: uid(),
        name: String(a.name || "Area"),
        steps: (a.steps || [])
          .map((st) => ({ ref: ref(st.paint), role: ROLES.includes(st.role) ? st.role : "Base", note: String(st.note || "") }))
          .filter((st) => st.ref !== null),
      }));
      // every paint used in an area belongs to the scheme too
      areas.forEach((a) => a.steps.forEach((st) => paints.includes(st.ref) || paints.push(st.ref)));
      // Photos travel in the file as image data URLs (v2.4.1)
      const photos = [];
      for (const u of Array.isArray(sp.photos) ? sp.photos : []) {
        if (typeof u !== "string" || !u.startsWith("data:image/")) continue;
        try {
          const img = await loadImage(u);
          const rec = { id: uid(), full: await shrink(img, 2048, 0.86), thumb: await shrink(img, 480, 0.8) };
          await PhotoDB.put(rec);
          photos.push(rec.id);
          added.photos++;
        } catch (err) {
          console.warn("pack photo failed", err);
        }
      }
      state.schemes.push({ id: uid(), name, notes: String(sp.notes || ""), paints, photos, areas });
      added.schemes.push(name);
    }
    return added;
  }
  $("#import").onchange = async (e) => {
    let raw;
    try {
      raw = JSON.parse(await e.target.files[0].text());
    } catch {
      raw = null;
    }
    if (raw && raw.kind === "paintForgeSchemes") {
      e.target.value = "";
      const n = (raw.schemes || []).length;
      if (!confirm(`Add ${n} scheme${n === 1 ? "" : "s"} from this file? Everything you already have stays as it is.`)) return;
      const r = await importSchemePack(raw);
      save();
      goTab("schemes");
      toast(
        `Added ${r.schemes.join(", ")}${r.paints ? ` and ${r.paints} other-brand paint${r.paints === 1 ? "" : "s"}` : ""}` +
          (r.photos ? ` with ${r.photos} photo${r.photos === 1 ? "" : "s"}` : "") +
          (r.missing.length ? `. Not found: ${[...new Set(r.missing)].join(", ")}` : ""),
      );
      return;
    }
    try {
      let x = normalise(raw);
      if (!x) throw 0;
      const photos = x.photos || {};
      delete x.photos;
      for (const [id, u] of Object.entries(photos)) {
        const blob = await fromDataUrl(u);
        const img = await loadImage(u);
        await PhotoDB.put({ id, full: blob, thumb: await shrink(img, 480, 0.8) });
      }
      // Drop references to photos that aren't in this file and aren't on this device.
      const have = new Set(await PhotoDB.keys());
      x.schemes.forEach((sc) => (sc.photos = sc.photos.filter((id) => have.has(id))));
      state = x;
      document.body.classList.toggle("dark", !!state.dark);
      save();
      cleanPhotos();
      toast("Backup imported");
    } catch {
      alert("That file is not a valid Paint Forge backup.");
    }
    e.target.value = "";
  };
  $("#reset").onclick = () => {
    if (confirm("Delete inventory, other-brand paints, schemes and your To Buy list from this browser?")) {
      state = blank();
      PhotoDB.clear().catch(() => {});
      save();
    }
  };
  $("#appVersion").textContent = "v" + APP_VERSION;
  renderAll();
  cleanPhotos();
})();
