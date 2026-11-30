# Üçüncü taraf kütüphaneler

Uygulamanın çevrim dışı da metinleri gösterebilmesi için bu dosyalar CDN yerine depodan sunulur. Simgeler doğrudan SVG olarak koda gömülüdür (tesbih simgesi uygulamaya özeldir).

| Dosya | Sürüm | Lisans | Kaynak |
| --- | --- | --- | --- |
| `marked.min.js` | marked 12.0.1 | MIT | https://github.com/markedjs/marked |
| `purify.min.js` | DOMPurify 3.0.8 | Apache-2.0 veya MPL-2.0 | https://github.com/cure53/DOMPurify |
| Arayüz simgeleri (`main.js` içindeki `UI_ICONS` ve `index.html`) | Lucide 1.84.0 | ISC, bkz. `LICENSE-lucide.txt` | https://lucide.dev |

Güncellemek için aynı dosyaları jsDelivr'den indirip değiştirin (ör. `https://cdn.jsdelivr.net/npm/marked@<sürüm>/marked.min.js`) ve `service-worker.js` içindeki `CACHE_VERSION` değerini artırın.
