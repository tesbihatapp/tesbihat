# Tesbihat

Namaz sonrası tesbihatları, zikirleri, duaları ve Cevşen'i tek yerde toplayan, ücretsiz ve reklamsız bir web uygulaması (PWA).

**Uygulama:** [tesbihat.app](https://tesbihat.app)

Telefonunuzda açıp "Ana ekrana ekle" dediğinizde uygulama gibi çalışır, internet olmadan da açılır. Hiçbir kişisel veri toplanmaz; sayaçlarınız ve ayarlarınız yalnızca kendi cihazınızda saklanır.

<p align="center">
  <img src="docs/ekran-zikirmatik.png" alt="Zikirmatik ekranı" width="260">
  <img src="docs/ekran-tesbihat.png" alt="Sabah tesbihatı ve sayaç" width="260">
  <img src="docs/ekran-koyu.png" alt="Koyu tema" width="260">
</p>

## Özellikler

- **Beş vakit tesbihat:** Sabah, öğle, ikindi, akşam ve yatsı tesbihatları; Türkçe okunuş, meal ve yalnızca Arapça görünüm.
- **Zikirmatik:** Namaz sonrası 33/33/33 tesbihini adım adım sayan dijital tesbih. Hazır zikirler, kendi zikrinizi ekleme, tur sayımı, günlük seri ve son 7 günün özeti.
- **Her zikre ayrı sayaç:** Metnin içindeki her tekrarlı zikrin kendi sayacı vardır; geri alma, sıfırlama ve titreşimli geri bildirim içerir. Vakit tesbihatlarındaki sayaçlar her yeni günde sıfırdan başlar.
- **Dualar:** Bir Kırık Dilekçe, Kur'an-ı Kerim'den ve hadislerden dualar; favorilere kaydetme ve kişisel dua.
- **Cevşen-i Kebîr:** Bablar ve dua metni; Arapça, okunuş ve meal ayrı ayrı açılıp kapatılabilir.
- **Üç Aylar:** Recep, Şaban ve Ramazan içerikleri ile kişisel çetele.
- **Ortak Dua:** Arkadaşlarınızla bağlantı paylaşarak ortak hatim veya ortak Cevşen okuma odası.
- **Esmâü'l-Hüsnâ açıklamaları:** Metinde geçen isimlere dokununca anlamı görünür.
- **Okuma kolaylığı:** 10 tema, açık/koyu mod, yazı boyutu ayarı, ekran yakınlaştırma desteği.

## Yerelde çalıştırma

Uygulama düz HTML, CSS ve JavaScript'tir; derleme adımı yoktur. Dosyaları bir yerel sunucuyla açmanız yeterlidir (doğrudan `file://` ile açınca içerikler yüklenmez):

```bash
git clone https://github.com/tesbihatapp/tesbihat.git
cd tesbihat
python3 -m http.server 3000
```

Ardından tarayıcıda `http://localhost:3000` adresini açın. Node.js kullanıyorsanız `npx serve .` da olur.

### Testler

```bash
npm ci
npm test
```

Testler [Vitest](https://vitest.dev) ve jsdom ile çalışır; GitHub Actions her push ve pull request'te otomatik çalıştırır.

## Proje yapısı

| Dosya / klasör | Ne işe yarar |
| --- | --- |
| `index.html` | Uygulamanın tek sayfası |
| `main.js` | Uygulamanın büyük kısmı: sayfalar, sayaçlar, dualar, temalar, Ortak Dua |
| `zikirmatik.js` | Zikirmatik sayfası (bağımsız modül) |
| `styles.css` | Bütün stiller; tema renkleri CSS değişkenleriyle gelir |
| `service-worker.js` | Çevrim dışı çalışma ve önbellek |
| `sabah.md`, `OgleTesbihat.md`, `IkindiTesbihat.md`, `AksamTesbihat.md`, `YatsiTesbihat.md` | Tesbihat metinleri (Türkçe okunuş ve meal) |
| `*CleanAR.md` | Aynı tesbihatların yalnızca Arapça hâli |
| `BirKirikDilekce.txt`, `KuranDualari.txt`, `HadislerdenDualar.txt` | Dua kaynakları |
| `GunlukZikirler.md`, `AksamYatsiZikirleri.md`, `zikir-defaults.json` | Zikirler |
| `cevsen/` | Cevşen-i Kebîr bablarının metinleri |
| `uc-aylar/` | Üç Aylar içerikleri ve çetele ayarları |
| `names.json` | Esmâü'l-Hüsnâ anlamları |
| `names.rtf`, `manual_keys_auto.json` | İsim listesiyle ilgili yardımcı dosyalar (uygulama bunları yüklemez) |
| `firebase-config.js`, `firestore.rules` | Ortak Dua için Firebase ayarı ve güvenlik kuralları |
| `vendor/` | Çevrim dışı çalışabilmek için depoda tutulan kütüphaneler (marked, DOMPurify) |
| `tests/` | Otomatik testler |
| `docs/` | README'deki ekran görüntüleri |

### Metinlerdeki sayaçlar

Markdown dosyalarında `(counter:33)` yazan bir satır, o noktaya 33 hedefli bir sayaç ekler. "(33 defa)" gibi 7 ve üzeri tekrar içeren satırlara sayaç kendiliğinden eklenir. Meal bloğu `|tercume| ... |/tercume|` işaretleri arasına yazılır.

## Yayınlama

- `main` dalına gelen her değişiklik GitHub Actions ile `gh-pages` dalına kopyalanır ve [tesbihat.app](https://tesbihat.app) adresinde yayına girer.
- `staging` dalı aynı şekilde [tesbihat.app/staging](https://tesbihat.app/staging/) adresine yayınlanır; değişiklikleri önce orada deneyebilirsiniz.
- Service worker dosyaları önce önbellekten verir ve arka planda günceller; böylece uygulama zayıf bağlantıda da anında açılır ve kullanıcılar değişiklikleri bir sonraki açılışta görür.
- Önemli bir sürümde `service-worker.js` içindeki `CACHE_VERSION` değerini artırın. Yeni service worker bütün dosyaları baştan indirir, eski önbelleği siler ve uygulamada "Yeni sürüm hazır" bildirimi gösterir.

## Her yıl yapılacaklar

Üç Aylar çetelesi, Recep, Şaban ve Ramazan'ın başlangıç ve bitiş günlerini `main.js` içindeki `UCAYLAR_DATE_RANGES` listesinden alır. Diyanet yeni yılın dini günler takvimini yayımlayınca, Recep'in başladığı yılı anahtar yaparak yeni sezonu ekleyin:

```js
2027: {
  recep: { start: 'YYYY-MM-DD', end: 'YYYY-MM-DD' },
  saban: { start: 'YYYY-MM-DD', end: 'YYYY-MM-DD' },
  ramazan: { start: 'YYYY-MM-DD', end: 'YYYY-MM-DD' },
},
```

## Ortak Dua (Firebase) kurulumu

Ortak Hatim ve Ortak Cevşen odaları Firebase (Firestore ve anonim giriş) kullanır. Kendi kopyanızda bu özelliği çalıştırmak için:

1. Firebase Console'da bir proje oluşturun.
2. Authentication → Sign-in method bölümünden **Anonymous** girişini açın.
3. Bir Firestore veritabanı oluşturun.
4. `firebase-config.js` içindeki `window.FIREBASE_CONFIG` değerlerini kendi projenizin web ayarlarıyla değiştirin. Bu değerler gizli değildir; veriye erişimi `firestore.rules` korur.
5. `firestore.rules` içeriğini Firebase Console → Firestore → Rules bölümüne yapıştırın (veya Firebase CLI ile yükleyin).

## Katkıda bulunma

Metin düzeltmeleri, hata bildirimleri ve öneriler çok değerli. Nasıl katkı verebileceğinizi [CONTRIBUTING.md](CONTRIBUTING.md) dosyasında anlattık. Kısaca: bir hata ya da yanlış yazılmış bir ifade görürseniz bir [issue](https://github.com/tesbihatapp/tesbihat/issues) açın veya düzeltmeyi pull request olarak gönderin.

Görüş ve önerileriniz için: **tesbihatapp@gmail.com**

---

## English

**Tesbihat** is a free, ad-free progressive web app for the post-prayer *tesbihat*, dhikr, supplications and the Cevşen-i Kebîr, in Turkish with Arabic text. It works offline, keeps all data on the device, and includes a digital tasbih counter (Zikirmatik). Live at [tesbihat.app](https://tesbihat.app).

Run it locally with any static server (`python3 -m http.server 3000`) and run the tests with `npm ci && npm test`. Contributions are welcome; see [CONTRIBUTING.md](CONTRIBUTING.md).
