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
    return `<div class="card ${recent ? "alert" : ""}">
      <div class="row"><span class="name">${esc(s.name)}</span>
        <button class="star ${fav ? "on" : ""}" data-fav="${esc(s.id)}" aria-label="お気に入り">${fav ? "★" : "☆"}</button></div>
      ${body}
      <div class="actions">${links.join("")}</div></div>`;
  }

  function render() {
    $("list").hidden = mode === "help"; $("help").hidden = mode !== "help";
    for (const [id, m] of [["tab-fav", "fav"], ["tab-all", "all"], ["tab-help", "help"]]) $(id).classList.toggle("active", mode === m);
    if (!data || mode === "help") return;
    let shops = data.shops.slice();
    // 最近お知らせがあるお店を上に
    shops.sort((a, b) => (b.notices[0]?.at || "").localeCompare(a.notices[0]?.at || ""));
    if (mode === "fav") shops = shops.filter((s) => favs.has(s.id));
    $("list").innerHTML = shops.length ? shops.map(card).join("")
      : `<div class="empty">まだお気に入りがありません。<br>「すべてのお店」で ☆ を押して追加してください。</div>`;
  }

  document.addEventListener("click", async (e) => {
    const f = e.target.closest("[data-fav]");
    if (f) { const id = f.dataset.fav; favs.has(id) ? favs.delete(id) : favs.add(id); saveFavs(); render(); toast(favs.has(id) ? "お気に入りに追加しました" : "お気に入りから外しました"); return; }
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
