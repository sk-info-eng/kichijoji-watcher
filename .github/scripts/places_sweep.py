"""吉祥寺駅周辺の飲食店を Google Places API (New) の Nearby Search でマス目状に全件取得する。
結果は .github/sweep/places.json。手動実行のみ（呼び出し上限 MAX_CALLS で無料枠を守る）。
"""
import json, math, os, sys, time, datetime, pathlib, urllib.request, urllib.error

sys.path.insert(0, str(pathlib.Path(__file__).parent))
from places_hours import fmt  # 営業時間の整形は月次ジョブと共通

ROOT = pathlib.Path(__file__).resolve().parents[2]
KIND = os.environ.get("KIND", "food")          # food（飲食店） / shops（物販・美容など）
FULL = os.environ.get("FIELDS", "full") == "full"  # full=営業時間・サイト付き（Enterprise枠） / basic=場所と種類だけ（Pro枠）
OUT = ROOT / ".github" / "sweep" / (f"{KIND}{'' if FULL else '-basic'}.json" if KIND != "food" or not FULL else "places.json")
S, N, W, E = (float(x) for x in os.environ.get("BBOX", "35.6990,35.7085,139.5725,139.5875").split(","))
STEP = 100.0          # マスの間隔(m)
MAX_CALLS = int(os.environ.get("MAX_CALLS", "500"))
TYPES = ["restaurant", "cafe", "bar", "bakery", "coffee_shop", "meal_takeaway", "ice_cream_shop", "pub",
         "wine_bar", "dessert_shop", "confectionery", "tea_house"]
CORE = ["restaurant", "cafe", "bar", "bakery", "meal_takeaway"]
SHOPS = ["store", "clothing_store", "shoe_store", "jewelry_store", "book_store", "gift_shop", "furniture_store",
         "home_goods_store", "florist", "pet_store", "sporting_goods_store", "electronics_store", "convenience_store",
         "grocery_store", "liquor_store", "beauty_salon", "hair_salon", "barber_shop", "nail_salon", "spa",
         "art_gallery", "bicycle_store", "drugstore", "cosmetics_store"]
SHOPS_CORE = ["store", "clothing_store", "book_store", "beauty_salon", "hair_salon", "barber_shop", "spa", "art_gallery"]
if KIND == "shops":
    TYPES, CORE = SHOPS, SHOPS_CORE
_F = ["id", "displayName", "location", "primaryType", "primaryTypeDisplayName", "types", "shortFormattedAddress",
      "businessStatus"] + (["websiteUri", "regularOpeningHours.periods"] if FULL else [])
MASK = ",".join("places." + f for f in _F)
calls = 0


def nearby(key, lat, lng, r, types):
    global calls
    calls += 1
    body = {"includedTypes": types, "maxResultCount": 20, "languageCode": "ja", "rankPreference": "DISTANCE",
            "locationRestriction": {"circle": {"center": {"latitude": lat, "longitude": lng}, "radius": r}}}
    req = urllib.request.Request("https://places.googleapis.com/v1/places:searchNearby", data=json.dumps(body).encode(),
                                 headers={"Content-Type": "application/json", "X-Goog-Api-Key": key, "X-Goog-FieldMask": MASK})
    with urllib.request.urlopen(req, timeout=30) as res:
        return json.loads(res.read().decode()).get("places", [])


def main():
    key = os.environ.get("GOOGLE_PLACES_API_KEY")
    if not key:
        sys.exit("GOOGLE_PLACES_API_KEY が未設定です")
    types = TYPES
    try:
        nearby(key, 35.7031, 139.5797, 20.0, types)
    except urllib.error.HTTPError as e:
        print("型リストが通らないので基本型で実行:", e.read()[:300])
        types = CORE
    dlat = STEP / 111320
    dlng = STEP / (111320 * math.cos(math.radians((S + N) / 2)))
    found, full = {}, 0
    queue = []
    lat = S
    while lat <= N:
        lng = W
        while lng <= E:
            queue.append((lat, lng, STEP * 0.75))
            lng += dlng
        lat += dlat
    while queue and calls < MAX_CALLS:
        la, ln, r = queue.pop(0)
        try:
            ps = nearby(key, la, ln, r, types)
        except Exception as e:
            print("error", la, ln, e)
            continue
        for p in ps:
            found[p["id"]] = p
        if len(ps) >= 20 and r > 15:   # 取りこぼしの可能性 → 4分割して細かく
            full += 1
            h = r * 0.5 / 111320
            hl = r * 0.5 / (111320 * math.cos(math.radians(la)))
            queue += [(la + a * h, ln + b * hl, r * 0.55) for a in (-1, 1) for b in (-1, 1)]
        time.sleep(0.1)
    out = []
    for p in found.values():
        loc = p.get("location", {})
        out.append({"place_id": p["id"], "name": p.get("displayName", {}).get("text"),
                    "lat": loc.get("latitude"), "lng": loc.get("longitude"), "type": p.get("primaryType"),
                    "type_ja": (p.get("primaryTypeDisplayName") or {}).get("text"), "types": p.get("types", []),
                    "addr": p.get("shortFormattedAddress"), "status": p.get("businessStatus"),
                    "web": p.get("websiteUri"), "hours": fmt((p.get("regularOpeningHours") or {}).get("periods"))})
    out.sort(key=lambda x: (x["lat"] or 0, x["lng"] or 0))
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps({"updated": datetime.datetime.now(datetime.timezone.utc).isoformat(), "calls": calls,
                               "left_in_queue": len(queue), "types": types, "places": out},
                              ensure_ascii=False, indent=0), encoding="utf-8")
    print(f"{len(out)}件 / API呼び出し {calls}回 / 細分化 {full}回 / 未処理 {len(queue)}マス")


if __name__ == "__main__":
    main()
