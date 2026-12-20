NAIL STUDIO — RECIPROCITY / MANİKÜRCÜ

KURULUM
index.html, style.css, script.js ve diagram.svg aynı klasörde olmalı. index.html dosyasını tarayıcıda açmak yeterli; internet, kurulum veya kütüphane gerekmez. GitHub Pages'te AybukeUlu12.github.io reposundaki in-class-reciprocity klasörü olarak yayınlanır.

KULLANIM
1. Bir tırnağa, sonra bir renge dokun (Paint a nail).
2. Manikürcü bir sonraki tırnak için renk önerir (The artist answers).
3. "Yes, paint it" (Y) önerilen rengi sürer. "No, something else" (N) yeni bir öneri ister.
4. A · She forgets: "hayır" hatırlanmaz, hep aynı öneri gelir, yüz nötr kalır.
5. B · She remembers: "hayır" dediğin renkler hatırlanır, bir daha önerilmez, paletin üstü çizilir; yüz meraklı olur.
6. A/B değişimi ve Reset temiz başlangıç yapar. Reset kuralı (A/B) değiştirmez.

TASARIM AYARLARI (script.js başındaki DESIGN)
consultant.suggestedOffset: önerinin seçtiğin renkten kaç adım sonra başladığı.
consultant.rejectionStep: B'de art arda her "hayır"dan sonra önerinin kaç adım daha kaydığı.
consultant.curiousAfter: kaç "hayır"dan sonra yüzün meraklı olduğu.
consultant.delightedMs: "evet"ten sonra sevinçli yüzün kaç milisaniye kaldığı.
moods: yüz ifadeleri ve etiketleri.

ELLE KONTROL
- B: bir renk seç, "No" de: yüz meraklı olmalı, reddedilen renk listede ve palette üstü çizili görünmeli.
- B: tekrar "No" de: öneri değişmeli, reddedilen renkler bir daha önerilmemeli.
- B: "Yes" de: renk sıradaki tırnağa sürülmeli, yüz sevinçli olmalı, sonra normale dönmeli.
- A: aynı işlemler: öneri hep aynı kalmalı, hafıza tutulmamalı.
- Reset: tırnaklar ve konuşma sıfırlanmalı, A/B aynı kalmalı.
- Y / N tuşları sadece bir öneri varken çalışmalı. Telefonda boyayınca sayfa manikürcüye kaymalı.
