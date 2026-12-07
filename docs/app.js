(() => {
  const FAV_KEY = "kw_favs";
  let data = null, mode = "fav";
  const favs = new Set(JSON.parse(localStorage.getItem(FAV_KEY) || "[]"));
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const saveFavs = () => localStorage.setItem(FAV_KEY, JSON.stringify([...favs]));
  const kindClass = { "休業": "", "時短": "short", "売り切れ": "soldout" };
  const ntfyUrl = (t) => "https://ntfy.sh/" + encodeURIComponent(t);

  function toast(msg) {
    const t = $("toast"); t.textContent = msg; t.hidden = false;
    clearTimeout(toast.h); toast.h = setTimeout(() => (t.hidden = true), 2500);
  }

  function fmt(iso) {
    const d = new Date(iso);
    const w = "日月火水木金土"[d.getDay()];
    return `${d.getMonth() + 1}/${d.getDate()}(${w}) ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  }

  function isRecent(n) { return (Date.now() - new Date(n.at)) / 864e5 <= 3; }

  function card(s) {
    const fav = favs.has(s.id);
    const recent = s.notices.length && isRecent(s.notices[0]);
    let body = "";
    if (s.notices.length) {
      body = s.notices.slice(0, fav ? 3 : 1).map((n) => `
        <div class="notice">
          ${n.kinds.map((k) => `<span class="badge ${kindClass[k] || ""}">${esc(k)}</span>`).join("")}
          <span class="when">${fmt(n.at)} の投稿</span>
          <p>${esc(n.text)}</p>
          ${n.url ? `<a href="${esc(n.url)}" target="_blank" rel="noopener" class="muted">元の投稿を見る ↗</a>` : ""}
        </div>`).join("");
    } else if (s.status === "ok") {
      body = `<p class="muted">この3週間、休業などのお知らせは見つかっていません。</p>`;
    } else if (s.status === "no_ig" || s.status === "unavailable") {
      body = `<p class="muted">このお店のInstagramは自動取得できないため、お知らせは表示されません。</p>`;
    } else {
      body = `<p class="muted">まだ取得できていません。</p>`;
    }
    if (s.image_post) {
      body += `<p class="muted">📷 最近、画像だけの投稿がありました（告知かもしれません）。<a href="${esc(s.image_post.url)}" target="_blank" rel="noopener">見る ↗</a></p>`;
    }
    const links = [];
    if (s.ig) links.push(`<a href="https://www.instagram.com/${esc(s.ig)}/" target="_blank" rel="noopener">Instagram</a>`);
    if (s.x) links.push(`<a href="https://x.com/${esc(s.x)}" target="_blank" rel="noopener">X</a>`);
    if (fav && s.topic) links.push(`<button data-topic="${esc(s.topic)}">🔔 通知を受け取る</button>`);
    return `<div class="card ${recent ? "alert" : ""}" id="card-${esc(s.id)}">
      <div class="row"><span class="name">${esc(s.name)}</span>
        <button class="star ${fav ? "on" : ""}" data-fav="${esc(s.id)}" aria-label="お気に入り">${fav ? "★" : "☆"}</button></div>
      ${body}
      <div class="actions">${links.join("")}</div></div>`;
  }

  let map = null, layer = null;
  function renderMap(shops) {
    const el = $("map");
    el.hidden = mode === "help";
    if (mode === "help" || !window.L) return;
    if (!map) {
      map = L.map(el, { scrollWheelZoom: false }).setView([35.7035, 139.5795], 16);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map);
      const lg = L.control({ position: "bottomleft" });
      lg.onAdd = () => { const d = L.DomUtil.create("div", "legend leaflet-bar"); d.style.background = "#fff"; d.style.padding = "2px 8px";
        d.innerHTML = '<i style="background:#d9534f"></i>3日以内にお知らせ<i style="background:#9aa0a6"></i>なし<i style="background:#fff;box-shadow:0 0 0 2px #f5b301"></i>お気に入り'; return d; };
      lg.addTo(map);
    }
    if (layer) layer.remove();
    layer = L.layerGroup().addTo(map);
    const pts = [];
    for (const s of shops) {
      if (s.lat == null || s.lng == null) continue;
      const recent = s.notices.length && isRecent(s.notices[0]);
      const cls = "pin" + (recent ? " alert" : "") + (favs.has(s.id) ? " fav" : "");
      const icon = L.divIcon({ className: "", html: `<div class="${cls}"></div>`, iconSize: [20, 20], iconAnchor: [10, 10] });
      const n = s.notices[0];
      const html = `<b>${esc(s.name)}</b><br>` + (n
        ? `${n.kinds.map((k) => `<span class="badge ${kindClass[k] || ""}">${esc(k)}</span>`).join("")}<span class="muted">${fmt(n.at)}</span><br>${esc(n.text.slice(0, 60))}…`
        : `<span class="muted">最近のお知らせなし</span>`) + `<br><a href="#card-${esc(s.id)}" data-jump="${esc(s.id)}">詳しく見る ↓</a>`;
      L.marker([s.lat, s.lng], { icon, zIndexOffset: recent ? 1000 : 0 }).bindPopup(html).addTo(layer);
      pts.push([s.lat, s.lng]);
    }
    if (pts.length) map.fitBounds(pts, { padding: [24, 24], maxZoom: 17 });
    setTimeout(() => map.invalidateSize(), 0);
  }

  function render() {
    $("list").hidden = mode === "help"; $("help").hidden = mode !== "help";
    for (const [id, m] of [["tab-fav", "fav"], ["tab-all", "all"], ["tab-help", "help"]]) $(id).classList.toggle("active", mode === m);
    if (!data || mode === "help") { $("map").hidden = true; return; }
    let shops = data.shops.slice();
    // 最近お知らせがあるお店を上に
    shops.sort((a, b) => (b.notices[0]?.at || "").localeCompare(a.notices[0]?.at || ""));
    if (mode === "fav") shops = shops.filter((s) => favs.has(s.id));
    renderMap(shops);
    $("list").innerHTML = shops.length ? shops.map(card).join("")
      : `<div class="empty">まだお気に入りがありません。<br>「すべてのお店」で ☆ を押して追加してください。</div>`;
  }

  document.addEventListener("click", async (e) => {
    const f = e.target.closest("[data-fav]");
    if (f) { const id = f.dataset.fav; favs.has(id) ? favs.delete(id) : favs.add(id); saveFavs(); render(); toast(favs.has(id) ? "お気に入りに追加しました" : "お気に入りから外しました"); return; }
    const jmp = e.target.closest("[data-jump]");
    if (jmp) { e.preventDefault(); const c = $("card-" + jmp.dataset.jump); if (c) { c.scrollIntoView({ behavior: "smooth", block: "center" }); c.classList.remove("flash"); void c.offsetWidth; c.classList.add("flash"); } return; }
    const t = e.target.closest("[data-topic]");
    if (t) {
      try { await navigator.clipboard.writeText(t.dataset.topic); toast("通知チャンネル名をコピーしました。ntfyアプリで「＋」→貼り付け"); }
      catch { prompt("ntfyアプリで「＋」を押して、このチャンネル名を入れてください", t.dataset.topic); }
    }
  });
  $("tab-fav").onclick = () => { mode = "fav"; render(); };
  $("tab-all").onclick = () => { mode = "all"; render(); };
  $("tab-help").onclick = () => { mode = "help"; render(); };

  fetch("data.json?" + Date.now()).then((r) => r.json()).then((d) => {
    data = d;
    $("updated").textContent = `（最終更新 ${fmt(d.updated)}）`;
    if (d.all_topic) $("all-topic-box").innerHTML = `全店まとめて受け取るチャンネル：<code>${esc(d.all_topic)}</code> <a href="${ntfyUrl(d.all_topic)}" target="_blank" rel="noopener">ブラウザで開く ↗</a>`;
    if (!favs.size) mode = "all";
    render();
  }).catch(() => { $("list").innerHTML = `<div class="empty">データを読み込めませんでした。</div>`; });
})();
