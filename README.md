# ✈️ SkyRoute Mobil — Uçak Bileti Rezervasyon Uygulaması

**SkyRoute**, React Native (Expo) ve Firebase altyapısı kullanılarak geliştirilmiş, gerçek zamanlı koltuk yönetimi, canlı uçuş verisi entegrasyonu, kampanya/kupon sistemi ve çoklu para birimi/dil desteği sunan kapsamlı bir mobil uçak bileti rezervasyon uygulamasıdır.

---

## 🎯 Temel Özellikler

* **Uçuş Arama & Akıllı Otomatik Tamamlama:** Tek yön (`One-Way`) ve gidiş-dönüş (`Round-Trip`) uçuş aramaları; Türkçe karakter ve büyük/küçük harf duyarlılığını ortadan kaldıran (`normalizeText`) şehir/IATA havalimanı kodu çözümlemesi.
* **Canlı Uçuş Verisi & Yedekleme (Fallback) Mimarisi:** Aviationstack REST API üzerinden gerçek zamanlı uçuş verileri çekilir; API kota limiti veya bağlantı kesintisi durumunda uygulama kesintisiz çalışmaya devam edecek şekilde dinamik veri üretimine (fallback) geçer.
* **Gerçek Zamanlı Koltuk Seçimi ve Çakışma Önleme:** Cloud Firestore `onSnapshot` dinleyicileri ile uçaktaki dolu/boş koltuklar anlık olarak senkronize edilir. Ödeme anında yapılan son saniye çakışma kontrolü ve atomik `arrayUnion` / `arrayRemove` işlemleriyle aynı koltuğun iki farklı yolcuya satılması (double booking) engellenir.
* **Tarife Paketleri & Dinamik Fiyatlandırma:** `EcoFly`, `ExtraFly` ve `PrimeFly` paketleri, kabin sınıfı (`Economy` / `Business`), koltuk konum farkları ve çoklu yolcu (maksimum 6 yolcu) hesaplamaları.
* **Kampanyalar & Kupon Kodu Sistemi:** Özel **Kampanyalar** sekmesi ve ödeme ekranı üzerinden uygulanabilen indirim kuponları (Örn: `YILBASI15` ile %15, `ERKEN10` ile %10 indirim).
* **Kapsamlı Yolcu, İletişim ve Ödeme Doğrulamaları:**
  * 11 haneli T.C. Kimlik Numarası format kontrolü
  * Ülke kodu seçici (`+90`, `+1`, `+44`, `+49`, `+33`) ve seçilen ülkeye göre otomatik telefon maskeleme/hane kontrolü
  * Otomatik kart numarası ve son kullanma tarihi (`AA/YY`) biçimlendirme
* **Dijital Biniş Kartı & Bilet Yönetimi:** Benzersiz 6 haneli PNR kodu üretimi, aktif biletlerin görüntülenmesi ve iptal edilen biletlerde seçili koltukların anlık olarak tekrar boşa çıkarılması.
* **Kimlik Doğrulama & Uygulama Tercihleri:** Firebase Authentication ile kayıt, giriş, şifre sıfırlama, hesap silme ve Ayarlar sekmesi üzerinden **Dil (`TR` / `EN`)** ile **Para Birimi (`TRY ₺` / `USD $` / `EUR €`)** geçişi.

---

## 🏗️ Yazılım Mimarisi (3 Katmanlı Yapı)

```text
ucak_bilet_mobil/
├── App.js                        # Navigasyon kökü (Auth Guard, Bottom Tabs & Native Stack)
├── .env.example                  # Örnek ortam değişkenleri şablonu
├── package.json                  # Proje bağımlılıkları
└── src/
    ├── config/
    │   └── firebase.js           # [Data Access] Firebase App, Auth & Firestore yapılandırması
    ├── services/
    │   └── flightApi.js          # [Data Access] Aviationstack API servisi ve fallback mantığı
    ├── context/
    │   ├── AuthContext.js        # [Business Logic] Kullanıcı oturumu ve hesap yaşam döngüsü
    │   └── BookingContext.js     # [Business Logic] Rezervasyon, fiyat, kupon ve koltuk kuralları
    └── screens/                  # [Presentation] Kullanıcı arayüzü ekranları
        ├── AuthScreen.js         # Giriş ve kayıt ekranı
        ├── HomeScreen.js         # Uçuş arama motoru ve kampanya duyurusu
        ├── FlightResultsScreen.js# Uçuş listeleme ve filtreleme ekranı
        ├── SeatSelectionScreen.js# İnteraktif uçak koltuk haritası
        ├── CheckoutScreen.js     # Yolcu bilgileri, kupon ve ödeme ekranı
        ├── CampaignsScreen.js    # Kampanyalar ve kupon doğrulama sekmesi
        ├── MyTicketsScreen.js    # PNR bilet listesi ve iptal yönetimi
        └── SettingsScreen.js     # Dil, para birimi ve hesap ayarları