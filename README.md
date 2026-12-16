# GeoTV Hub

ქართული უფასო სატელევიზიო არხების ულტრა-სწრაფი ვებ-ჰაბი.
Vanilla HTML/CSS/JS — იხსნება პირდაპირ **index.html-ის გახსნით** (file://), სერვერის გარეშე.

## გაშვება
1. გახსენით `index.html` ორმაგი დაწკაპუნებით (Chrome, Edge, Firefox ან Safari).
2. ინტერნეტი აუცილებელია მხოლოდ სტრიმებისა და hls.js CDN-ისთვის.

## მართვა
- `1–9` (და `10+` ორი ციფრით) — არხის გადართვა
- `↑ / ↓` ან `P / N` — წინა/შემდეგი არხი
- `F` — სრული ეკრანი, `M` — ხმა, `I` — Picture-in-Picture, `S` — არხების პანელის ჩაკეცვა

## ფუნქციები
- 46 არხი, 7 კატეგორიის ფილტრი (`მთავარი`, `ახალი ამბები`, `სპორტი`, `მუსიკა`, `ბავშვები`, `გასართობი`, `თემატური`), რჩეულები, სტატუსის ინდიკატორები (მწვანე/წითელი), არხების ძებნა და auto-recovery (hls.js + Silk URL-ის განახლება)
- Fallback URL-ები არხზე: ძირითადი ლინკის ჩავარდნისას ავტომატურად გადადის სარეზერვოზე
- VLC-არხები: ისინი, რომლებიც ბრაუზერს არ უკრავს (MPEG-TS), იხსნება VLC-ში —
  ჩავარდნისას აპი თავად გთავაზობს ბმულის დაკოპირებას
- ბოლო არხის, ხმის დონის, რჩეულების, ფილტრის და მორგებული არხების დამახსოვრება (localStorage)
- Settings ⚙: URL/VLC-ბმულის შეცვლა, ახალი არხის დამატება, Reset to Defaults
- AirPlay & iOS PWA: Safari/WebKit-ში ღილაკი ხსნის სისტემურ picker-ს და ეკრანის ჩაკეტვისას სტრიმის სტაბილურობისთვის იყენებს ნატიურ AVPlayer-ს; დაამატეთ Home Screen-ზე (PWA) საუკეთესო მუშაობისთვის
- AirPlay-ის მდგრადობა: ჩაკეტვის/განბლოკვისას და ქსელის ცვლილებისას სტრიმი ადგილზევე ხელახლა იმართება (ელემენტი/მარშრუტი არ იშლება), ხოლო route-ის ჩავარდნისას ჩნდება ერთი შეხებით ხელახალი დაკავშირების ღილაკი. დიაგნოსტიკა: ⚙ → **AirPlay დიაგნ.** → **📋 კოპირება**

## Apple TV-ზე ყურება
- **Mac (Safari):** გახსენით `geotvhub.vercel.app` ან `index.html` Safari-ში → დააჭირეთ **AirPlay** ღილაკს → აირჩიეთ Apple TV.
- **iPhone/iPad (Safari / Home Screen PWA):** გახსენით საიტი Safari-ში (სასურველია Share → **Add to Home Screen**) → დააჭირეთ 📡 ღილაკს → აირჩიეთ Apple TV. სტრიმი native HLS-ით მიდის — Apple TV-ზე ხარისხი და ენერგომოხმარება ოპტიმალურია.
- Chrome/Firefox-ში AirPlay არ არსებობს — იქ შესაძლებელია მხოლოდ ეკრანის სრული გაზიარება.

## არხების წყარო
- **Silk (api-new.silkgo.ge)** — საჯარო guest-ტოკენი (`client_implicit`), უბრუნებს ხელმოწერილ HLS-ს
  CORS-ით; ასე მუშაობს რუსთავი 2, აჭარა, კავკასია, POSTV, TV პირველი და სხვ. — file://-ზეც და https-ზეც
- პირდაპირი ღია HLS-ები (xsg.ge CDN, Palitra, Ertsoni, BMG...) — დანარჩენი არხები
- არხის URL-ების სიაში `silk:slug` პრეფიქსი ნიშნავს Silk-ის წყაროს (Settings-იდანაც ჩანს/ირედაქტირება)
- რუსთავი 2-ს, TV პირველს და Euronews Georgia-ს დამატებით VLC-ბმული აქვს

## iOS 15 / ძველი iPad — Silk არხები (რუსთავი 2, GDS, ...)

2026 წლის 1 დეკემბრიდან `api-new.silkgo.ge`-ის სერტიფიკატი DigiCert-ის ახალ ფესვზეა
(`DigiCert TLS RSA4096 Root G5`), რომელიც iOS 15-ის trust store-ში არ არის —
Safari-ში მოთხოვნა ვარდება (`TypeError: Load failed`) და Silk-ზე დამოკიდებული
არხები offline-ად ჩანს (პირდაპირი HLS არხები მუშაობს).

გამოსავალი iPad-ზე (ერთხელ):
1. Safari-ში გახსენით `https://geotvhub.vercel.app/digicert-g5.mobileconfig` → Allow.
2. Settings → **Profile Downloaded** → Install (პაროლი) → Install → Agree.
3. Settings → General → About → **Certificate Trust Settings** → ჩართეთ
   `DigiCert TLS RSA4096 Root G5` (Full Trust).
4. გახსენით `geotvhub.vercel.app` ხელახლა — რუსთავი 2 და დანარჩენი Silk არხები მწვანეა.

პროფილი მხოლოდ ამ ოფიციალურ DigiCert ფესვს ამატებს (SHA-256
`371A00DC0533B3721A7EEB40E8419E70799D2B0A0F2C1D80693165F7CEC4AD75`); ახალ iPhone/iPad-ებზე
ის უკვე ჩაშენებულია. წაშლა: Settings → General → Profiles. Vercel-ის/სერვერის
პროქსი არ გამოდგება — Silk უცხოურ IP-ს (მაგ. Frankfurt) `403 Not allowed to watch channel`-ს აბრუნებს.

## https (Vercel) vs file://
- **https-ზე** (`geotvhub.vercel.app`) ყველა აქტიური არხი მუშაობს HTTPS-ით ან Silk-ის ხელმოწერილი HTTPS სტრიმით; `http://` სარეზერვო ბმულები ავტომატურად გამოტოვდება mixed-content-ის გამო.
- **file://-ზე** დამატებითი `http://` სარეზერვო ბმულებიც ხელმისაწვდომია (მაგ. GDS-ის ლოკალური სარეზერვო).
