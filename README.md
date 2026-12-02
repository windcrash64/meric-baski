# Maven dijital baskı kataloğu

Türkçe site kök dizinde, İngilizce sürüm `/en/` altında yayınlanır. [Canlı site](https://meric-baski.vercel.app/).

## Çalıştırma ve yayın

Node.js 22.12 veya daha yeni bir sürümle proje kökünde çalıştırın.

```sh
npm ci
npm run dev
npm run build
npm run preview
```

Vercel, `claude/dijital-baski-website-9563dx` dalında `npm run build` çalıştırır ve `dist/` dizinini yayınlar. Yerel geliştirme ve yayın aynı Astro sayfalarını kullanır. Önceki tasarım referansı `6cf0dc7` commit’idir.

## Katalog ve tasarım

- Güncel sayfalar `catalog-site/`, üretici verileri ve WebP görselleri `maven-update/catalog/` içindedir. Her kart ve ürün sayfası aynı katalog kaydındaki modeli, görseli ve teknik kaynağı kullanır. Ana sayfa sürgüsü dört makine ailesinin özgün temsili stüdyo çizimlerini gösterir. Aile sayfasındaki 3B inceleme ile modele ait gerçek ürün fotoğrafı ayrı sunulur.
- Önceki taslağın başlığı, logosu, ürün sürgüsü, ikonları ve temel stilleri `src/components/` ve `src/styles/` içinden kullanılır. Archivo başlık ve gövde metnini, IBM Plex Mono teknik değerleri taşır. CMYK renkleri uygulama bağlantılarını ve seçili durumu ayırır.
- Masaüstünde ürün ve teknik bilgi yan yana durur. Telefonda önce kırpılmamış makine görünür. Sürgüde önceki, sonraki ve duraklat kontrolleri bulunur. Hareket azaltma tercihinde otomatik geçiş durur.
- Ürün bağlantıları Türkçede `/makineler/<id>/`, İngilizcede `/en/machines/<id>/` biçimini korur. Önceki aile ve sektör adresleri doğrudan içerik sunar. Katalogda bulunmayan eski ürün kodları ilgili güncel bölüme yönlenir.
- Teklif sayfası, ziyaretçinin düzenleyip kopyalayabildiği bir talep metni üretir. Şirketin doğrulayacağı iletişim kanalları, Ainkjet yetkisi ve alt marka adı yayımlanacak metni belirler.

`src/content/`, önceki taslak sayfaları ve Blender varlıkları tarihsel tasarım çalışmasını içerir. Teknik görsel ve ürün özellikleri için güncel kataloğu kullanın.

[Tasarım yöntemi ve yeni proje başlangıç metni](docs/tasarim/web-tasarim-ilkeleri.md) · [Sektör karşılaştırması](docs/research/09-urun-sunumu.md)
