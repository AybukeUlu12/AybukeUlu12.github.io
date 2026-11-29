# FREQUENCY 404 — Find the Lost Signal

Feedback ödevi için hazırlanmış bağımsız, üç dosyalı etkileşimli radyo deneyimi.

## Çalıştırma

1. `index.html`, `style.css` ve `script.js` dosyalarını aynı klasörde tutun.
2. `index.html` dosyasını Chrome, Edge veya Firefox ile açın. İnternet olmadan da temel görünüm ve ses çalışır; çevrimiçi Google Fonts yoksa sistem fontları kullanılır.
3. `START RECEIVER` düğmesine tıklayın. Ses, tarayıcı kuralları gereği bu tıklamadan sonra başlar.
4. Büyük düğmeyi yatay sürükleyin veya düğmeye odaklanıp ok tuşlarına basın. `+` ve `−` düğmeleri de kullanılabilir.
5. A / B arasında geçiş yapın. Her geçiş başlangıç durumuna sıfırlar.

## Tasarım ayarları

`script.js` dosyasının başındaki `DESIGN` nesnesinden başlangıç frekansı, gizli yayın, frekans aralığı, kilit eşiği ve sürükleme hassasiyeti değiştirilebilir.

- Başlangıç: **96.5 MHz**
- Gizli yayın: **101.7 MHz**
- Aralık: **87.5–108.0 MHz**
- Adım: **0.1 MHz**
- Sinyal: Gizli yayına uzaklık azaldıkça güçlenir; ±5 MHz dışında 0% olur.
- `SIGNAL LOCKED`: Sinyal gücü %99 ve üzerindeyken her iki koşulda da gösterilir. Düğme kilitlenmez.

## Karşılaştırma

**A — Basic:** Frekans, dalga, dinamik ses ve ortak `SIGNAL LOCKED` işareti.

**B — Enhanced:** A ile aynı davranışlar + sinyal gücü çubuğu, yüzde ve `WEAK / MODERATE / STRONG` metni.

Her iki koşulda gizli frekans, başlangıç, ses, dalga ve kural aynıdır. Koşul değişimi denemeyi sıfırlar. Katılımcılar arasında A/B sırasını değiştirmek öğrenme etkisini azaltabilir. Kullanıcı testi yapılmadığı için sonuç iddiasında bulunulmaz.

## Kontroller ve sınır durumları

- `START RECEIVER`: Alıcıyı başlatır; ses kullanıcı eylemi olmadan başlamaz.
- `PAUSE / RESUME`: Ses ve dalga animasyonunu durdurur, frekansı korur, frekans kontrolünü kilitler.
- `RESET`: Aynı başlangıç frekansına ve standby durumuna döner; seçili koşul korunur.
- `SOUND ON / OFF`: Sessiz kullanım mümkündür.
- Frekans sınırında daha ileri hareket engellenir ve açıklama verilir.
- Sürükleme yarıda kesilirse son frekans korunur.
- Ses desteği yoksa deney görsel olarak çalışmaya devam eder.

## Dosya yapısı

- `index.html` — İngilizce kullanıcı arayüzü
- `style.css` — Retro-fütüristik tasarım ve responsive düzen
- `script.js` — Türkçe açıklamalı DESIGN → state → input → rule → output yapısı, Web Audio ve Canvas

Harici JavaScript kütüphanesi veya ses dosyası gerekmez.


## New broadcast audio (v2)
- `broadcast.wav` is an original audio asset made for this project: an English radio announcement (synthetic voice) followed by a short original retro melody.
- As the dial approaches 101.7 MHz, the broadcast emerges from static; at 101.7 MHz it is clearest. Moving away makes it fade into static again.
- The broadcast is identical in A and B; only the B strength/status display differs.
- **Run with VS Code Live Server** (or `python -m http.server 8000` from this folder) so the browser can load `broadcast.wav` using `fetch`. Opening `index.html` directly as `file://` may block the broadcast.
- Press START RECEIVER to allow sound; check SOUND ON and computer volume.
- The voice is a deliberately synthetic English radio announcer, not a recording of a real newscast.
