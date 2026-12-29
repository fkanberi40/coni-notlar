# Coni Notlar

[Android 1.0](https://github.com/fkanberi40/coni-notlar/releases/tag/v1.0.0) · [Android ve Windows 1.1 beta](https://github.com/fkanberi40/coni-notlar/releases/tag/v1.1.0-beta.1) · [Geri bildirim](https://github.com/fkanberi40/coni-notlar/issues/new?template=feedback.md)

<img src="screenshots/setup.png" width="30%" alt="PIN oluşturma"> <img src="screenshots/notes.png" width="30%" alt="Not listesi"> <img src="screenshots/editor.png" width="30%" alt="Düzenleyici">

*Örnek verilerle Chromium üzerinde çalışan uygulama arayüzü.*

## Önce notlarını koru

1.0 sürümü Türkçe ve çevrimdışıdır. İnternet izni istemez. 1.1 beta ayrı kurulur. Eski uygulamayı silme. Önce 1.0 içinde **Cihazdaki notlar ve yedekler → Şifreli yedek kaydet** seçeneğiyle .coni dosyası oluştur. Her iki yeni uygulamada da ilk ekrandan **Mevcut defteri aç** seçip aynı dosyayı ve yedek alırken kullandığın PIN’i gir. Notların açıldığını kontrol et.

İlk kez kullanıyorsan tek cihazda bir defter oluştur, kurtarma kodunu ayrı ve güvenli bir yerde sakla. Bir örnek not ekleyip **Yedekler ve eşitleme → Şifreli yedek kaydet** ile diğer cihaza aktar. İki cihazda aynı PIN ile ayrı defter oluşturmak eşitleme sağlamaz. Açık deftere yedek birleştirmek de anahtarı değiştirmez.

## Windows ve Android arasında eşitleme

1. Android 8 veya üzeri ve güncel Android System WebView gerekir. Windows 10/11 x64 için .NET Framework 4.8 ve Edge WebView2 Runtime gerekir. ZIP’in tamamını çıkarıp ConiNotlar.exe dosyasını çalıştır. Windows paketi imzasızdır.
2. İki cihazı aynı güvenilir yerel ağa bağla. Windows’ta **Yedekler ve eşitleme → Eşitlemeyi aç** seç. Sorulursa yalnızca özel ağ erişimine izin ver. Modemde port açma.
3. Bilgisayarda görünen IPv4 adresini telefondaki aynı menüye yaz ve eşitlemeyi aç. İki uygulama açık, görünür ve kilitsizken telefon 15 saniyede bir bağlanır. İstersen **Şimdi eşitle** seçeneğini kullan.
4. İki yönde birer deneme notu gönder. Bağlantı kurulmazsa PC adresini, ortak yedeği ve ağdaki cihazların birbirine erişebildiğini kontrol et. Durdurmak için iki tarafta eşitlemeyi kapat.

1.1 beta yerel ağ bağlantısı için Android internet iznini kullanır. PC TCP 41387 üzerinden bağlantı bekler. Aynı yedeği açabilen başka bir cihaz güvenilir ağda eşitleme yapabilir. Yedekleri paylaşma. Altı haneli PIN sınırlı koruma sağlar. Metin olarak dışa aktarılan notlar şifresizdir.

Aynı not iki yerde değişirse ikinci kopya korunur. Bir cihazdan kalıcı silinen not diğerinden geri gelebilir. Önce çöp kutusunu eşitle. PIN veya kurtarma kodunu değiştirmek eşitleme anahtarını değiştirir. İki taraftan da yedek alıp yeni ortak yedekle yeniden kurulum yap. Verileri doğrulamadan uygulamaları kaldırma.

## Deneme ve geliştirme

Gerçek cihazlar arası bağlantı henüz doğrulanmadı. Önce örnek notlarla dene. [Geri bildirim formunda](https://github.com/fkanberi40/coni-notlar/issues/new?template=feedback.md) işletim sistemi sürümünü, adımlarını ve sonucu yaz. Kişisel bilgi, IP, PIN, kurtarma kodu veya yedek ekleme.

Derleme komutları [İngilizce rehberde](README.md) yer alıyor. Lisans [MIT](LICENSE).
