"""Google Places API (New)（公式API）で全店の通常の営業時間を取り、docs/hours.json に書く。
GitHub Actions から月1回実行。キーはリポジトリの Secret GOOGLE_PLACES_API_KEY。
- 無料枠を守るため、1回に取り直すのは LIMIT 店まで。確認日が古い店から順に回し、前回までの結果は残す。
- 店の座標から150m以内で一番近い候補だけ採用（取り違え防止）。place_id は .github/place_ids.json にキャッシュ。
"""
import json, math, os, sys, time, datetime, pathlib, urllib.request

ROOT = pathlib.Path(__file__).resolve().parents[2]
IDS = ROOT / ".github" / "place_ids.json"
OUT = ROOT / "docs" / "hours.json"
WD = ["日", "月", "火", "水", "木", "金", "土"]  # Places の day: 0=日曜


def call(url, key, mask, body=None):
    req = urllib.request.Request(url, data=json.dumps(body).encode() if body else None, headers={
        "Content-Type": "application/json", "X-Goog-Api-Key": key, "X-Goog-FieldMask": mask})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.loads(r.read().decode())


def dist(a, b, c, d):
    r = math.pi / 180
    return math.hypot((d - b) * r * math.cos((a + c) / 2 * r), (c - a) * r) * 6371000


def fmt(periods):
    if not periods:
        return None
    if len(periods) == 1 and "close" not in periods[0]:
        return {d: "24時間" for d in WD}
    out = {d: [] for d in WD}
    for p in periods:
        o, c = p.get("open"), p.get("close")
        if o and c:
            out[WD[o["day"]]].append(f'{o["hour"]}:{o["minute"]:02d}〜{c["hour"]}:{c["minute"]:02d}')
    return {d: (", ".join(v) if v else "定休日") for d, v in out.items()}


def main():
    key = os.environ.get("GOOGLE_PLACES_API_KEY")
    if not key:
        print("GOOGLE_PLACES_API_KEY が未設定です（Settings > Secrets and variables > Actions）")
        sys.exit(1)
    shops = json.loads((ROOT / "docs" / "data.json").read_text(encoding="utf-8"))["shops"]
    ids = json.loads(IDS.read_text(encoding="utf-8")) if IDS.exists() else {}
    prev = json.loads(OUT.read_text(encoding="utf-8")) if OUT.exists() else {}
    res, checked, miss = prev.get("shops", {}), prev.get("checked", {}), []
    limit = int(os.environ.get("LIMIT", "400"))
    today = datetime.date.today().isoformat()
    # 2026-12-08 に取得済みの店（初回の取得・一括取得）は、その日を確認日とみなす
    first_day = "2026-12-08"
    def last(s):
        return checked.get(s["id"]) or (first_day if s["id"] in res or s.get("hours_src") == "places_sweep" else "")
    todo = sorted((s for s in shops if s.get("lat") is not None), key=last)[:limit]
    for s in todo:
        checked[s["id"]] = today
        try:
            pid = ids.get(s["id"]) or s.get("place_id")
            if not pid:
                q = s["name"].split("（")[0] + " 吉祥寺"
                r = call("https://places.googleapis.com/v1/places:searchText", key, "places.id,places.location",
                         {"textQuery": q, "languageCode": "ja", "locationBias": {"circle": {
                             "center": {"latitude": s["lat"], "longitude": s["lng"]}, "radius": 150.0}}})
                c = sorted((dist(s["lat"], s["lng"], p["location"]["latitude"], p["location"]["longitude"]), p["id"])
                           for p in r.get("places", []) if p.get("location"))
                if not c or c[0][0] > 150:
                    raise LookupError("近くに該当なし")
                pid = ids[s["id"]] = c[0][1]
            h = fmt((call(f"https://places.googleapis.com/v1/places/{pid}?languageCode=ja", key,
                          "regularOpeningHours").get("regularOpeningHours") or {}).get("periods"))
            if not h:
                raise LookupError("営業時間なし")
            res[s["id"]] = h
        except Exception as e:
            miss.append(f"{s['name']}: {e}")
        time.sleep(0.2)
    IDS.write_text(json.dumps(ids, ensure_ascii=False, indent=0, sort_keys=True), encoding="utf-8")
    OUT.write_text(json.dumps({"updated": datetime.datetime.now(datetime.timezone.utc).isoformat(),
                               "source": "Google Places API", "shops": res}, ensure_ascii=False), encoding="utf-8")
    print(f"{len(res)}店取得 / {len(miss)}店なし")
    print("\n".join(miss))


if __name__ == "__main__":
    main()
