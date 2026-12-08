(() => {
  const FAV_KEY = "kw_favs";
  let kanaRow = "あ", data = null, mode = "fav", query = "", genre = "", onlyAlert = false, onlyOpen = false, sortBy = "kana";
  const favs = new Set(JSON.parse(localStorage.getItem(FAV_KEY) || "[]"));
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const saveFavs = () => localStorage.setItem(FAV_KEY, JSON.stringify([...favs]));
  const kindClass = { "休業": "", "時短": "short", "売り切れ": "soldout" };
  const ntfyUrl = (t) => "https://ntfy.sh/" + encodeURIComponent(t);
  const ROWS = [["あ", "あいうえおぁぃぅぇぉゔ"], ["か", "かきくけこがぎぐげご"], ["さ", "さしすせそざじずぜぞ"], ["た", "たちつてとだぢづでどっ"],
    ["な", "なにぬねの"], ["は", "はひふへほばびぶべぼぱぴぷぺぽ"], ["ま", "まみむめも"], ["や", "やゆよゃゅょ"], ["ら", "らりるれろ"], ["わ", "わをんゎ"]];

  // ひらがな・カタカナ・全角半角・大文字小文字の違いを無視して比べる
  const norm = (s) => String(s || "").normalize("NFKC").toLowerCase()
    .replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60)).replace(/[\s・\-ー_/.!！]/g, "");
  // ひらがな→ローマ字（ゆれを吸収した形）
  const KR = {"きゃ":"kya","きゅ":"kyu","きょ":"kyo","しゃ":"sya","しゅ":"syu","しぇ":"sye","しょ":"syo","ちゃ":"tya","ちゅ":"tyu","ちぇ":"tye","ちょ":"tyo","にゃ":"nya","にゅ":"nyu","にょ":"nyo","ひゃ":"hya","ひゅ":"hyu","ひょ":"hyo","みゃ":"mya","みゅ":"myu","みょ":"myo","りゃ":"rya","りゅ":"ryu","りょ":"ryo","ぎゃ":"gya","ぎゅ":"gyu","ぎょ":"gyo","じゃ":"zya","じゅ":"zyu","じぇ":"zye","じょ":"zyo","びゃ":"bya","びゅ":"byu","びょ":"byo","ぴゃ":"pya","ぴゅ":"pyu","ぴょ":"pyo","ふぁ":"ha","ふぃ":"hi","ふぇ":"he","ふぉ":"ho","てぃ":"ti","でぃ":"di","うぃ":"wi","うぇ":"we","うぉ":"wo","ゔぁ":"ba","ゔぃ":"bi","ゔぇ":"be","ゔぉ":"bo",
    "あ":"a","い":"i","う":"u","え":"e","お":"o","か":"ka","き":"ki","く":"ku","け":"ke","こ":"ko","さ":"sa","し":"si","す":"su","せ":"se","そ":"so","た":"ta","ち":"ti","つ":"tu","て":"te","と":"to","な":"na","に":"ni","ぬ":"nu","ね":"ne","の":"no","は":"ha","ひ":"hi","ふ":"hu","へ":"he","ほ":"ho","ま":"ma","み":"mi","む":"mu","め":"me","も":"mo","や":"ya","ゆ":"yu","よ":"yo","ら":"ra","り":"ri","る":"ru","れ":"re","ろ":"ro","わ":"wa","を":"o","ん":"n",
    "が":"ga","ぎ":"gi","ぐ":"gu","げ":"ge","ご":"go","ざ":"za","じ":"zi","ず":"zu","ぜ":"ze","ぞ":"zo","だ":"da","ぢ":"zi","づ":"zu","で":"de","ど":"do","ば":"ba","び":"bi","ぶ":"bu","べ":"be","ぼ":"bo","ぱ":"pa","ぴ":"pi","ぷ":"pu","ぺ":"pe","ぽ":"po","ゔ":"bu","ぁ":"a","ぃ":"i","ぅ":"u","ぇ":"e","ぉ":"o","ゃ":"ya","ゅ":"yu","ょ":"yo","ゎ":"wa"};
  // ローマ字の書き方のゆれ（shi/si, chi/ti, fu/hu, ji/zi, 伸ばす音, 小さいっ）をそろえる
  const romaFold = (r) => r.replace(/sh(?=[aiueo])/g, (m) => "sy").replace(/si/g, "si").replace(/ch(?=[aiueo])/g, "ty").replace(/tsu/g, "tu").replace(/f(?=[aiueo])/g, "h")
    .replace(/j(?=[aiueo])/g, "zy").replace(/zyi/g, "zi").replace(/syi/g, "si").replace(/tyi/g, "ti").replace(/v/g, "b").replace(/l/g, "r").replace(/c(?=[aou])/g, "k").replace(/m(?=[bp])/g, "n")
    .replace(/ou/g, "o").replace(/ei/g, "e").replace(/([a-z])\1+/g, "$1").replace(/h(?=$|[^aiueoy])/g, "");
  const toRoma = (h) => { let o = ""; for (let i = 0; i < h.length; i++) { const two = KR[h.slice(i, i + 2)]; if (two) { o += two; i++; continue; } o += h[i] === "っ" ? "" : (KR[h[i]] ?? h[i]); } return romaFold(o); };
  const searchKey = (s) => s._key || (s._key = [norm(s.name), norm(s.yomi), norm(s.genre), norm(s.ig), toRoma(norm(s.yomi)), toRoma(norm(s.genre)), toRoma(norm(s.name)), romaFold(norm(s.ig))].join("|"));
  const matchQ = (s, q) => q.split(/\s+/).filter(Boolean).every((w) => { const n = norm(w); const k = searchKey(s); return k.includes(n) || (n.length >= 2 && k.includes(toRoma(n))); });
  const rowOf = (s) => { const c = norm(s.yomi || s.name)[0] || ""; for (const [h, cs] of ROWS) if (cs.includes(c)) return h; return "英数"; };

  function toast(msg) {
    const t = $("toast"); t.textContent = msg; t.hidden = false;
    clearTimeout(toast.h); toast.h = setTimeout(() => (t.hidden = true), 2500);
  }
  function fmt(iso) {
    const d = new Date(iso);
    const w = "日月火水木金土"[d.getDay()];
    return `${d.getMonth() + 1}/${d.getDate()}(${w}) ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  }
  // ---------- 通常の営業時間（Googleマップより） ----------
  const WD = ["日", "月", "火", "水", "木", "金", "土"];
  const jstNow = () => { const d = new Date(Date.now() + (new Date().getTimezoneOffset() + 540) * 60000); return d; };
  const toMin = (t) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
  function ranges(txt) {
    if (!txt) return null;
    if (/24時間/.test(txt)) return [[0, 1440]];
    const out = [];
    for (const m of txt.matchAll(/(\d{1,2}:\d{2})〜(\d{1,2}:\d{2})/g)) { let a = toMin(m[1]), b = toMin(m[2]); if (b <= a) b += 1440; out.push([a, b]); }
    return out;
  }
  // いま営業中か: true / false / null(不明)
  function openNow(s) {
    if (!s.hours) return null;
    const d = jstNow(), now = d.getHours() * 60 + d.getMinutes();
    const today = ranges(s.hours[WD[d.getDay()]]), yest = ranges(s.hours[WD[(d.getDay() + 6) % 7]]);
    if (today === null && yest === null) return null;
    if ((today || []).some(([a, b]) => now >= a && now < b)) return true;
    if ((yest || []).some(([a, b]) => b > 1440 && now + 1440 < b)) return true;
    return false;
  }
  const SRC = { places: "Googleマップ（公式API）", places_sweep: "Googleマップ（公式API）", ig: "お店のInstagramプロフィール", web: "お店の掲載ページ" };
  function hoursHtml(s) {
    if (!s.hours) return s.hours_note ? `<p class="hours muted">🕒 ${esc(s.hours_note)}</p>` : "";
    const d = jstNow(), w = WD[d.getDay()], t = s.hours[w] || "情報なし", o = openNow(s);
    const dc = (v) => v === "定休日" ? ' class="holiday"' : "";
    const week = ["月", "火", "水", "木", "金", "土", "日"].map((x) => `<tr class="${x === w ? "today" : ""}"><th>${x}</th><td${dc(s.hours[x])}>${esc(s.hours[x] || "—")}</td></tr>`).join("");
    return `<details class="hours"><summary>🕒 今日(${w}) <span${dc(t)}>${esc(t)}</span></summary><table>${week}</table><p class="muted">通常の営業時間です（${esc(SRC[s.hours_src] || "Googleマップ・お店のプロフィール")}より${s.hours_from ? "。" + esc(s.hours_from) : ""}）。臨時休業などは上のお知らせを確認してください。</p></details>`;
  }
  const isRecent = (n) => (Date.now() - new Date(n.at)) / 864e5 <= 3;
  const hasAlert = (s) => s.notices.length && isRecent(s.notices[0]);

  function card(s) {
    const fav = favs.has(s.id);
    let body = "";
    if (s.notices.length) {
      body = s.notices.slice(0, fav ? 3 : 1).map((n) => `
        <div class="notice">
          ${n.kinds.map((k) => `<span class="badge ${kindClass[k] || ""}">${esc(k)}</span>`).join("")}
          <span class="when">${fmt(n.at)} の投稿</span>
          <p>${esc(n.text)}</p>
          ${n.url ? `<a href="${esc(n.url)}" target="_blank" rel="noopener" class="muted">元の投稿を見る ↗</a>` : ""}
        </div>`).join("");
    }
    // 状態をひとことで（3日以内に休業などのお知らせがある店は、お知らせを優先して出す）
    if (!hasAlert(s)) {
      const o = openNow(s), todayH = s.hours ? s.hours[WD[jstNow().getDay()]] : null;
      const st = o === true ? `<p class="state open">🟢 通常営業中！</p>`
        : o === false ? (todayH === "定休日" ? `<p class="state closed holiday">本日定休日</p>` : `<p class="state closed">営業時間外</p>`)
        : "";
      const watch = s.status === "ok" ? "" : `<span class="muted">（臨時休業のお知らせは確認できない店です）</span>`;
      body = (st ? st.replace("</p>", ` ${watch}</p>`) : (watch ? `<p class="muted">営業時間の情報なし ${watch}</p>` : "")) + body;
    }
    if (s.image_post) body += `<p class="muted">📷 最近、画像だけの投稿がありました（告知かもしれません）。<a href="${esc(s.image_post.url)}" target="_blank" rel="noopener">見る ↗</a></p>`;
    const links = [];
    if (s.lat != null) links.push(`<button class="maplink" data-map="${esc(s.id)}">📍 地図で見る</button>`);
    if (s.ig) links.push(`<a href="https://www.instagram.com/${esc(s.ig)}/" target="_blank" rel="noopener">Instagram</a>`);
    if (s.web) links.push(`<a href="${esc(s.web)}" target="_blank" rel="noopener">公式サイト ↗</a>`);
    if (s.x) links.push(`<a href="https://x.com/${esc(s.x)}" target="_blank" rel="noopener">X</a>`);
    if (s.lat != null) links.push(`<a href="https://www.google.com/maps/search/?api=1&query=${s.lat},${s.lng}" target="_blank" rel="noopener">道順 ↗</a>`);
    if (fav && s.topic) links.push(`<button data-topic="${esc(s.topic)}">🔔 通知を受け取る</button>`);
    return `<div class="card ${hasAlert(s) ? "alert" : ""}" id="card-${esc(s.id)}">
      <div class="row"><span class="name">${esc(s.name)}${s.genre ? `<span class="genre">${esc(s.genre)}</span>` : ""}</span>
        <button class="star ${fav ? "on" : ""}" data-fav="${esc(s.id)}" aria-label="お気に入り">${fav ? "★" : "☆"}</button></div>
      ${hoursHtml(s)}
      ${body}
      <div class="actions">${links.join("")}</div></div>`;
  }

  // ---------- 地図 ----------
  let map = null, cluster = null;
  const markers = {};
  function initMap() {
    map = L.map($("map"), { scrollWheelZoom: false, tap: true, zoomControl: true, attributionControl: true }).setView([35.7035, 139.5795], 16);
    const pale = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' });
    const osm = L.tileLayer("https://cyberjapandata.gsi.go.jp/xyz/seamlessphoto/{z}/{x}/{y}.jpg", {
      maxZoom: 19, maxNativeZoom: 18, attribution: '<a href="https://maps.gsi.go.jp/development/ichiran.html" target="_blank">地理院タイル（写真）</a>' });
    pale.addTo(map);
    // 地図の種類きりかえ（画像を使わないボタン）
    const sw = L.control({ position: "topright" });
    sw.onAdd = () => {
      const d = L.DomUtil.create("div", "leaflet-bar leaflet-control tile-switch");
      d.innerHTML = '<a href="#" role="button">航空写真</a>';
      L.DomEvent.on(d, "click", (e) => { L.DomEvent.preventDefault(e); L.DomEvent.stopPropagation(e);
        const toOsm = map.hasLayer(pale); map.removeLayer(toOsm ? pale : osm); (toOsm ? osm : pale).addTo(map);
        d.firstChild.textContent = toOsm ? "地図" : "航空写真"; });
      return d;
    };
    sw.addTo(map);
    map.on("focus click", () => map.scrollWheelZoom.enable());
    map.on("blur", () => map.scrollWheelZoom.disable());
    // 現在地ボタン
    const loc = L.control({ position: "topleft" });
    loc.onAdd = () => {
      const d = L.DomUtil.create("div", "leaflet-bar leaflet-control leaflet-control-locate");
      d.innerHTML = '<a href="#" title="現在地" role="button">◎</a>';
      L.DomEvent.on(d, "click", (e) => { L.DomEvent.preventDefault(e); L.DomEvent.stopPropagation(e); map.locate({ setView: true, maxZoom: 17 }); });
      return d;
    };
    loc.addTo(map);
    let me = null;
    map.on("locationfound", (e) => { if (me) me.remove(); me = L.marker(e.latlng, { icon: L.divIcon({ className: "", html: '<div class="me"></div>', iconSize: [16, 16], iconAnchor: [8, 8] }), interactive: false }).addTo(map); });
    map.on("locationerror", () => toast("現在地を取得できませんでした"));
    const lg = L.control({ position: "bottomleft" });
    lg.onAdd = () => { const d = L.DomUtil.create("div", "legend");
      d.innerHTML = '<span><i class="pin"></i>お店</span><span><i class="pin alert"></i>3日以内にお知らせ</span><span><i class="pin fav"></i>お気に入り</span>'; return d; };
    lg.addTo(map);
    cluster = L.markerClusterGroup ? L.markerClusterGroup({ disableClusteringAtZoom: 17, maxClusterRadius: 36, showCoverageOnHover: false, spiderfyOnMaxZoom: true,
      iconCreateFunction: (c) => { const n = c.getChildCount(), alert = c.getAllChildMarkers().some((m) => m.options.alert);
        const sz = n < 10 ? 30 : n < 50 ? 36 : 42;
        return L.divIcon({ className: "", html: `<div class="clu${alert ? " alert" : ""}" style="width:${sz}px;height:${sz}px">${n}</div>`, iconSize: [sz, sz], iconAnchor: [sz / 2, sz / 2] }); } }) : L.layerGroup();
    cluster.addTo(map);
  }
  function popupHtml(s) {
    const n = s.notices[0];
    return `<b>${esc(s.name)}</b>${s.genre ? ` <span class="muted">${esc(s.genre)}</span>` : ""}<br>` + (n
      ? `${n.kinds.map((k) => `<span class="badge ${kindClass[k] || ""}">${esc(k)}</span>`).join("")}<span class="muted">${fmt(n.at)}</span><br>${esc(n.text.slice(0, 60))}…`
      : `<span class="muted">最近のお知らせなし</span>`) +
      (s.hours ? `<br><span class="muted">🕒 今日 ${esc(s.hours[WD[jstNow().getDay()]] || "情報なし")}</span>` : "") +
      `<br><a href="#card-${esc(s.id)}" data-jump="${esc(s.id)}">詳しく見る ↓</a>　<a href="#" data-fav="${esc(s.id)}">${favs.has(s.id) ? "★ お気に入り済み" : "☆ お気に入りに追加"}</a>`;
  }
  let lastKey = "";
  function renderMap(shops) {
    $("map-wrap").hidden = mode === "help";
    if (mode === "help" || !window.L) return;
    if (!map) initMap();
    cluster.clearLayers();
    const pts = [];
    for (const s of shops) {
      if (s.lat == null || s.lng == null) continue;
      const recent = hasAlert(s);
      const cls = "pin" + (recent ? " alert" : "") + (favs.has(s.id) ? " fav" : "");
      const icon = L.divIcon({ className: "", html: `<div class="${cls}">${favs.has(s.id) ? "★" : ""}</div>`, iconSize: [18, 18], iconAnchor: [9, 9] });
      const m = L.marker([s.lat, s.lng], { icon, alert: recent, zIndexOffset: recent ? 1000 : favs.has(s.id) ? 500 : 0, title: s.name })
        .bindPopup(() => popupHtml(s)).bindTooltip(s.name, { direction: "top", offset: [0, -8], className: "pin-label" });
      markers[s.id] = m;
      cluster.addLayer(m);
      pts.push([s.lat, s.lng]);
    }
    // 絞り込みが変わったときだけ表示範囲を合わせる（お気に入り切替で地図が動かないように）
    const key = mode + "|" + query + "|" + genre + "|" + onlyAlert + "|" + onlyOpen;
    if (pts.length && key !== lastKey) map.fitBounds(pts, { padding: [24, 24], maxZoom: 17 });
    lastKey = key;
    setTimeout(() => map.invalidateSize(), 0);
  }
  function showOnMap(id) {
    const m = markers[id];
    if (!m) return;
    const top = $("map-wrap").getBoundingClientRect().top + scrollY - 6;
    window.scrollTo({ top, behavior: "smooth" });
    if (cluster.zoomToShowLayer) cluster.zoomToShowLayer(m, () => m.openPopup());
    else { map.setView(m.getLatLng(), 18); m.openPopup(); }
  }

  // ---------- 絞り込みと一覧 ----------
  const isOpenNow = (s) => openNow(s) === true && !(hasAlert(s) && s.notices[0].kinds.includes("休業"));
  function filtered(skip) {
    let shops = data.shops.slice();
    if (mode === "fav") shops = shops.filter((s) => favs.has(s.id));
    if (query) shops = shops.filter((s) => matchQ(s, query));
    if (genre && skip !== "genre") shops = shops.filter((s) => s.genre === genre);
    if (onlyAlert && skip !== "alert") shops = shops.filter(hasAlert);
    if (onlyOpen && skip !== "open") shops = shops.filter(isOpenNow);
    if (sortBy === "kana") shops.sort((a, b) => norm(a.yomi || a.name).localeCompare(norm(b.yomi || b.name), "ja"));
    else shops.sort((a, b) => (b.notices[0]?.at || "").localeCompare(a.notices[0]?.at || ""));
    return shops;
  }
  function renderChips() {
    const genres = [...new Set(data.shops.map((s) => s.genre).filter(Boolean))];
    const nAlert = filtered("alert").filter(hasAlert).length, nOpen = filtered("open").filter(isOpenNow).length;
    const gBase = filtered("genre"), gN = {}; for (const s of gBase) gN[s.genre] = (gN[s.genre] || 0) + 1;
    $("chips").innerHTML =
      `<button class="chip ${sortBy === "kana" ? "on" : ""}" data-sort="kana">五十音順</button>` +
      `<button class="chip ${sortBy === "new" ? "on" : ""}" data-sort="new">お知らせが新しい順</button>` +
      `<button class="chip ${onlyAlert ? "on" : ""}" data-alert="1">⚠ 3日以内にお知らせ (${nAlert})</button>` +
      (data.shops.some((s) => s.hours) ? `<button class="chip ${onlyOpen ? "on" : ""}" data-open="1">🕒 いま営業中 (${nOpen})</button>` : "") +
      genres.map((g) => `<button class="chip ${genre === g ? "on" : ""}" data-genre="${esc(g)}">${esc(g)} (${gN[g] || 0})</button>`).join("");
  }
  function renderList(shops) {
    if (!shops.length) {
      $("list").innerHTML = mode === "fav" && !favs.size
        ? `<div class="empty">まだお気に入りがありません。<br>「五十音順」で ☆ を押して追加してください。</div>`
        : `<div class="empty">条件に合うお店が見つかりません。</div>`;
      $("kana").innerHTML = "";
      return;
    }
    if (sortBy !== "kana") { $("kana").innerHTML = ""; $("list").innerHTML = shops.map(card).join(""); return; }
    const groups = new Map();
    for (const s of shops) { const r = rowOf(s); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(s); }
    const order = [...ROWS.map((r) => r[0]), "英数"];
    // 検索中・お気に入りタブでは全部、それ以外は選んだ行だけ表示（切替方式）
    const cur = query || mode === "fav" ? "全" : (kanaRow === "全" || groups.has(kanaRow) ? kanaRow : order.find((h) => groups.has(h)));
    $("kana").innerHTML = `<a href="#" data-row="全" class="${cur === "全" ? "on" : ""}">全</a>` +
      order.map((h) => groups.has(h) ? `<a href="#" data-row="${h}" class="${cur === h ? "on" : ""}">${h}<small>${groups.get(h).length}</small></a>` : `<span>${h}</span>`).join("");
    const show = cur === "全" ? order.filter((h) => groups.has(h)) : [cur];
    $("list").innerHTML = show.map((h) =>
      `<h3 class="rowhead" id="row-${h}">${h}<span class="muted">${groups.get(h).length}店</span></h3>` + groups.get(h).map(card).join("")).join("");
  }
  function render() {
    $("list").hidden = mode === "help"; $("help").hidden = mode !== "help"; $("tools").hidden = mode === "help";
    for (const [id, m] of [["tab-fav", "fav"], ["tab-all", "all"], ["tab-help", "help"]]) $(id).classList.toggle("active", mode === m);
    if (!data || mode === "help") { $("map-wrap").hidden = true; return; }
    renderChips();
    const shops = filtered();
    $("count").textContent = `${shops.length}店を表示中` + (mode === "fav" ? "（お気に入り）" : `／全${data.shops.length}店`);
    renderMap(shops);
    renderList(shops);
  }

  document.addEventListener("click", async (e) => {
    const f = e.target.closest("[data-fav]");
    if (f) { e.preventDefault(); const id = f.dataset.fav; favs.has(id) ? favs.delete(id) : favs.add(id); saveFavs(); if (map) map.closePopup(); render(); toast(favs.has(id) ? "お気に入りに追加しました" : "お気に入りから外しました"); return; }
    const jmp = e.target.closest("[data-jump]");
    if (jmp) { e.preventDefault(); const c = $("card-" + jmp.dataset.jump); if (c) { c.scrollIntoView({ behavior: "smooth", block: "center" }); c.classList.remove("flash"); void c.offsetWidth; c.classList.add("flash"); } return; }
    const mp = e.target.closest("[data-map]");
    if (mp) { showOnMap(mp.dataset.map); return; }
    const row = e.target.closest("[data-row]");
    if (row) { e.preventDefault(); kanaRow = row.dataset.row; if (query) { query = ""; $("q").value = ""; } render(); return; }
    const g = e.target.closest("[data-genre]");
    if (g) { genre = genre === g.dataset.genre ? "" : g.dataset.genre; render(); return; }
    const so = e.target.closest("[data-sort]");
    if (so) { sortBy = so.dataset.sort; render(); return; }
    if (e.target.closest("[data-alert]")) { onlyAlert = !onlyAlert; render(); return; }
    if (e.target.closest("[data-open]")) { onlyOpen = !onlyOpen; render(); return; }
    const t = e.target.closest("[data-topic]");
    if (t) {
      try { await navigator.clipboard.writeText(t.dataset.topic); toast("通知チャンネル名をコピーしました。ntfyアプリで「＋」→貼り付け"); }
      catch { prompt("ntfyアプリで「＋」を押して、このチャンネル名を入れてください", t.dataset.topic); }
    }
  });
  let qTimer = null;
  $("q").addEventListener("input", () => {
    $("q-clear").hidden = !$("q").value;
    clearTimeout(qTimer);
    qTimer = setTimeout(() => {
      query = $("q").value.trim();
      if (query && mode === "fav" && !filtered().length) mode = "all"; // お気に入りに無ければ全店から探す
      render();
    }, 150);
  });
  $("q").addEventListener("keydown", (e) => {
    if (e.key !== "Enter") return;
    $("q").blur();
    const r = filtered();
    if (r.length === 1) showOnMap(r[0].id);
  });
  $("q-clear").onclick = () => { $("q").value = ""; query = ""; $("q-clear").hidden = true; render(); };
  $("map-big").onclick = () => { const w = $("map-wrap"); w.classList.toggle("big"); $("map-big").textContent = w.classList.contains("big") ? "⤡ 小さく" : "⤢ 大きく"; setTimeout(() => map && map.invalidateSize(), 50); };
  $("tab-fav").onclick = () => { mode = "fav"; render(); };
  $("tab-all").onclick = () => { mode = "all"; render(); };
  $("tab-help").onclick = () => { mode = "help"; render(); };

  // 営業時間は GitHub Actions が Google Places API（公式）で月1回取った hours.json を優先する
  const hoursP = fetch("hours.json?" + Date.now()).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  fetch("data.json?" + Date.now()).then((r) => r.json()).then(async (d) => {
    const hj = await hoursP;
    if (hj && hj.shops) for (const s of d.shops) {
      if (hj.shops[s.id]) { s.hours = hj.shops[s.id]; s.hours_src = "places"; }
      else if (!["ig", "web", "places_sweep"].includes(s.hours_src)) delete s.hours;
    }
    data = d;
    $("updated").textContent = `（最終更新 ${fmt(d.updated)}）`;
    if (d.all_topic) $("all-topic-box").innerHTML = `全店まとめて受け取るチャンネル：<code>${esc(d.all_topic)}</code> <a href="${ntfyUrl(d.all_topic)}" target="_blank" rel="noopener">ブラウザで開く ↗</a>`;
    if (!favs.size) mode = "all";
    render();
  }).catch(() => { $("list").innerHTML = `<div class="empty">データを読み込めませんでした。</div>`; });
})();
