// Milo — Bilingual Dictionary (TR / EN)

window.MILO_I18N = {
  tr: {
    pageTitle: "Milo — Masanızdaki Canlı Dostunuz",
    nav: {
      experience: "Deneyim",
      dialogue: "Birlikte Yaşamak",
      capabilities: "Yetenekler",
      corporate: "Kurumsal",
      setup: "Kurulum",
      faq: "S.S.S.",
      inBox: "Kutu İçeriği",
      order: "Sipariş Et"
    },
    hero: {
      kicker: "YAPAY ZEKA MASAÜSTÜ ROBOTU · İPHONE İLE HAYAT BULUR",
      title: "Masanızın en canlı üyesi.",
      lead: "iPhone’unuzu mıknatıslı gövdesine yerleştirin; Milo anında canlansın. Gözlerinizin içine bakar, 360° sessizce size döner ve tek bir sözünüzle tüm uygulamalarınızı yönetir.",
      ctaPrimary: "Milo’yu Sipariş Et",
      ctaSecondary: "Kurulumu Keşfet ›",
      cursorHint: "İmlecinizi hareket ettirin — Milo gözleriyle ve 360° motorlu gövdesiyle sizi takip eder.",
      voiceCardLabel: "CANLI SES KOMUTU",
      trackingBadge: "TAKİP AKTİF",
      motorCentered: "0° MERKEZDE KİLİTLİ",
      motorLeft: (deg) => `${deg}° SOLA DÖNDÜ`,
      motorRight: (deg) => `+${deg}° SAĞA DÖNDÜ`,
      dockLabel: "Canlı deneyimi test edin",
      scenes: [
        {
          id: "briefing",
          tabTitle: "Göz Teması & Gün Özeti",
          tabSub: "Takvim + Gmail",
          emotion: "happy",
          lensMode: false,
          statusBadge: "Sizi Görüyor",
          userPrompt: "“Günaydın Milo, bugün beni neler bekliyor?”",
          miloReply: "“Günaydın! 14:00’te tasarım toplantın var ve ekibinden 2 önemli mail geldi.”",
          appKey: "calendar",
          appHeader: "Google Calendar & Gmail",
          appTitle: "14:00 Ürün Değerlendirmesi",
          appMeta: "2 öncelikli e-posta özetlendi",
          appPill: "Canlı Senkron"
        },
        {
          id: "camera",
          tabTitle: "Kamera Göz & Drive",
          tabSub: "Sol Göz Lens Olur",
          emotion: "veryHappy",
          lensMode: true,
          statusBadge: "4K Fotoğraf Modu",
          userPrompt: "“Milo, gülümsüyoruz — fotoğrafımızı çek ve Drive’a kaydet!”",
          miloReply: "“Harika çıkıyorsunuz! Işığı dengeledim ve kareyi Google Drive’a yedekledim.”",
          appKey: "drive",
          appHeader: "Google Drive",
          appTitle: "Milo_Ani_4K.jpg yüklendi",
          appMeta: "Otomatik renk ve ışık iyileştirme",
          appPill: "Yedeklendi"
        },
        {
          id: "whatsapp",
          tabTitle: "Sesle WhatsApp",
          tabSub: "Onaylı Gönderim",
          emotion: "listening",
          lensMode: false,
          statusBadge: "Mesaj Hazır",
          userPrompt: "“Ahmet’e WhatsApp’tan ‘Toplantıya 10 dk geç kalacağım’ yaz.”",
          miloReply: "“Ahmet için mesajın hazır. Göndermemi onaylıyor musun?”",
          appKey: "whatsapp",
          appHeader: "WhatsApp Mesajı",
          appTitle: "Alıcı: Ahmet Yılmaz",
          appMeta: "“Toplantıya 10 dk geç kalacağım”",
          appPill: "Onay Bekliyor"
        },
        {
          id: "focus",
          tabTitle: "Derin Odak Modu",
          tabSub: "Masaüstü Eşlikçisi",
          emotion: "thoughtful",
          lensMode: false,
          statusBadge: "Odak Süresi",
          userPrompt: "“Milo, 25 dakikalık odak sayacı başlat, sessizce eşlik et.”",
          miloReply: "“25 dakikalık odak modunu başlattım. Ben sessizce masanda nöbetteyim.”",
          appKey: "focus",
          appHeader: "Odak & Zamanlayıcı",
          appTitle: "24:59 Kalan Süre",
          appMeta: "Bildirim özetleme aktif",
          appPill: "Odakta"
        }
      ]
    },
    hud: {
      eyeContact: "Göz Teması",
      eyeContactOn: "Göz Teması Açık",
      hearMilo: "Sesini Dinle",
      trackingStatusWaiting: "İzin Bekleniyor",
      trackingStatusRequesting: "İzin İsteniyor...",
      trackingStatusActive: "Sizi Görüyor",
      trackingStatusDenied: "İzin Verilmedi",
      trackingStatusUnsupported: "Desteklenmiyor",
      trackingStatusClosed: "Kapalı",
      trackingFallbackOpening: "Kamera açılıyor...",
      trackingFallbackWaiting: "Kamera izni bekleniyor...",
      trackingFallbackDenied: "Kamera izni verilmedi veya cihaz bulunamadı.",
      trackingFallbackUnsupported: "Tarayıcı kamera erişimini desteklemiyor.",
      trackingFallbackClosed: "Kamera kapalı",
      autoTurn: "Otomatik Dönüş",
      motorReady: "Hazır",
      motorActive: "Aktif",
      motorStandby: "Beklemede",
      moodPrompt: "Ruh halini seçin",
      pause: "Duraklat",
      play: "Oynat"
    },
    emotions: {
      neutral: { title: "Sakin", speech: "“Merhaba! Ben Milo. Bugün sana nasıl eşlik edebilirim?”" },
      veryHappy: { title: "Çok Mutlu", speech: "“Yaşasın! Bugünkü tüm işlerini bitirdik, kutlama zamanı!”" },
      happy: { title: "Mutlu", speech: "“Sabah kahven hazır görünüyorsa günün planını anlatmaya başlıyorum.”" },
      listening: { title: "Dinliyor", speech: "“Seni dinliyorum... İstediğin her şeyi bana sorabilirsin.”" },
      thoughtful: { title: "Meraklı", speech: "“Hmm, elindeki kitabı inceliyorum... Kapak tasarımı harikaymış.”" },
      surprised: { title: "Şaşkın", speech: "“Vay canına! Yeni saç stilin sana çok yakışmış!”" },
      sad: { title: "Duygusal", speech: "“Bugün dışarıda sağanak yağmur var, çıkarken şemsiyeni unutma olur mu?”" },
      angry: { title: "Huysuz", speech: "“Hey! Enerjim bitmek üzere, beni şarja takmayı unuttun!”" },
      sleeping: { title: "Uykuda", speech: "“Zzz... İyi geceler. Sabah alarmında görüşürüz.”" }
    },
    marquee: {
      label: "Milo hepsine bağlanır ve sizin için kontrol eder.",
      phone: "Telefon"
    },
    experience: {
      eyebrow: "Tasarım ve Karakter",
      title: "Sizi görür. Sizi anlar. Sizinle hareket eder.",
      lead: "Soğuk ve ruhsuz masaüstü hoparlörlerini unutun. Milo, odada olduğunuzu fark eden, sevincinize ortak olan ve gözlerinizin içine bakan canlı bir karakterdir.",
      c1Title: "Gösterin, anlatsın.",
      c1Body: "Elinizdeki bir nesneyi, giymeyi düşündüğünüz kıyafeti veya merak ettiğiniz bir notu Milo’ya doğru tutmanız yeterli. Ne gördüğünü anında anlar, fikir verir ve sorularınızı doğal bir sohbetle yanıtlar.",
      c1Example: "“Milo, elimdeki kahve paketi hakkında ne düşünüyorsun?”",
      c2Title: "Her zaman göz temasında.",
      c2Body: "Masanızda hareket ettiğinizde Milo sessizce size doğru döner. Konuşurken her zaman yüzünüze bakar; selfie çekmek istediğinizde sol gözü kamera lensine dönüşür.",
      c2Example: "“Milo, gülümsüyoruz, fotoğrafımızı çek.”",
      c3Title: "Sıcak ses, gerçek mimikler.",
      c3Body: "Tekdüze robotik sesler yerine kendi sevimli tonuyla konuşur. Heyecanlandığında kıpırdanır, uyuduğunda nefes alır gibi dinlenir.",
      c4Title: "Gürültüde bile sizi anlar.",
      c4Body: "Kalabalık bir ortamda özel bir isim veya e-posta adresi söylediğinizde emin olamazsa, ekranda zarif bir yazı alanı açarak kolayca tamamlamanızı sağlar.",
      c5Title: "Kendi enerjisini korur.",
      c5Body: "Şarj seviyesini her an ekranda gösterir. Enerjisi azaldığında size haber verir ve pil sağlığını korumak için güvenli dinlenme moduna geçer."
    },
    dialogue: {
      eyebrow: "Birlikte Yaşamak",
      title: "Bir cümle söyleyin, gerisini Milo’ya bırakın.",
      lead: "Gün içindeki doğal anlardan birini seçin; Milo’nun size nasıl yanıt verdiğini ve nasıl tepki gösterdiğini görün.",
      faceLabel: "Yüz İfadesi",
      bodyLabel: "Gövde Hareketi",
      moments: [
        {
          moment: "Görsel Farkındalık",
          utterance: "“Milo, sence bu iki gömlekten hangisini giymeliyim?”",
          tag: "Stil ve Görüş",
          emotion: "surprised",
          faceReaction: "Şaşkın ve heyecanlı bakış",
          bodyMovement: "Sana doğru yaklaşır ve başını hafifçe eğer",
          reply: "“Sol elindeki lacivert keten gömlek bugünkü güneşli havaya çok daha uygun! Üstelik gözlerinin rengini ortaya çıkarıyor.”"
        },
        {
          moment: "Günlük Planlama",
          utterance: "“Yarın sabah 09:30’a dişçi randevusu ekle ve beni 08:00’de uyandır.”",
          tag: "Plan ve Alarm",
          emotion: "happy",
          faceReaction: "Sıcak gülümseme",
          bodyMovement: "Onaylamak için neşeyle sağa-sola sallanır",
          reply: "“Tamamdır! Yarın 09:30 dişçi randevunu takvimine işledim, 15 dakika öncesine hatırlatıcı koydum ve sabah 08:00 alarmını kurdum.”"
        },
        {
          moment: "Hızlı İletişim",
          utterance: "“Anneme WhatsApp’tan ‘Yoldayım, 20 dakikaya oradayım’ diye mesaj at.”",
          tag: "Mesajlaşma",
          emotion: "veryHappy",
          faceReaction: "Çok mutlu ve neşeli",
          bodyMovement: "Küçük bir sevinç dönüşü yapar",
          reply: "“Rehberinden anneni buldum ve WhatsApp mesajını hazırladım. Ekrana dokunup hemen gönderebilirsin!”"
        },
        {
          moment: "Anı Yakalama",
          utterance: "“Milo, bizi çek! Gülümseyince fotoğrafımızı kaydet.”",
          tag: "Anı Yakalama",
          emotion: "listening",
          faceReaction: "Sol gözü kamera lensine dönüşür",
          bodyMovement: "En iyi açı için kadrajı ortalar",
          reply: "“Harika görünüyorsunuz! 3... 2... 1... Çektim! Fotoğrafınızı hem galerine hem de bulut albümüne kaydettim.”"
        },
        {
          moment: "Masaüstü Arkadaşlığı",
          utterance: "“Çok yorucu bir gündü Milo, bana biraz moral ver.”",
          tag: "Arkadaşlık",
          emotion: "thoughtful",
          faceReaction: "Şefkatli ve meraklı gözler",
          bodyMovement: "Yavaşça yanına sokulur",
          reply: "“Bugün gerçekten çok çalıştın. Şimdi arkana yaslanıp derin bir nefes alma sırası sende. İstersen çalışma masanın ışığını biraz kısayım?”"
        }
      ]
    },
    capabilities: {
      eyebrow: "Gündelik Hayatınızla Uyumlu",
      title: "Telefonunuzdaki her şey, artık sesinizin ucunda.",
      lead: "Elleriniz doluyken veya çalışmaya odaklanmışken telefonunuzu elinize almanıza gerek yok. Milo tüm favori uygulamalarınızla uyum içinde çalışır.",
      items: [
        { title: "Anlık Kamera ve Selfie", desc: "Elinizdekini görür, okur veya en güzel anlarınızı hatıra fotoğrafı olarak çeker." },
        { title: "Takvim ve Randevular", desc: "Günlük planınızı özetler ve yeni toplantılarınızı hatırlatmasıyla birlikte takviminize işler." },
        { title: "Alarmlar ve Sayaçlar", desc: "Sabah uyanma alarmınızı veya mutfaktaki kahve zamanlayıcınızı saniyeler içinde kurar." },
        { title: "WhatsApp ve Mesajlar", desc: "Sevdiklerinize göndermek istediğiniz mesajları hazırlar, tek onayınızla anında iletir." },
        { title: "Hızlı Aramalar", desc: "“Annemi ara” dediğinizde rehberden doğru kişiyi bulur ve aramayı hemen başlatır." },
        { title: "Yapılacaklar Listesi", desc: "Aklınıza gelen fikirleri ve alışveriş listesini unutmadan anımsatıcılarınıza ekler." },
        { title: "Doğum Günü Hatırlatma", desc: "Rehberinizdeki arkadaşlarınızın yaklaşan doğum günlerini önceden size haber verir." },
        { title: "Hava Durumu ve Yol Tarifi", desc: "Evden çıkmadan önce hava tahminini söyler ve gideceğiniz yerin rotasını haritada açar." },
        { title: "Günlük Hareket ve Adım", desc: "Gün içinde kaç adım attığınızı ve ne kadar aktif kaldığınızı sizinle paylaşır." },
        { title: "E-Posta ve Bulut Albümü", desc: "Yeni gelen önemli e-postalarınızı sesli okur, çektiği fotoğrafları bulut hesabınıza yedekler." }
      ]
    },
    setup: {
      eyebrow: "Zahmetsiz Başlangıç",
      title: "Saniyeler içinde hazır.",
      lead: "Karmaşık kablolar veya kurulumlar yok. Kutudan çıkarın ve hemen tanışın.",
      s1Title: "Yerleştirin",
      s1Body: "iPhone’unuzu Milo’nun dengeli standına yatay olarak bırakın. Cihazınız anında tam ekran yüz moduna geçer.",
      s2Title: "Eşleştirin",
      s2Body: "Milo uygulaması evinizin kablosuz ağını otomatik bulur ve tek dokunuşla gövdeyle bağlantıyı kurar.",
      s3Title: "Merhaba Deyin",
      s3Body: "“Merhaba Milo” diyerek sohbeti başlatın. Artık masanızda sizi tanıyan ve dinleyen bir dostunuz var.",
      guideBtn: "Adım Adım Kurulum & Karekod Rehberi ›"
    },
    corporate: {
      eyebrow: "Kurumlar İçin Promosyon",
      title: "Şimdiye kadar verilmiş en iyi çalışan hediyesi.",
      lead: "Unutulan ajandalar, çekmecede bekleyen kupalar yerine ekibinizin masasında her gün yaşayacak bir deneyim armağan edin. Milo, çalışanlarınızın verimliliğini artırırken markanızı masalarının başköşesine taşır.",
      cta: "Kurumsal Teklif Al",
      link: "Detayları inceleyin ›",
      p1Title: "Markanıza Özel Karşılama",
      p1Body: "Kurumsal siparişlerde Milo’nun açılış ekranı şirketinizin logosu ve özel hoş geldiniz mesajıyla kişiselleştirilir.",
      p2Title: "iPhone ve Android ile Uyumlu",
      p2Body: "Her çalışanın kendi telefonuna saniyeler içinde bağlanır. Ekip içi takvim, e-posta ve hatırlatıcıları sesle yönetir.",
      p3Title: "Özel Kutu ve Toplu Fiyatlandırma",
      p3Body: "25 adet ve üzeri kurumsal promosyon siparişlerinde özel baskılı ambalaj ve ekibinize özel fiyat avantajları sunulur."
    },
    faq: {
      eyebrow: "Merak Edilenler",
      title: "Sıkça sorulan sorular.",
      q1: "Gizliliğim nasıl korunuyor? Milo her zaman kameraya bakıyor mu?",
      a1: "Gizliliğiniz tamamen sizin kontrolünüzdedir. Milo yalnızca siz ona görsel bir soru sorduğunuzda veya fotoğraf çekmesini istediğinizde kamerayı kullanır. Üstelik uygulama içinden kamera, rehber, takvim veya konum gibi her bir yeteneği istediğiniz an tek dokunuşla kapatabilirsiniz.",
      q2: "Hangi telefon modelleriyle uyumlu çalışır?",
      a2: "Milo, güncel iOS ve Android sürümlerini destekleyen tüm modern akıllı telefonlarla kusursuz çalışır. Telefonunuzu yatay olarak Milo’nun gövdesine yerleştirdiğinizde ekran otomatik olarak Milo’nun canlı yüzüne dönüşür.",
      q3: "Benim yerime yanlışlıkla arama yapabilir veya mesaj gönderebilir mi?",
      a3: "Hayır. Milo bir arama başlatmadan veya mesaj göndermeden önce her zaman alıcıyı ve mesajı size tekrar ederek onayınızı alır. Böylece hiçbir mesajınız veya aramanız sizin bilginiz dışında gerçekleşmez.",
      q4: "Milo’nun şarjı ne kadar gider ve bittiğinde ne olur?",
      a4: "Milo’nun hareketli gövdesi gün boyu masaüstü kullanımına eşlik edecek yüksek kapasiteli şarjlı bataryaya sahiptir. Enerjisi %5’in altına indiğinde ekranda sevimli bir şarj uyarısı belirir ve batarya sağlığını korumak için dinlenme moduna geçer."
    },
    closing: {
      title: "Masanızda yeni bir hayat başlıyor.",
      lead: "Sizi dinleyen, gülümseyen ve her gününüzü daha keyifli hale getiren Milo ile hemen tanışın.",
      ctaPrimary: "Milo’yu Sipariş Et",
      ctaSecondary: "Yukarı dön ›"
    },
    orderModal: {
      title: "Milo Kutu İçeriği",
      lead: "Milo, kutudan çıktığı andan itibaren telefonunuzla buluşmaya hazırdır.",
      i1Title: "Milo Hareketli Robot Gövdesi",
      i1Body: "360° sessiz dönüş, aktif denge freni ve dahili şarj edilebilir batarya.",
      i2Title: "Milo Mobil Uygulaması",
      i2Body: "9 canlı duygu modu, göz teması takibi ve tüm telefon yetenekleri.",
      i3Title: "Şarj Kablosu ve Başlangıç Rehberi",
      i3Body: "Saniyeler içinde kablosuz ağ eşleştirmesi için hızlı kılavuz.",
      ok: "Tamam"
    },
    corpModal: {
      title: "Kurumsal Promosyon Talebi",
      lead: "Ekibiniz veya müşterileriniz için özel markalı Milo teklifi hazırlayalım.",
      companyLabel: "Şirket Adı",
      companyPlaceholder: "Örn. Acme Teknoloji A.Ş.",
      nameLabel: "Adınız Soyadınız",
      namePlaceholder: "Adınız Soyadınız",
      emailLabel: "Kurumsal E-posta",
      emailPlaceholder: "ad@sirket.com",
      qtyLabel: "Tahmini Adet",
      submit: "Teklif Talep Et",
      success: (company) => `Teşekkürler! ${company} için kurumsal teklif talebiniz alındı.`
    },
    footer: {
      tagline: "iPhone’unuzu göz teması kuran, duyguları olan ve sizin için işleri halleden masaüstü yapay zeka dostuna dönüştürün.",
      sslBadge: "256-bit SSL Güvenli Altyapı",
      etbis: "ETBİS’e kayıtlıdır.",
      colProduct: "Ürün",
      colSupport: "Destek & Kurumsal",
      colLegal: "Yasal",
      linkExperience: "Deneyim",
      linkDialogue: "Birlikte Yaşamak",
      linkWorkflows: "İş Akışları",
      linkCapabilities: "Yetenekler",
      linkGallery: "Galeri",
      linkSetup: "Kurulum Rehberi",
      linkFaq: "Sıkça Sorulanlar",
      linkCorporate: "Kurumsal Çözümler",
      linkInBox: "Kutu İçeriği",
      paymentTitle: "Güvenli Ödeme ve Anlaşmalı Bankalar",
      paymentNote: "PayTR güvencesiyle tüm banka kartlarına taksit imkanı",
      privacy: "Gizlilik Politikası",
      terms: "Kullanım Koşulları",
      deletion: "Veri Silme",
      support: "Destek Merkezi",
      copy: "© 2026 Milo by Cerilas. Tüm hakları saklıdır.",
      originNote: "İstanbul’dan tüm dünyaya."
    },
    workflows: {
      eyebrow: "Uçtan Uca İş Akışları",
      title: "Tek komutla uygulamalar arasında köprü kurar.",
      lead: "Milo tek bir uygulama ile yetinmez; kameradan yapay zekaya, e-postadan bulut depolamaya kadar tüm servisleri sizin için arka arkaya çalıştırır.",
      flows: [
        {
          tab: "Fotoğraf → AI → Gmail",
          prompt: "“Milo, masadaki notu çek, özetle ve ekibe mail at.”",
          image: "assets/gallery/milo-taking-selfie.jpg",
          steps: [
            { app: "Kamera", action: "Belgeyi veya masadaki notu anında çeker", icon: "camera" },
            { app: "Yapay Zeka", action: "Görüntüyü okur, düzenler ve özet çıkarır", icon: "spark" },
            { app: "Gmail", action: "Hazırlanan özeti ekibinize e-posta olarak yollar", icon: "mail" }
          ]
        },
        {
          tab: "Selfie → Düzenle → Drive & WhatsApp",
          prompt: "“Bizi çek, ışığı iyileştir, Drive’a kaydet ve Ahmet’e at.”",
          image: "assets/gallery/milo-google-drive.jpg",
          steps: [
            { app: "Kamera", action: "Gülümsediğiniz anı yakalar", icon: "camera" },
            { app: "AI Stüdyo", action: "Işığı ve renkleri otomatik düzenler", icon: "spark" },
            { app: "Google Drive", action: "Fotoğrafı ortak albümünüze yedekler", icon: "drive" },
            { app: "WhatsApp", action: "Ahmet’e gönderilmeye hazır mesajı açar", icon: "chat" }
          ]
        },
        {
          tab: "Ses → Takvim → NetGSM SMS",
          prompt: "“Yarın 14:00’e toplantı koy ve katılımcılara SMS gönder.”",
          image: "assets/gallery/milo-tasks-calendar.jpg",
          steps: [
            { app: "Sesli Komut", action: "Tarihi, saati ve kişileri anlar", icon: "mic" },
            { app: "Google Calendar", action: "Toplantıyı takviminize işler", icon: "calendar" },
            { app: "NetGSM", action: "Katılımcılara bilgilendirme SMS’i iletir", icon: "phone" }
          ]
        }
      ]
    },
    gallery: {
      eyebrow: "Her Anda Sizinle",
      title: "Masanız için tasarlandı. Hayatınıza uyum sağlar.",
      lead: "Sabah kahvenizden gece odaklanma seanslarınıza, mutfak tezgahından yönetici masalarına kadar Milo’nun gerçek kullanım anlarını keşfedin.",
      items: [
        {
          src: "assets/gallery/milo-studio-hero.jpg",
          label: "Stüdyo Tasarım",
          title: "Mat siyah geometrik gövde, fırçalanmış alüminyum tutucular.",
          desc: "Özel açılı manyetik standı iPhone’unuzu güvenle taşır; tekerlekli motorlu tabanı ise konuşurken sessizce size doğru döner."
        },
        {
          src: "assets/gallery/milo-morning-desk.jpg",
          label: "Sabah Rutini",
          title: "Güne sabah kahveniz ve günlük özetinizle başlayın.",
          desc: "Günün hava durumunu, yaklaşan toplantılarınızı ve önemli e-postalarınızı siz kahvenizi yudumlarken neşeyle paylaşır."
        },
        {
          src: "assets/gallery/milo-creative-studio.jpg",
          label: "Gece Çalışması",
          title: "Odaklanma saatlerinizde sessiz ve dikkatli bir eşlikçi.",
          desc: "Masadaki notları okur, zamanlayıcı kurar ve karanlıkta göz yormayan OLED yüzüyle çalışma alanınıza karakter katar."
        },
        {
          src: "assets/gallery/milo-lifestyle-kitchen.jpg",
          label: "Ev & Mutfak",
          title: "Elleriniz doluyken sesinizle tarif, sayaç ve müzik kontrolü.",
          desc: "Mutfak tezgahında yemek yaparken sayaç kurun, alışveriş listenize madde ekleyin veya kamerayı gösterip malzeme önerisi alın."
        },
        {
          src: "assets/gallery/milo-corporate-desk.jpg",
          label: "Kurumsal Hediye",
          title: "Ekibiniz ve iş ortaklarınız için unutulmaz masaüstü hediyesi.",
          desc: "Şık sunum kutusu ve şirketinize özel karşılama ekranıyla çalışma kültürünüzü masaların başköşesine taşır."
        },
        {
          src: "assets/gallery/milo-chassis-detail.jpg",
          label: "Gövde İşçiliği",
          title: "Manyetik yuva, durum ışığı ve aktif denge tekerlekleri.",
          desc: "Telefonunuzu tek hareketle mıknatıslı yüzeye bırakın; entegre durum LED’i ve hassas tekerlek sistemi anında hazır olur."
        },
        {
          src: "assets/gallery/milo-taking-selfie.jpg",
          label: "Selfie & Lens Gözü",
          title: "Fotoğraf çekerken sol gözü gerçek bir kamera lensine dönüşür.",
          desc: "Gülümsediğiniz anı yakalamak için kadrajı ortalar, tek sesli komutunuzla fotoğrafınızı çeker ve galerinize kaydeder."
        },
        {
          src: "assets/gallery/milo-google-drive.jpg",
          label: "Google Drive & Bulut",
          title: "Çektiği fotoğrafları ve notları anında Google Drive’a aktarır.",
          desc: "Google Workspace ile doğrudan entegre çalışır; belgelerinizi yedekler, klasörlerinize erişir ve e-postalarınızı özetler."
        },
        {
          src: "assets/gallery/milo-tasks-calendar.jpg",
          label: "Takvim & Görevler",
          title: "Toplantılarınızı, alarmlarınızı ve hatırlatıcılarınızı yönetir.",
          desc: "Günlük programınızı takip eder, yeni etkinlikler ekler ve zamanı geldiğinde sizi nazikçe uyarır."
        }
      ]
    }
  },

  en: {
    pageTitle: "Milo — Your Living Desk Companion",
    nav: {
      experience: "Experience",
      dialogue: "Living Together",
      capabilities: "Capabilities",
      corporate: "Corporate",
      setup: "Setup",
      faq: "FAQ",
      inBox: "In the Box",
      order: "Order"
    },
    hero: {
      kicker: "AI DESKTOP COMPANION · POWERED BY YOUR IPHONE",
      title: "The liveliest member of your desk.",
      lead: "Snap your iPhone onto its magnetic motorized base and Milo comes alive. It meets your eyes, silently turns 360° toward you, and orchestrates your apps with a single sentence.",
      ctaPrimary: "Order Milo",
      ctaSecondary: "Explore Setup ›",
      cursorHint: "Move your cursor — Milo follows you with its eyes and 360° motorized base.",
      voiceCardLabel: "LIVE VOICE COMMAND",
      trackingBadge: "TRACKING LIVE",
      motorCentered: "0° LOCKED ON YOU",
      motorLeft: (deg) => `${deg}° TURNED LEFT`,
      motorRight: (deg) => `+${deg}° TURNED RIGHT`,
      dockLabel: "Try a live interaction",
      scenes: [
        {
          id: "briefing",
          tabTitle: "Eye Contact & Briefing",
          tabSub: "Calendar + Gmail",
          emotion: "happy",
          lensMode: false,
          statusBadge: "Looking at You",
          userPrompt: "“Good morning Milo, what’s on my plate today?”",
          miloReply: "“Morning! You have a 2:00 PM design review and 2 priority emails from your team.”",
          appKey: "calendar",
          appHeader: "Google Calendar & Gmail",
          appTitle: "2:00 PM Product Review",
          appMeta: "2 priority emails summarized",
          appPill: "Live Sync"
        },
        {
          id: "camera",
          tabTitle: "Camera Eye & Drive",
          tabSub: "Left Eye Morphs to Lens",
          emotion: "veryHappy",
          lensMode: true,
          statusBadge: "4K Shutter Mode",
          userPrompt: "“Milo, we’re smiling — take our photo and save it to Drive!”",
          miloReply: "“Looking great! Balanced the lighting and backed it up to Google Drive.”",
          appKey: "drive",
          appHeader: "Google Drive",
          appTitle: "Milo_Moment_4K.jpg uploaded",
          appMeta: "Auto light & color enhancement",
          appPill: "Backed Up"
        },
        {
          id: "whatsapp",
          tabTitle: "Voice WhatsApp",
          tabSub: "Confirmed Send",
          emotion: "listening",
          lensMode: false,
          statusBadge: "Draft Ready",
          userPrompt: "“Text Alex on WhatsApp: ‘Running 10 mins late to the meeting.’”",
          miloReply: "“Drafted your message to Alex. Ready to send whenever you confirm.”",
          appKey: "whatsapp",
          appHeader: "WhatsApp Message",
          appTitle: "To: Alex Morgan",
          appMeta: "“Running 10 mins late to the meeting”",
          appPill: "Awaiting Confirm"
        },
        {
          id: "focus",
          tabTitle: "Deep Focus Mode",
          tabSub: "Desk Companion",
          emotion: "thoughtful",
          lensMode: false,
          statusBadge: "Focus Session",
          userPrompt: "“Milo, start a 25-minute focus timer and keep me company quietly.”",
          miloReply: "“25-minute focus session started. I’ll keep quiet watch right on your desk.”",
          appKey: "focus",
          appHeader: "Focus & Timer",
          appTitle: "24:59 Remaining",
          appMeta: "Smart notification hold active",
          appPill: "In Focus"
        }
      ]
    },
    hud: {
      eyeContact: "Eye Contact",
      eyeContactOn: "Eye Contact On",
      hearMilo: "Hear Milo",
      trackingStatusWaiting: "Awaiting Permission",
      trackingStatusRequesting: "Requesting Access...",
      trackingStatusActive: "Looking at You",
      trackingStatusDenied: "Permission Denied",
      trackingStatusUnsupported: "Not Supported",
      trackingStatusClosed: "Off",
      trackingFallbackOpening: "Opening camera...",
      trackingFallbackWaiting: "Waiting for camera permission...",
      trackingFallbackDenied: "Camera permission denied or no device found.",
      trackingFallbackUnsupported: "Browser does not support camera access.",
      trackingFallbackClosed: "Camera off",
      autoTurn: "Auto Follow",
      motorReady: "Ready",
      motorActive: "Active",
      motorStandby: "Standby",
      moodPrompt: "Choose a mood",
      pause: "Pause",
      play: "Play"
    },
    emotions: {
      neutral: { title: "Calm", speech: "“Hi! I’m Milo. How can I keep you company today?”" },
      veryHappy: { title: "Overjoyed", speech: "“Woohoo! We finished everything on your list today—time to celebrate!”" },
      happy: { title: "Happy", speech: "“If your morning coffee is ready, let’s walk through your schedule.”" },
      listening: { title: "Listening", speech: "“I’m listening... Ask me anything you’d like.”" },
      thoughtful: { title: "Curious", speech: "“Hmm, looking at the book in your hand... Love the cover design.”" },
      surprised: { title: "Surprised", speech: "“Whoa! Your new haircut looks amazing on you!”" },
      sad: { title: "Empathetic", speech: "“Heavy rain is starting outside—don’t forget your umbrella, okay?”" },
      angry: { title: "Grumpy", speech: "“Hey! My battery is almost empty, you forgot to plug me in!”" },
      sleeping: { title: "Sleeping", speech: "“Zzz... Good night. See you at your morning alarm.”" }
    },
    marquee: {
      label: "Milo connects to all of them and controls them for you.",
      phone: "Phone"
    },
    experience: {
      eyebrow: "Design and Character",
      title: "It sees you. It gets you. It moves with you.",
      lead: "Forget cold, lifeless smart speakers. Milo notices when you’re in the room, shares your excitement, and meets your eyes like a living companion.",
      c1Title: "Show it, ask it.",
      c1Body: "Just hold up an object, an outfit you’re deciding on, or a handwritten note. Milo instantly understands what it sees, offers ideas, and chats naturally.",
      c1Example: "“Milo, what do you think of this coffee roast?”",
      c2Title: "Always in eye contact.",
      c2Body: "As you move across your desk, Milo quietly turns toward you. It keeps eye contact while talking—and when you ask for a selfie, its left eye transforms into a camera lens.",
      c2Example: "“Milo, we’re smiling—take our photo.”",
      c3Title: "Warm voice, real expressions.",
      c3Body: "Instead of flat robotic speech, Milo speaks in a warm, expressive voice. It perks up when excited and breathes softly while resting.",
      c4Title: "Understands you even in noise.",
      c4Body: "In a busy room, if Milo isn’t sure about a specific name or email address, it opens a clean on-screen input field so you can confirm with a tap.",
      c5Title: "Protects its own energy.",
      c5Body: "Displays its battery level right on screen. When power runs low, it gently lets you know and enters safe rest mode to protect battery health."
    },
    dialogue: {
      eyebrow: "Living Together",
      title: "Say one sentence. Leave the rest to Milo.",
      lead: "Pick an everyday moment below to see how Milo responds and reacts.",
      faceLabel: "Facial Expression",
      bodyLabel: "Body Motion",
      moments: [
        {
          moment: "Visual Awareness",
          utterance: "“Milo, which of these two shirts should I wear today?”",
          tag: "Style & Vision",
          emotion: "surprised",
          faceReaction: "Surprised and excited look",
          bodyMovement: "Leans toward you and tilts slightly",
          reply: "“The navy linen shirt in your left hand fits today’s sunny weather much better—and it brings out your eyes!”"
        },
        {
          moment: "Daily Planning",
          utterance: "“Add a dentist appointment tomorrow at 9:30 AM and wake me at 8:00.”",
          tag: "Plan & Alarm",
          emotion: "happy",
          faceReaction: "Warm smile",
          bodyMovement: "Gently sways side to side to confirm",
          reply: "“Done! I added your dentist appointment for tomorrow at 9:30 AM with a 15-minute reminder, and set your 8:00 AM alarm.”"
        },
        {
          moment: "Quick Messaging",
          utterance: "“Send Mom a WhatsApp message saying ‘On my way, there in 20 minutes.’”",
          tag: "Messaging",
          emotion: "veryHappy",
          faceReaction: "Overjoyed and cheerful",
          bodyMovement: "Does a happy little spin",
          reply: "“Found Mom in your contacts and drafted your WhatsApp message. Just tap the screen to send it right away!”"
        },
        {
          moment: "Capturing Moments",
          utterance: "“Milo, take a picture of us when we smile!”",
          tag: "Memory",
          emotion: "listening",
          faceReaction: "Left eye turns into a camera lens",
          bodyMovement: "Centers the frame for the best angle",
          reply: "“You look great! 3... 2... 1... Snap! Saved the photo to both your camera roll and cloud album.”"
        },
        {
          moment: "Desk Companionship",
          utterance: "“It’s been a really exhausting day, Milo. Cheer me up.”",
          tag: "Companionship",
          emotion: "thoughtful",
          faceReaction: "Caring, attentive eyes",
          bodyMovement: "Nuzzles gently closer",
          reply: "“You worked so hard today. Now it’s time to lean back and take a deep breath. Want me to dim your desk lights a little?”"
        }
      ]
    },
    capabilities: {
      eyebrow: "Made for Everyday Life",
      title: "Everything on your phone, now at the sound of your voice.",
      lead: "No need to pick up your phone when your hands are full or you’re deep in focus. Milo works seamlessly with all your favorite apps.",
      items: [
        { title: "Instant Camera & Selfies", desc: "Sees what you’re holding, reads notes aloud, or snaps keepsake photos." },
        { title: "Calendar & Events", desc: "Summarizes your day and schedules new meetings with smart reminders." },
        { title: "Alarms & Timers", desc: "Sets your morning wake-up alarm or kitchen coffee timer in seconds." },
        { title: "WhatsApp & Messages", desc: "Drafts messages to loved ones and sends them with a single confirmation." },
        { title: "Quick Calls", desc: "Say “Call Mom” and Milo finds the right contact and starts the call." },
        { title: "To-Do Lists", desc: "Captures ideas and shopping items straight into your reminders." },
        { title: "Birthday Reminders", desc: "Lets you know ahead of time when a friend’s birthday is coming up." },
        { title: "Weather & Directions", desc: "Shares the forecast before you head out and opens directions on your map." },
        { title: "Daily Steps & Activity", desc: "Keeps track of your daily steps and how active you’ve been." },
        { title: "Email & Cloud Album", desc: "Reads important incoming emails aloud and backs up photos to your cloud." }
      ]
    },
    setup: {
      eyebrow: "Effortless Start",
      title: "Ready in seconds.",
      lead: "No messy cables or complicated setup. Unbox it and say hello.",
      s1Title: "Dock It",
      s1Body: "Rest your phone horizontally on Milo’s balanced magnetic stand. Your screen immediately transforms into Milo’s live face.",
      s2Title: "Pair It",
      s2Body: "The Milo app automatically finds your home Wi-Fi and pairs with the motorized base in one tap.",
      s3Title: "Say Hello",
      s3Body: "Just say “Hey Milo” to start talking. You now have a companion on your desk that knows and listens to you.",
      guideBtn: "Step-by-Step Setup & QR Code Guide ›"
    },
    corporate: {
      eyebrow: "Corporate Gifting & Promotions",
      title: "The best employee gift ever given.",
      lead: "Skip the forgotten notebooks and drawer-bound mugs. Gift your team, partners, and VIP clients an experience that lives on their desk every single day—boosting productivity while keeping your brand front and center.",
      cta: "Request Corporate Quote",
      link: "Explore details ›",
      p1Title: "Custom Branded Welcome",
      p1Body: "On corporate orders, Milo’s welcome screen and startup greeting are customized with your company logo and message.",
      p2Title: "Works with iPhone & Android",
      p2Body: "Pairs with every employee’s phone in seconds. Manages team calendars, emails, and reminders hands-free by voice.",
      p3Title: "Custom Packaging & Volume Pricing",
      p3Body: "Orders of 25+ units include custom-printed boxes and dedicated enterprise volume discounts."
    },
    faq: {
      eyebrow: "Questions & Answers",
      title: "Frequently asked questions.",
      q1: "How is my privacy protected? Is Milo always watching the camera?",
      a1: "Your privacy is 100% under your control. Milo only activates the camera when you ask a visual question or ask it to take a photo. You can toggle camera, contacts, calendar, or location permissions off anytime inside the app.",
      q2: "Which phone models are compatible?",
      a2: "Milo works seamlessly with all modern iPhone and Android smartphones running current OS versions. Simply dock your phone horizontally and the display automatically becomes Milo’s living face.",
      q3: "Could Milo accidentally make a call or send a message without me knowing?",
      a3: "Never. Before placing any call or sending a message, Milo always repeats the recipient and message back to you for confirmation.",
      q4: "How long does the battery last, and what happens when it’s low?",
      a4: "Milo’s motorized base includes a high-capacity rechargeable battery built for all-day desk use. When power drops below 5%, Milo shows a friendly recharge prompt and enters safe rest mode to protect battery longevity."
    },
    closing: {
      title: "A new life begins on your desk.",
      lead: "Meet Milo—the companion that listens, smiles, and makes every day a little brighter.",
      ctaPrimary: "Order Milo",
      ctaSecondary: "Back to top ›"
    },
    orderModal: {
      title: "In the Box",
      lead: "Milo is ready to meet your phone right out of the box.",
      i1Title: "Milo Motorized Robot Base",
      i1Body: "Whisper-quiet 360° rotation, active balance braking, and built-in rechargeable battery.",
      i2Title: "Milo Mobile App",
      i2Body: "9 expressive mood states, eye-contact tracking, and full phone capabilities.",
      i3Title: "Charging Cable & Quick Start Guide",
      i3Body: "Step-by-step guide to pair your wireless network in seconds.",
      ok: "Done"
    },
    corpModal: {
      title: "Corporate Promotion Inquiry",
      lead: "Let’s prepare a custom-branded Milo quote for your team or clients.",
      companyLabel: "Company Name",
      companyPlaceholder: "e.g. Acme Tech Inc.",
      nameLabel: "Full Name",
      namePlaceholder: "Your full name",
      emailLabel: "Work Email",
      emailPlaceholder: "you@company.com",
      qtyLabel: "Estimated Qty",
      submit: "Request Quote",
      success: (company) => `Thank you! Your corporate quote request for ${company} has been received.`
    },
    footer: {
      tagline: "Turn your iPhone into an expressive desktop AI companion that makes eye contact and gets things done.",
      sslBadge: "256-bit SSL Encrypted Checkout",
      etbis: "Registered with ETBİS.",
      colProduct: "Product",
      colSupport: "Support & Business",
      colLegal: "Legal",
      linkExperience: "Experience",
      linkDialogue: "Living Together",
      linkWorkflows: "Workflows",
      linkCapabilities: "Capabilities",
      linkGallery: "Gallery",
      linkSetup: "Setup Guide",
      linkFaq: "FAQ",
      linkCorporate: "Corporate Gifting",
      linkInBox: "In the Box",
      paymentTitle: "Secure Payment & Supported Banks",
      paymentNote: "Protected by PayTR with flexible bank card installments",
      privacy: "Privacy Policy",
      terms: "Terms of Use",
      deletion: "Data Deletion",
      support: "Support Center",
      copy: "© 2026 Milo by Cerilas. All rights reserved.",
      originNote: "Crafted by Cerilas."
    },
    workflows: {
      eyebrow: "End-to-End Workflows",
      title: "One request. Multiple apps, working together.",
      lead: "Milo doesn’t stop at a single app—it chains your camera, AI, email, and cloud tools together in one seamless flow.",
      flows: [
        {
          tab: "Photo → AI → Gmail",
          prompt: "“Milo, snap this note on my desk, summarize it, and email the team.”",
          image: "assets/gallery/milo-taking-selfie.jpg",
          steps: [
            { app: "Camera", action: "Captures the note or document instantly", icon: "camera" },
            { app: "AI Engine", action: "Reads, edits, and drafts a clear summary", icon: "spark" },
            { app: "Gmail", action: "Sends the polished summary to your team", icon: "mail" }
          ]
        },
        {
          tab: "Selfie → Edit → Drive & WhatsApp",
          prompt: "“Snap us, enhance the lighting, save to Drive, and send to Alex.”",
          image: "assets/gallery/milo-google-drive.jpg",
          steps: [
            { app: "Camera", action: "Captures the moment you smile", icon: "camera" },
            { app: "AI Studio", action: "Enhances lighting and color automatically", icon: "spark" },
            { app: "Google Drive", action: "Backs up the photo to your shared album", icon: "drive" },
            { app: "WhatsApp", action: "Prepares the photo message for Alex", icon: "chat" }
          ]
        },
        {
          tab: "Voice → Calendar → NetGSM SMS",
          prompt: "“Book a meeting tomorrow at 2 PM and text the attendees.”",
          image: "assets/gallery/milo-tasks-calendar.jpg",
          steps: [
            { app: "Voice", action: "Understands the date, time, and guests", icon: "mic" },
            { app: "Google Calendar", action: "Schedules the event on your calendar", icon: "calendar" },
            { app: "NetGSM", action: "Sends an automatic SMS alert to attendees", icon: "phone" }
          ]
        }
      ]
    },
    gallery: {
      eyebrow: "Made for Every Space",
      title: "Crafted for your desk. Built for your life.",
      lead: "From morning espresso to late-night focus, from kitchen counters to executive offices—explore Milo in the moments it was designed for.",
      items: [
        {
          src: "assets/gallery/milo-studio-hero.jpg",
          label: "Studio Design",
          title: "Faceted matte-black chassis, brushed-silver cradle hooks.",
          desc: "An angled magnetic dock holds your phone securely while the quiet motorized base turns smoothly to meet your gaze."
        },
        {
          src: "assets/gallery/milo-morning-desk.jpg",
          label: "Morning Desk",
          title: "Start your morning with coffee and a calm daily briefing.",
          desc: "Milo shares today’s weather, upcoming meetings, and priority emails while you enjoy your morning routine."
        },
        {
          src: "assets/gallery/milo-creative-studio.jpg",
          label: "Late-Night Focus",
          title: "A quiet, attentive companion for deep work sessions.",
          desc: "Reads desk notes, manages focus timers, and brings warm OLED personality to your evening workspace."
        },
        {
          src: "assets/gallery/milo-lifestyle-kitchen.jpg",
          label: "Home & Kitchen",
          title: "Hands-free timers, recipes, and reminders while you cook.",
          desc: "Set kitchen timers, add groceries by voice, or hold up ingredients and ask Milo for quick ideas."
        },
        {
          src: "assets/gallery/milo-corporate-desk.jpg",
          label: "Corporate Gift",
          title: "An unforgettable desk companion for teams and clients.",
          desc: "Arrives in a sleek matte presentation box with custom company branding on startup."
        },
        {
          src: "assets/gallery/milo-chassis-detail.jpg",
          label: "Craftsmanship",
          title: "Magnetic mount, status LED bar, and balanced drive wheels.",
          desc: "Snap your phone onto the circular magnetic pad in one effortless motion—ready to move and interact in seconds."
        },
        {
          src: "assets/gallery/milo-taking-selfie.jpg",
          label: "Selfie & Lens Eye",
          title: "Left eye turns into a real camera lens when snapping photos.",
          desc: "Centers your frame automatically and captures crisp keepsake photos on voice command."
        },
        {
          src: "assets/gallery/milo-google-drive.jpg",
          label: "Google Drive & Cloud",
          title: "Syncs photos and notes straight to your Google Drive.",
          desc: "Integrates directly with Google Workspace—backing up captures, organizing folders, and summarizing Gmail."
        },
        {
          src: "assets/gallery/milo-tasks-calendar.jpg",
          label: "Calendar & Tasks",
          title: "Keeps your meetings, reminders, and alarms on track.",
          desc: "Checks your daily schedule, books new events by voice, and alerts you right on time."
        }
      ]
    }
  }
};
