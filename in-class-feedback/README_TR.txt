FREQUENCY 404 — FEEDBACK / KAYIP YAYIN

KURULUM
index.html, style.css, script.js, broadcast.wav ve diagram.svg aynı klasörde olmalı. index.html dosyasını tarayıcıda açmak yeterli; kütüphane veya kurulum gerekmez. Ses, START RECEIVER düğmesine basıldıktan sonra başlar (tarayıcı kuralı). GitHub Pages'te AybukeUlu12.github.io reposundaki in-class-feedback klasörü olarak yayınlanır.

KULLANIM
1. A · Basic veya B · Enhanced seç. Koşul değişince deneme 96.5 MHz'den yeniden başlar.
2. START RECEIVER'a bas.
3. Büyük kadranı yana sürükle ya da kadrana odaklanıp ok tuşlarını kullan (Home / End uçlara gider). + ve − düğmeleri de çalışır.
4. PAUSE durdurur, RESET başa alır, SOUND ON / OFF sesi açıp kapatır.

TASARIM AYARLARI (script.js başındaki DESIGN)
hiddenFrequency: gizli yayının frekansı (101.7).
receptionRadius: yayının kaç MHz uzaktan duyulmaya başladığı (5). Küçülürse bulmak zorlaşır.
lockThreshold: "SIGNAL LOCKED" için gereken güç yüzdesi (99).
startFrequency: her denemenin başladığı frekans (96.5).
broadcastAudibleFrom: yayının parazitin içinden duyulmaya başladığı güç (0.18).

ELLE KONTROL
- A: güç göstergesi görünmemeli; sadece frekans, dalga ve ses değişmeli.
- B: güç göstergesi, yüzde ve WEAK / MODERATE / STRONG görünmeli.
- 101.7 MHz'e gelince iki koşulda da "SIGNAL LOCKED" görünmeli.
- A ile B arasında geçince frekans 96.5'e dönmeli.
- PAUSE dalgayı ve sesi durdurmalı; RESET başlangıç durumuna dönmeli.
- SOUND OFF sesi kapatmalı; B'de gösterge çalışmaya devam etmeli.
- Kadran klavye (ok tuşları) ve dokunmatikle çalışmalı.
