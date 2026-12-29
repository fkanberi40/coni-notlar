# Coni Notlar 1.0

Android 8 ve üzeri için Türkçe, çevrimdışı not defteri. Güncel Android System WebView gerekir. Uygulama internet izni istemez.

## İlk kullanım

Yeni bir defter için altı haneli PIN belirleyip kurtarma kodunu başka bir güvenli yere kaydet. Eski defterini kullanacaksan ilk ekranda **Mevcut defteri aç** ile en güncel .coni yedeğini veya notlarını içeren kişisel HTML kopyanı seç. Dosyanın PIN’ini gir. Boş kurulum sayfası not içermez.

Defter açıksa **Cihazdaki notlar ve yedekler** menüsünden yedek alabilir veya notları birleştirebilirsin. Eski yedekler oluşturuldukları zamanki PIN ile açılır. PC ile otomatik eşitleme yoktur. Uygulama verilerini temizlemeden veya kaldırmadan önce mutlaka yedek al ve açıldığını kontrol et. Metin olarak kaydettiğin tekil notların şifrelenmediğini unutma.

## Derleme

Linux üzerinde JDK 21, Android SDK Platform 35, Build Tools 35.0.0, zip ve OpenSSL ile ANDROID_HOME ayarlandıktan sonra bash build.sh komutuyla paketi oluştur. Önce Node.js 22 ve npm ile npm ci ve npm test komutlarını çalıştır. Arayüz derleme sırasında oluşturulur.

İlk derleme build/keys içinde yeni bir imza anahtarı oluşturur. Özel anahtarlar bu arşive dahil edilmedi. Farklı imzalı bir APK mevcut kurulumun üzerine yüklenemez. Uygulamayı kaldırmadan önce notları yedekle.

## Lisans

[MIT](LICENSE). Bağımlılıklar kendi lisanslarına tabidir.
