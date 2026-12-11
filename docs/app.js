(() => {
  const FAV_KEY = "kw_favs";
  let kanaRow = "あ", data = null, mode = "fav", query = "", genre = "", onlyAlert = false, onlyOpen = false, sortBy = "kana";
  const favs = new Set(JSON.parse(localStorage.getItem(FAV_KEY) || "[]"));
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const saveFavs = () => localStorage.setItem(FAV_KEY, JSON.stringify([...favs]));
  const kindClass = { "休業": "", "時短": "short", "売り切れ": "soldout", "営業予定": "sched" };
  const IC = {clock: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',pin: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',ext: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 5h5v5M19 5l-8 8M18 14v5H5V6h5"/></svg>',bell: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/></svg>',ig: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r=".6" fill="currentColor"/></svg>',route: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 19c3 0 3-6 7-6s4-6 7-6"/><circle cx="5" cy="19" r="2"/><circle cx="19" cy="7" r="2"/></svg>',star: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/></svg>',starOn: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/></svg>',alert: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4 2.5 20h19z"/><path d="M12 10v4M12 17v.5"/></svg>',cam: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7l2-3h4l2 3"/><circle cx="12" cy="13.5" r="3.5"/></svg>',x: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 5l14 14M19 5 5 19"/></svg>'};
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
  // ---------- 通常の営業時間（お店自身のInstagram・掲載ページより。Googleのデータは使わない） ----------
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
  const SRC = { ig: "お店のInstagramプロフィール", web: "お店の掲載ページ" };
  function hoursHtml(s) {
    if (!s.hours) return s.hours_note ? `<p class="hours muted">${IC.clock} ${esc(s.hours_note)}</p>` : "";
    const d = jstNow(), w = WD[d.getDay()], t = s.hours[w] || "情報なし", o = openNow(s);
    const dc = (v) => v === "定休日" ? ' class="holiday"' : "";
    const week = ["月", "火", "水", "木", "金", "土", "日"].map((x) => `<tr class="${x === w ? "today" : ""}"><th>${x}</th><td${dc(s.hours[x])}>${esc(s.hours[x] || "—")}</td></tr>`).join("");
    return `<details class="hours"><summary>${IC.clock}今日(${w}) <span${dc(t)}>${esc(t)}</span></summary><table>${week}</table><p class="muted">通常の営業時間です（${esc(SRC[s.hours_src] || "お店のプロフィール")}より${s.hours_from ? "。" + esc(s.hours_from) : ""}）。臨時休業などは上のお知らせを確認してください。</p></details>`;
  }
  const isRecent = (n) => (Date.now() - new Date(n.at)) / 864e5 <= 3;
  // 日付（日本時間）を YYYY-MM-DD で
  const jstDay = (iso) => new Date(new Date(iso).getTime() + 9 * 3600e3).toISOString().slice(0, 10);
  const todayStr = () => jstDay(new Date().toISOString());
  // いま効いているお知らせか（「本日休業」は投稿した日だけ、営業予定の案内は札を立てない）
  function isActive(n) {
    if (n.until) return n.until >= todayStr();
    if (n.kinds.every((k) => k === "営業予定")) return false;
    if (n.today) return jstDay(n.at) === todayStr();
    return isRecent(n);
  }
  const activeNotice = (s) => s.notices.find(isActive);
  const hasAlert = (s) => !!activeNotice(s);
  const CH = { ig_feed: "Instagram", ig: "Instagram", ig_bio: "Instagramプロフィール", x: "X", web: "公式サイト" };
  // 判定の根拠になった言葉に黄色い線を引く
  function markText(text, hits) {
    const hs = (hits || []).filter(Boolean).sort((a, b) => b.length - a.length);
    if (!hs.length) return esc(text);
    const re = new RegExp("(" + hs.map((h) => h.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")", "g");
    return String(text).split(re).map((part, i) => (i % 2 ? `<mark>${esc(part)}</mark>` : esc(part))).join("");
  }
  function noticeHtml(n) {
    const act = isActive(n);
    const past = !act && !n.kinds.every((k) => k === "営業予定");
    const long = n.text.length > 120;
    return `<div class="notice${act ? " on" : ""}${past ? " past" : ""}">
          <div class="nh">${n.kinds.map((k) => `<span class="badge ${past ? "past" : kindClass[k] || ""}">${esc(k)}</span>`).join("")}
          <span class="when">${fmt(n.at)}・${esc(CH[n.channel] || "お店の発信")}${past ? "（終わったお知らせ）" : ""}</span></div>
          <p class="${long ? "clamp" : ""}">${markText(n.text, n.hits)}</p>
          <div class="nf">${long ? `<button class="more" data-more>全文を読む</button>` : ""}${n.url ? `<a href="${esc(n.url)}" target="_blank" rel="noopener">${n.channel === "web" ? "公式サイトのお知らせ" : "元の投稿"} ${IC.ext}</a>` : ""}</div>
        </div>`;
  }

  function card(s) {
    const fav = favs.has(s.id);
    let body = "";
    if (s.notices.length) {
      const ns = [...s.notices].sort((a, b) => isActive(b) - isActive(a));
      body = ns.slice(0, fav ? 3 : 1).map(noticeHtml).join("");
    }
    // 状態をひとことで（3日以内に休業などのお知らせがある店は、お知らせを優先して出す）
    if (!hasAlert(s)) {
      const o = openNow(s), todayH = s.hours ? s.hours[WD[jstNow().getDay()]] : null;
      const st = o === true ? `<p class="state open"><span class="pill"><i class="dot"></i>通常営業中！</span></p>`
        : o === false ? (todayH === "定休日" ? `<p class="state closed"><span class="pill holiday">本日定休日</span></p>` : `<p class="state closed"><span class="pill">営業時間外</span></p>`)
        : "";
      const watch = s.status === "ok" || s.status === "web" ? "" : `<span class="nowatch" title="InstagramやXが見つからず、臨時休業のお知らせを自動で確認できていないお店です">お知らせ未確認の店</span>`;
      body = (st ? st.replace("</p>", ` ${watch}</p>`) : (watch ? `<p class="state"><span class="muted">営業時間の情報なし</span> ${watch}</p>` : "")) + body;
    }
    if (s.image_post) body += `<p class="muted">${IC.cam} 最近、画像だけの投稿がありました（告知かもしれません）。<a href="${esc(s.image_post.url)}" target="_blank" rel="noopener">見る ${IC.ext}</a></p>`;
    const links = [];
    if (s.lat != null) links.push(`<button class="maplink" data-map="${esc(s.id)}">${IC.pin}地図で見る</button>`);
    if (s.ig) links.push(`<a href="https://www.instagram.com/${esc(s.ig)}/" target="_blank" rel="noopener">${IC.ig}Instagram</a>`);
    if (s.web) links.push(`<a href="${esc(s.web)}" target="_blank" rel="noopener">公式サイト${IC.ext}</a>`);
    if (s.x) links.push(`<a href="https://x.com/${esc(s.x)}" target="_blank" rel="noopener">X${IC.ext}</a>`);
    // Googleマップへはリンクだけ（位置や営業時間はGoogleマップ側で見てもらう）
    const gq = encodeURIComponent(s.place_id ? s.name : s.name + " 吉祥寺");
    links.push(`<a href="https://www.google.com/maps/search/?api=1&query=${gq}${s.place_id ? "&query_place_id=" + encodeURIComponent(s.place_id) : ""}" target="_blank" rel="noopener">${IC.route}Googleマップ</a>`);
    if (fav && s.topic) links.push(`<button data-topic="${esc(s.topic)}">${IC.bell}通知を受け取る</button>`);
    return `<div class="card ${hasAlert(s) ? "alert" : ""}" id="card-${esc(s.id)}">
      <div class="row"><span class="name">${esc(s.name)}${s.genre ? `<span class="genre">${esc(s.genre)}</span>` : ""}</span>
        <button class="star ${fav ? "on" : ""}" data-fav="${esc(s.id)}" aria-label="お気に入り">${fav ? IC.starOn : IC.star}</button></div>
      ${hoursHtml(s)}
      ${body}
      <div class="actions">${links.join("")}</div></div>`;
  }

  // ---------- 地図 ----------
  let map = null, cluster = null;
  const markers = {};
  function initMap() {
    map = L.map($("map"), { scrollWheelZoom: false, tap: true, zoomControl: true, attributionControl: true }).setView([35.7035, 139.5795], 16);
    map.attributionControl.addAttribution('お店の位置 &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>・住所から<a href="https://www.gsi.go.jp/" target="_blank">国土地理院</a>');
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
      d.innerHTML = '<span><i class="pin"></i>お店</span><span><i class="pin alert"></i>お知らせあり</span><span><i class="pin fav"></i>お気に入り</span>'; return d; };
    lg.addTo(map);
    cluster = L.markerClusterGroup ? L.markerClusterGroup({ disableClusteringAtZoom: 17, maxClusterRadius: 36, showCoverageOnHover: false, spiderfyOnMaxZoom: true,
      iconCreateFunction: (c) => { const n = c.getChildCount(), alert = c.getAllChildMarkers().some((m) => m.options.alert);
        const sz = n < 10 ? 30 : n < 50 ? 36 : 42;
        return L.divIcon({ className: "", html: `<div class="clu${alert ? " alert" : ""}" style="width:${sz}px;height:${sz}px">${n}</div>`, iconSize: [sz, sz], iconAnchor: [sz / 2, sz / 2] }); } }) : L.layerGroup();
    cluster.addTo(map);
  }
  function popupHtml(s) {
    const n = activeNotice(s);
    return `<b>${esc(s.name)}</b>${s.genre ? ` <span class="muted">${esc(s.genre)}</span>` : ""}<br>` + (n
      ? `${n.kinds.map((k) => `<span class="badge ${kindClass[k] || ""}">${esc(k)}</span>`).join("")}<span class="muted">${fmt(n.at)}</span><br>${esc(n.text.slice(0, 60))}…`
      : "") +
      (s.hours ? `<br><span class="muted">今日 ${esc(s.hours[WD[jstNow().getDay()]] || "情報なし")}</span>` : "") +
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
  const isOpenNow = (s) => openNow(s) === true && !(hasAlert(s) && activeNotice(s).kinds.includes("休業"));
  function filtered(skip) {
    let shops = data.shops.slice();
    if (mode === "fav") shops = shops.filter((s) => favs.has(s.id));
    if (query) shops = shops.filter((s) => matchQ(s, query));
    if (genre && skip !== "genre") shops = shops.filter((s) => s.genre === genre);
    if (onlyAlert && skip !== "alert") shops = shops.filter(hasAlert);
    if (onlyOpen && skip !== "open") shops = shops.filter(isOpenNow);
    if (sortBy === "kana") shops.sort((a, b) => norm(a.yomi || a.name).localeCompare(norm(b.yomi || b.name), "ja"));
    else shops.sort((a, b) => (hasAlert(b) - hasAlert(a)) || (b.notices[0]?.at || "").localeCompare(a.notices[0]?.at || ""));
    return shops;
  }
  function renderChips() {
    const genres = [...new Set(data.shops.map((s) => s.genre).filter(Boolean))];
    const nAlert = filtered("alert").filter(hasAlert).length, nOpen = filtered("open").filter(isOpenNow).length;
    const gBase = filtered("genre"), gN = {}; for (const s of gBase) gN[s.genre] = (gN[s.genre] || 0) + 1;
    $("chips").innerHTML =
      `<button class="chip ${sortBy === "kana" ? "on" : ""}" data-sort="kana">五十音順</button>` +
      `<button class="chip ${sortBy === "new" ? "on" : ""}" data-sort="new">お知らせが新しい順</button>` +
      `<button class="chip ${onlyAlert ? "on" : ""}" data-alert="1">お知らせあり (${nAlert})</button>` +
      (data.shops.some((s) => s.hours) ? `<button class="chip ${onlyOpen ? "on" : ""}" data-open="1"><i class="dot"></i>いま営業中 (${nOpen})</button>` : "") +
      genres.map((g) => `<button class="chip ${genre === g ? "on" : ""}" data-genre="${esc(g)}">${esc(g)} (${gN[g] || 0})</button>`).join("");
  }
  function renderList(shops) {
    if (!shops.length) {
      $("list").innerHTML = mode === "fav" && !favs.size
        ? `<div class="empty">まだお気に入りがありません。<br>「五十音順（全店）」でお店の ☆ を押すと、ここに並びます。</div>`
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
      `<h3 class="rowhead" id="row-${h}"><span class="k">${h}</span><span class="muted">${groups.get(h).length}店</span></h3>` + groups.get(h).map(card).join("")).join("");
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
    const mo = e.target.closest("[data-more]");
    if (mo) { const p = mo.closest(".notice").querySelector("p"); const open = p.classList.toggle("clamp"); mo.textContent = open ? "全文を読む" : "閉じる"; return; }
    if (e.target.closest("#st-alert-box")) { mode = "all"; onlyAlert = true; render(); $("tools").scrollIntoView({ behavior: "smooth" }); return; }
    const go = e.target.closest("[data-goto]");
    if (go) { e.preventDefault(); mode = "help"; render(); const t = go.getAttribute("href"); setTimeout(() => (t && t.length > 1 ? document.querySelector(t) : $("help")).scrollIntoView({ behavior: "smooth" }), 30); return; }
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
  $("map-big").onclick = () => { const w = $("map-wrap"); w.classList.toggle("big"); $("map-big").textContent = w.classList.contains("big") ? "小さく" : "大きく"; setTimeout(() => map && map.invalidateSize(), 50); };
  $("tab-fav").onclick = () => { mode = "fav"; render(); };
  $("tab-all").onclick = () => { mode = "all"; render(); };
  $("tab-help").onclick = () => { mode = "help"; render(); };

  // 営業時間はお店自身の発信から取ったものだけ出す（Googleの規約で保存・転載できないため）
  fetch("data.json?" + Date.now()).then((r) => r.json()).then((d) => {
    for (const s of d.shops) if (!["ig", "web"].includes(s.hours_src)) delete s.hours;
    data = d;
    $("updated").textContent = fmt(d.updated); $("st-shops").textContent = d.shops.length.toLocaleString(); $("st-alert").textContent = d.shops.filter(hasAlert).length;
    if (d.all_topic) $("all-topic-box").innerHTML = `全店まとめて受け取るチャンネル：<code>${esc(d.all_topic)}</code> <a href="${ntfyUrl(d.all_topic)}" target="_blank" rel="noopener">ブラウザで開く${IC.ext}</a>`;
    if (!favs.size) mode = "all";
    render();
  }).catch(() => { $("list").innerHTML = `<div class="empty">データを読み込めませんでした。</div>`; });
})();
