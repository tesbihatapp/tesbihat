# Katkıda bulunma

Tesbihat'a vakit ayırdığınız için teşekkür ederiz. Küçük bir yazım düzeltmesi bile uygulamayı kullanan herkese fayda sağlar.

## Metin hatası bildirmek

Tesbihat, dua veya Cevşen metinlerinde yanlış bir harf, hareke, okunuş ya da meal görürseniz:

1. [Yeni bir issue](https://github.com/tesbihatapp/tesbihat/issues/new/choose) açıp **Metin düzeltmesi** şablonunu seçin.
2. Hangi sayfa ve hangi bölüm olduğunu, yanlış ve doğru hâlini yazın.
3. Mümkünse kaynağını belirtin (ör. Risale-i Nur'daki sayfa, mushaf sayfası).

Arapça metinler ve mealler hassas olduğu için düzeltmeleri kaynağıyla birlikte kontrol ederek alıyoruz.

## Hata bildirmek veya öneri yapmak

- **Hata:** Ne yaptığınızı, ne beklediğinizi ve ne olduğunu, kullandığınız cihaz ve tarayıcıyla birlikte yazın. Ekran görüntüsü çok yardımcı olur.
- **Öneri:** Hangi ihtiyacı karşılayacağını anlatın. Büyük değişikliklere başlamadan önce bir issue açarsanız birlikte konuşabiliriz.

## Kod katkısı

Uygulama derleme adımı olmayan düz HTML/CSS/JavaScript'tir.

```bash
git clone https://github.com/tesbihatapp/tesbihat.git
cd tesbihat
npm ci                       # yalnızca testler için
python3 -m http.server 3000  # http://localhost:3000
npm test
```

1. Depoyu fork edin ve `main` dalından yeni bir dal açın (ör. `duzeltme/ikindi-meal`).
2. Değişikliğinizi yapın; mümkünse `tests/` altına bir test ekleyin.
3. `npm test` komutunun geçtiğinden emin olun.
4. Telefon genişliğinde (ör. 390 px) ve hem açık hem koyu temada kontrol edin.
5. Pull request açın ve neyi neden değiştirdiğinizi kısaca yazın.

### Dikkat edilecekler

- **Kullanıcı verisi:** Sayaçlar ve ayarlar `localStorage`'da `tesbihat:` önekli anahtarlarla tutulur. Bir anahtarın biçimini değiştirirseniz eski veriyi okuyabilen bir geçiş (migration) ekleyin; kimsenin sayacı kaybolmasın.
- **Service worker:** Yeni bir dosya eklediyseniz ve çevrim dışı da açılması gerekiyorsa `service-worker.js` içindeki listeye ekleyin ve `CACHE_VERSION` değerini artırın.
- **Temalar:** Renkleri doğrudan yazmak yerine `var(--accent-color)`, `var(--surface-elevated)` gibi tema değişkenlerini kullanın.
- **Erişilebilirlik:** Dokunma alanları en az 44 px olsun, düğmelerin anlaşılır etiketleri olsun.
- **Gizlilik:** Uygulama kişisel veri toplamaz. Analitik, reklam veya üçüncü taraf takip kodu eklemeyin.
- **Gizli bilgiler:** API anahtarı, şifre gibi bilgileri depoya eklemeyin. (`firebase-config.js` içindeki web ayarları gizli değildir.)
