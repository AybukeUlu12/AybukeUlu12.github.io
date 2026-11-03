LAG MIRROR — BODY MEMORY
========================

KURULUM
1. ZIP dosyasını bir klasöre çıkarın.
2. index.html dosyasına çift tıklayarak güncel bir tarayıcıda açın.
3. İnternet, sunucu, kamera izni veya ek paket gerekmez.
4. GitHub Pages kullanacaksanız index.html, style.css ve script.js dosyalarını aynı klasöre yükleyin. GitHub Pages'i bu klasörün bulunduğu branch/klasöre göre etkinleştirin.

KONTROLLER
- BEGIN EXPERIENCE: Deneyimi başlatır.
- Fare / dokunma: Sahne üzerinde sürükleyerek PRESENT figürünü hareket ettirir.
- Ok tuşları: PRESENT figürünü hareket ettirir.
- 0: Neutral Pose
- 1: Raise Hand
- 2: Reach Up
- 3: Open Arms
- 4: Lean
- CONDITION A: Eş zamanlı yansıma (0 saniye).
- CONDITION B: 3 saniye gecikmeli yansıma.
- PAUSE/RESUME: Deneyim zamanını durdurur ve kaldığı yerden devam ettirir.
- RESET: Deneyimi başlangıç durumuna getirir; geçmiş kayıtlarını siler.
- A/B koşulu değiştirilince deneyim otomatik sıfırlanır.
- Sekme gizlenirse ya da pencere odağını kaybederse otomatik Pause uygulanır.

AYARLAR
script.js dosyasının en üstündeki DESIGN nesnesinde:
- colors: PRESENT ve PAST figürlerinin renkleri
- delaySeconds: Condition B gecikmesi (varsayılan 3)
- poseTransitionSeconds: Poz değişim animasyonu süresi
- keyboardSpeed: Ok tuşlarıyla hareket hızı
- movementRangeX / movementRangeY: Hareket alanı sınırları
- particleCount: Silüet başına parçacık sayısı (yavaş cihazlarda azaltılabilir)
- trailCount / trailDurationSeconds: Işık izleri ve görünürlük süreleri
- memoryBufferSeconds: Geçmiş kayıt tamponu; delaySeconds değerinden büyük tutulmalı
- historySampleSeconds: Geçmiş örnekleme aralığı
- figureHeightRatio: Silüet boyu
- ambientParticleCount: Arka plan parçacıkları
- maxPixelRatio: Canvas çözünürlük çarpanı

UYGULAMA MANTIĞI
DESIGN -> STATE -> INPUT -> RULE -> OUTPUT
- INPUT: Konum ve poz seçimi
- RULE: Zaman damgalı poz ve konum geçmişi; A'da 0, B'de 3 saniye gecikme
- STATE: Deneyim zamanı, şimdiki konum, poz geçişi, geçmiş örnekleri
- OUTPUT: Canvas üzerinde iki parçacık figürü ve zamansal izler

SINIR DURUMLARI
- Sahne dışına sürükleme hareketi sınırda tutulur; parmak/fare bırakılınca son konum korunur.
- Poz tuşları etkin değilken (başlamamış/paused) hareket uygulanmaz.
- Hızlı poz değişiminde yeni geçiş o anki ara pozdan başlar.
- Pause sırasında zaman ve animasyon sabit kalır; Resume devam eder.
- Reset geçmişi siler ve Neutral Pose'a döner.
- Erişilebilirlik için hareketin anlamı yalnızca renkle değil PRESENT/PAST etiketleriyle de belirtilir.
- Reduced motion sistem tercihinde parçacık titreşimi ve hareket izleri azaltılır.

ÖNERİLEN MANUEL TEST
1. A koşulunu seç, BEGIN'e bas, 1 ve 3 tuşlarını kullan. İki figür eş zamanlı mı?
2. B koşulunu seç, BEGIN'e bas, 1 tuşuna bas; 3 saniye sonra PAST kolunu kaldırıyor mu?
3. Hareketi durdur: PAST kalan hareketleri bitiriyor mu?
4. Pause sırasında iki figür de sabit mi? Resume sonrası hareket devam ediyor mu?
5. Reset sonrası iki figür merkezde ve Neutral Pose'da mı?
6. Fare, dokunma, ok tuşları ve 0–4 tuşları çalışıyor mu?
7. Deneyim sırasında sekme değiştirince otomatik Pause oluyor mu?
8. İki koşulu aynı görevle sınıf arkadaşına denet; fark etme anını ve kontrol hissini sor. Gerçek gözlemleri ayrıca not al.

NOT
Bu proje gerçek kamera tabanlı motion capture veya 3D model kullanmaz. Parçacıklar, 2D eklem noktaları çevresinde programatik olarak çizilir.
