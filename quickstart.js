// Milo Quick Start Guide — Hardware Photo Tabs, Step Jump Tracking & TR/EN i18n

(function () {
  const QS_I18N = {
    tr: {
      pageTitle: "Hızlı Başlangıç Rehberi — Milo Kurulum ve Karekod Aktivasyonu",
      nav: {
        home: "Ana Sayfa",
        support: "Destek",
        faq: "Sorun Giderme"
      },
      hero: {
        eyebrow: "İlk Kurulum ve Başlangıç Rehberi",
        title: "Kutudan ilk sohbete, adım adım Milo.",
        lead: "Milo’yu kutusundan çıkardığınız andan Wi-Fi eşleştirmesine, kutudan çıkan Karekod ile Erişim Anahtarını okutmaya ve ilk canlı konuşmanıza kadar tüm süreci gerçek donanım ve iOS uygulama ekranlarıyla takip edin.",
        p1: "Milo Robot & USB-C Kablo",
        p2: "Kutudaki Karekod Kartı",
        p3: "2.4 GHz Wi-Fi Ağı",
        p4: "iPhone (iOS 16+)",
        startBtn: "Adım 01’e Başla ↓"
      },
      jump: {
        s1: "Kutu & Güç",
        s2: "Giriş & İsim",
        s3: "GISMO_AP",
        s4: "Ev Wi-Fi",
        s5: "Mod Seçimi",
        s6: "Karekod Anahtar",
        s7: "Standa Koy",
        s8: "İlk Konuşma"
      },
      s1: {
        badge: "Adım 01 · Donanım Hazırlığı",
        title: "Kutudan çıkarın, şarj edin ve gücü açın.",
        desc: "Milo kutudan montaj gerektirmeden tek parça halinde çıkar. Başlamadan önce alt güç anahtarını açın ve kutu içindeki Erişim Anahtarı Karekod kartını yanınızda tutun.",
        c1: "Kutudan <strong>Milo Gövde</strong>, <strong>USB-C şarj kablosu</strong> ve <strong>Erişim Anahtarı Karekod Kartını</strong> çıkarın.",
        c2: "İlk kullanım öncesi alt kısımdaki <strong>USB-C</strong> girişinden robotu şarj edin.",
        c3: "Alt taraftaki <strong>güç anahtarını</strong> açın. Ön paneldeki <strong>yeşil durum LED’i</strong> yanacak ve robot kurulum için <strong>GISMO_AP</strong> ağını yayınlayacaktır.",
        tip: "<strong>Önemli:</strong> Kutudan çıkan Karekod kartını atmayın — Adım 06’da sesli yapay zekayı etkinleştirmek için kameraya okutacaksınız.",
        tabBottom: "Alt Görünüm: USB-C & Güç",
        tabFront: "Ön Görünüm: Mıknatıs & LED",
        box1Title: "Milo Gövde",
        box1Sub: "Manyetik başlık & tekerlekler",
        box2Title: "USB-C Kablo",
        box2Sub: "Alt girişten hızlı şarj",
        box3Title: "Karekod Kartı",
        box3Sub: "Erişim Anahtarınız (Saklayın)"
      },
      s2: {
        badge: "Adım 02 · iOS Uygulaması",
        title: "Uygulamayı indirin, giriş yapın ve robotunuza isim verin.",
        desc: "App Store’dan Milo uygulamasını açtığınızda karşınıza güvenli giriş ekranı ve hemen ardından tek seferlik robot isimlendirme ekranı gelir.",
        c1: "<strong>Apple ile Giriş Yap</strong>, <strong>Google ile Giriş Yap</strong> veya e-posta/SMS koduyla oturum açın.",
        c2: "Açılan <strong>“Robotuna Bir İsim Ver”</strong> ekranında önerilerden (<em>Nova, Atlas, Milo, Badi, Cuma</em>) birini seçin veya özel bir isim yazın.",
        c3: "<strong>Devam Et</strong>’e dokunarak Kontrol Merkezi’ne geçin.",
        tip: "<strong>İpucu:</strong> Burada verdiğiniz isim hem listede görünür hem de robotunuzun konuşurken kendini o isimle tanımasını sağlar."
      },
      s3: {
        badge: "Adım 03 · Wi-Fi Eşleştirme (1/3)",
        title: "“+” ile ekleyin ve robotun GISMO_AP ağına bağlanın.",
        desc: "Ev veya ofis Wi-Fi bilgilerini robota aktarabilmek için telefonunuzu geçici olarak Milo’nun kendi kurulum ağına bağlamanız gerekir.",
        c1: "Robotlarım ekranının sağ üst köşesindeki mor-mavi <strong>+</strong> (Robot Ekle) butonuna dokunun.",
        c2: "Kurulum Sihirbazı Adım 1’de <strong>WiFi Ayarlarını Aç</strong>’a dokunup iPhone Ayarlar → Wi-Fi menüsüne gidin.",
        c3: "Listeden <strong>GISMO_AP</strong> ağını seçip bağlanın, ardından Milo uygulamasına geri dönüp <strong>“Bağlandım, Devam Et”</strong> butonuna dokunun.",
        tip: "<strong>Normal Durum:</strong> iPhone, GISMO_AP ağı için “İnternet bağlantısı yok” uyarısı gösterebilir; bağlantıyı kesmeyip uygulamaya geri dönün."
      },
      s4: {
        badge: "Adım 04 · Wi-Fi Eşleştirme (2/3 & 3/3)",
        title: "2.4 GHz Wi-Fi ağınızı seçin ve şifrenizi girin.",
        desc: "Milo çevredeki kablosuz ağları tarar ve seçtiğiniz ağ üzerinden kalıcı olarak internete bağlanır.",
        c1: "<strong>WiFi Ağı Seç</strong> listesinde bağlamak istediğiniz <strong>2.4 GHz</strong> ev veya ofis ağınıza dokunun.",
        c2: "Robot adını kontrol edip Wi-Fi şifresini girin ve <strong>“Robotu Bağla”</strong> butonuna dokunun.",
        c3: "<strong>“Milo Çevrimiçi!”</strong> onayını gördüğünüzde <strong>“Kontrol Merkezine Geç”</strong> ile devam edin.",
        tip: "<strong>Dikkat:</strong> Robot yalnızca <strong>2.4 GHz</strong> Wi-Fi bantlarını destekler. Modeminizde yalnızca 5 GHz açıksa 2.4 GHz bandını görünür yapın."
      },
      s5: {
        badge: "Adım 05 · Mod Seçimi",
        title: "Robotunuzu seçin ve “AI Yüz & Sesli Asistan” modunu açın.",
        desc: "Çevrimiçi durumdaki robotunuza dokunduğunuzda karşınıza iki çalışma modu çıkar. Canlı sohbet ve yüz deneyimi için önerilen modu seçin.",
        c1: "Robotlarım listesinde yeşil <strong>Çevrimiçi</strong> rozetli robot kartınıza dokunun.",
        c2: "Açılan pencerede <strong>“AI Yüz & Sesli Asistan (ÖNERİLEN)”</strong> seçeneğine dokunun.",
        tip: "<strong>Bilgi:</strong> Dilediğiniz zaman geri dönüp ikinci seçenek olan <em>Manuel Sürüş & Telemetri Kokpiti</em> ile robotu joystick’le sürebilirsiniz."
      },
      s6: {
        badge: "Adım 06 · En Önemli Adım (Karekod)",
        title: "Kutudan çıkan Karekod ile Erişim Anahtarını okutun.",
        desc: "Yüz Modu’nu ilk kez açtığınızda karşınıza <strong>Erişim Anahtarı</strong> ve veri paylaşım onayı ekranı gelir. Kutudan çıkan karekod kartını burada kullanacaksınız.",
        c1: "Önce ekranın üst kısmındaki <strong>Üçüncü Taraf Yapay Zeka Veri Paylaşımı</strong> kutucuğunu işaretleyerek onaylayın.",
        c2: "Turkuaz renkli <strong>“Karekod ile Tara ve Otomatik Kaydet”</strong> butonuna dokunun ve kamera iznini onaylayın.",
        c3: "Açılan <strong>Karekod Tara</strong> çerçevesini kutudan çıkan <strong>Erişim Anahtarı Kartındaki</strong> karekoda tutun — anahtar tarandığı anda otomatik olarak kaydedilir!",
        c4: "Son olarak <strong>“Onayla, Kaydet ve Yüz Modunu Aç”</strong> butonuna dokunun.",
        tip: "<strong>İpucu:</strong> Ortam karanlıksa tarayıcı ekranının sağ üstündeki el feneri ikonuna dokunabilirsiniz. Karekod kartınız hasarlıysa aynı ekrandaki “Yapıştır” ile manuel anahtar da girebilirsiniz.",
        qrCardTitle: "KUTUDAN ÇIKAN KART",
        qrCardSub: "Erişim Anahtarı Karekodu • Kameraya hizalayın"
      },
      s7: {
        badge: "Adım 07 · Fiziksel Yerleştirme",
        title: "iPhone’unuzu mıknatıslı gövdeye yatay olarak yerleştirin.",
        desc: "Erişim Anahtarı doğrulandıktan sonra Yüz Modu tam ekran açılır. Şimdi iPhone’u Milo’nun gövdesine yerleştirin.",
        c1: "iPhone’unuzu <strong>yatay (landscape)</strong> konuma getirin.",
        c2: "Telefonun arka ortasını Milo’nun önündeki <strong>dairesel mıknatıslı başlığa</strong> yaklaştırın; alt kenarı <strong>iki gümüş destek ayağının</strong> içine oturtun.",
        c3: "Kılıf kullanıyorsanız güçlü tutuş için <strong>MagSafe</strong> uyumlu veya ince kılıf tercih edin.",
        tip: "<strong>Denge Kontrolü:</strong> Telefonun iki destek ayağına tam oturduğundan ve kameranın engellenmediğinden emin olun.",
        tabDockedSide: "Yan Görünüm: Kilitli Duruş",
        tabChassisAngle: "Mıknatıs & Destek Ayakları"
      },
      s8: {
        badge: "Adım 08 · İlk Konuşma",
        title: "İzinleri verin ve “Merhaba Milo” deyin!",
        desc: "Altta <strong>DİNLİYOR</strong> göstergesi yandığında Milo sizinle konuşmaya tamamen hazırdır.",
        c1: "iOS tarafından istenen <strong>Mikrofon</strong>, <strong>Konuşma Tanıma</strong> ve (göz takibi için) <strong>Kamera</strong> izinlerini onaylayın.",
        c2: "Altta <strong>DİNLİYOR</strong> kapsülünü gördüğünüzde doğal ses tonunuzla ilk sorunuzu sorun.",
        c3: "Sol üstteki <strong>TAKİP</strong> düğmesine dokunarak ön kamera ile yüz takibini ve gövde dönüşünü açın. Gmail, Google Drive ve Takvim için Entegrasyonlar menüsünü dilediğiniz an bağlayabilirsiniz.",
        tip: "<strong>Örnek Komutlar:</strong> “Merhaba Milo, bugün nasılsın?”, “Beni takip et”, “Kamerada ne görüyorsun?” veya “Bugün takvimimde ne var?”",
        tabListening: "Canlı Yüz: Dinliyor Modu",
        tabTracking: "TAKİP Modu: Göz Teması",
        p1: "“Merhaba Milo, bugün neler yapabiliriz?”",
        p2: "“Bana bak ve konuşurken beni takip et.”",
        p3: "“Masadaki nota bak, kısaca özetle.”",
        p4: "“Bugünkü takvimimi ve son maillerimi oku.”"
      },
      faq: {
        eyebrow: "Yardım & İpuçları",
        title: "Kurulumda sık sorulanlar",
        q1: "Wi-Fi ayarlarında GISMO_AP ağını göremiyorum, ne yapmalıyım?",
        a1: "Alt kısımdaki güç anahtarının açık olduğunu ve ön alt kısımdaki yeşil LED’in yandığını kontrol edin. Pil çok düşükse robotu USB-C kablosuyla şarja takıp 1–2 dakika sonra Wi-Fi listesini yenileyin.",
        q2: "Ev Wi-Fi ağıma bağlanırken hata alıyorum. Neden olabilir?",
        a2: "Milo donanımı 2.4 GHz Wi-Fi ağlarıyla çalışır. Yalnızca 5 GHz yayın yapan modemlerde bağlanmaz. Ayrıca şifreyi büyük/küçük harf duyarlı olarak doğru girdiğinizden emin olun.",
        q3: "Kutudan çıkan Karekod kamerada hemen okunmuyor, ne yapabilirim?",
        a3: "Karekod Tara ekranında sağ üstteki el feneri simgesini açın ve kartı çerçeve içinden ~15–20 cm uzaklıkta sabit tutun. Yine de okunmazsa Erişim Anahtarı ekranındaki metin alanına kodu elle yapıştırabilirsiniz.",
        q4: "Yüz takibi (TAKİP) açıkken robot dönmüyorsa ne kontrol etmeliyim?",
        a4: "Robotun 2.4 GHz Wi-Fi üzerinden çevrimiçi olduğunu ve pilinin %5’in üzerinde bulunduğunu doğrulayın. Ayrıca yüzünüzün iPhone ön kamerası kadrajında yeterince aydınlık olduğundan emin olun."
      },
      footer: {
        backLanding: "‹ Ana Sayfaya Dön",
        supportLink: "Destek Merkezi",
        privacy: "Gizlilik Politikası",
        etbis: "ETBİS’e kayıtlıdır."
      }
    },
    en: {
      pageTitle: "Quick Start Guide — Milo Unboxing, QR Key & First Conversation",
      nav: {
        home: "Home",
        support: "Support",
        faq: "Troubleshooting"
      },
      hero: {
        eyebrow: "First-Time Setup & Quick Start Guide",
        title: "From unboxing to your first “Hello Milo”.",
        lead: "Follow every step from opening the box to pairing Wi-Fi, scanning your box QR Access Key, docking your iPhone, and starting your first live conversation — shown with real hardware captures and genuine iOS app screens.",
        p1: "Milo Body & USB-C Cable",
        p2: "Box QR Access Key Card",
        p3: "2.4 GHz Wi-Fi Network",
        p4: "iPhone (iOS 16+)",
        startBtn: "Start at Step 01 ↓"
      },
      jump: {
        s1: "Unbox & Power",
        s2: "Sign In & Name",
        s3: "GISMO_AP",
        s4: "Home Wi-Fi",
        s5: "Choose Mode",
        s6: "QR Access Key",
        s7: "Dock iPhone",
        s8: "First Talk"
      },
      s1: {
        badge: "Step 01 · Hardware Prep",
        title: "Unbox, charge via USB-C, and flip power ON.",
        desc: "Milo arrives fully assembled right out of the box. Switch on the bottom power toggle and keep the printed Access Key QR card from the box handy.",
        c1: "Take out the <strong>Milo Robot Body</strong>, <strong>USB-C charging cable</strong>, and the <strong>Access Key QR Card</strong>.",
        c2: "Top up the battery through the underside <strong>USB-C</strong> port before your first session.",
        c3: "Flip the underside <strong>power switch</strong> ON. The front <strong>green LED bar</strong> lights up and Milo broadcasts its setup hotspot <strong>GISMO_AP</strong>.",
        tip: "<strong>Important:</strong> Keep the printed QR card from the box — you will scan it in Step 06 to unlock AI voice and vision.",
        tabBottom: "Underside: USB-C & Power",
        tabFront: "Front: Magnetic Puck & LED",
        box1Title: "Milo Chassis",
        box1Sub: "Magnetic dock & drive wheels",
        box2Title: "USB-C Cable",
        box2Sub: "Underside charging port",
        box3Title: "QR Key Card",
        box3Sub: "Your Access Key (Keep safe)"
      },
      s2: {
        badge: "Step 02 · iOS App",
        title: "Open the Milo app, sign in, and name your robot.",
        desc: "When you launch Milo on your iPhone for the first time, sign in and complete the one-time naming step.",
        c1: "Sign in with <strong>Apple</strong>, <strong>Google</strong>, email, or SMS OTP.",
        c2: "On <strong>“Robotuna Bir İsim Ver”</strong> (Name Your Robot), pick a suggestion (<em>Nova, Atlas, Milo, Badi, Cuma</em>) or type your own name.",
        c3: "Tap continue to enter the Control Center.",
        tip: "<strong>Tip:</strong> Milo remembers this name in your robot list and knows its own name during voice conversations."
      },
      s3: {
        badge: "Step 03 · Wi-Fi Setup (1/3)",
        title: "Tap “+” and join the GISMO_AP setup network.",
        desc: "To send your home or office Wi-Fi credentials to Milo, temporarily connect your iPhone to Milo’s local setup hotspot.",
        c1: "Tap the top-right <strong>+</strong> button on the Robots screen.",
        c2: "In Setup Wizard Step 1, tap <strong>“WiFi Ayarlarını Aç”</strong> (Open Wi-Fi Settings) or go to iPhone Settings → Wi-Fi.",
        c3: "Join <strong>GISMO_AP</strong>, return to the Milo app, and tap <strong>“Bağlandım, Devam Et”</strong> (Connected, Continue).",
        tip: "<strong>Expected behavior:</strong> iOS may display “No Internet Connection” under GISMO_AP — stay connected and switch back to the Milo app."
      },
      s4: {
        badge: "Step 04 · Wi-Fi Setup (2/3 & 3/3)",
        title: "Pick your 2.4 GHz Wi-Fi network and enter its password.",
        desc: "Milo scans nearby networks through the chassis and connects to the internet.",
        c1: "On <strong>“WiFi Ağı Seç”</strong>, tap your <strong>2.4 GHz</strong> home or office Wi-Fi network.",
        c2: "Confirm the robot name, enter the Wi-Fi password, and tap <strong>“Robotu Bağla”</strong> (Connect Robot).",
        c3: "Wait for <strong>“Milo Çevrimiçi!”</strong> (Online!) and tap <strong>“Kontrol Merkezine Geç”</strong>.",
        tip: "<strong>Note:</strong> The robot radio supports <strong>2.4 GHz</strong> Wi-Fi networks only (not 5 GHz-only SSIDs)."
      },
      s5: {
        badge: "Step 05 · Mode Selection",
        title: "Tap your robot and choose “AI Yüz & Sesli Asistan”.",
        desc: "Tapping your online robot card opens the mode chooser with live AI Face Mode and Manual Drive Mode.",
        c1: "Tap your <strong>Çevrimiçi</strong> (Online) robot card in the list.",
        c2: "Select <strong>“AI Yüz & Sesli Asistan (ÖNERİLEN)”</strong> (AI Face & Voice Assistant — Recommended).",
        tip: "<strong>Good to know:</strong> You can return any time and pick <em>Manuel Sürüş & Telemetri Kokpiti</em> to drive Milo manually with the joystick."
      },
      s6: {
        badge: "Step 06 · Key Step (QR Code)",
        title: "Scan the Access Key QR code from your box.",
        desc: "The first time you open AI Face Mode, the Access Key & AI disclosure screen appears. Grab the QR card that came inside your Milo box.",
        c1: "First, check the <strong>Third-Party AI Data Sharing</strong> consent box (Google LLC / Gemini API).",
        c2: "Tap the cyan <strong>“Karekod ile Tara ve Otomatik Kaydet”</strong> (Scan QR & Auto-Save) button and allow Camera access.",
        c3: "Align the <strong>QR code card from the box</strong> inside the cyan scanner frame — your Access Key fills in and saves automatically!",
        c4: "Tap <strong>“Onayla, Kaydet ve Yüz Modunu Aç”</strong> (Confirm, Save & Open Face Mode).",
        tip: "<strong>Tip:</strong> In low light, tap the flashlight button at the top-right of the scanner HUD. You can also paste an Access Key manually if needed.",
        qrCardTitle: "INCLUDED IN BOX",
        qrCardSub: "Access Key QR Card • Align inside scanner frame"
      },
      s7: {
        badge: "Step 07 · Physical Docking",
        title: "Dock your iPhone horizontally onto Milo’s magnetic cradle.",
        desc: "Once your key is verified, AI Face Mode opens full screen. Place your phone on Milo’s front dock.",
        c1: "Rotate your iPhone into <strong>landscape</strong> orientation.",
        c2: "Align the back center of your iPhone with the <strong>magnetic front puck</strong> and rest the bottom edge securely inside the <strong>two silver cradle hooks</strong>.",
        c3: "Use a bare iPhone or a <strong>MagSafe-compatible</strong> case for maximum grip.",
        tip: "<strong>Fit Check:</strong> Ensure both silver support hooks cradle the phone evenly and the front camera remains unobstructed.",
        tabDockedSide: "Side Profile: Docked",
        tabChassisAngle: "Magnetic Puck & Hooks"
      },
      s8: {
        badge: "Step 08 · First Conversation",
        title: "Allow permissions and say “Hello Milo”!",
        desc: "As soon as the <strong>DİNLİYOR</strong> (Listening) pill appears at the bottom, Milo is live and ready to talk.",
        c1: "Accept iOS prompts for <strong>Microphone</strong>, <strong>Speech Recognition</strong>, and <strong>Camera</strong> (for eye tracking).",
        c2: "Speak naturally when <strong>DİNLİYOR</strong> is active at the bottom of the face screen.",
        c3: "Tap <strong>TAKİP</strong> (Track) in the top-left HUD to turn on live eye contact and physical body rotation. Connect Gmail, Drive & Calendar anytime in Integrations.",
        tip: "<strong>Try saying:</strong> “Hello Milo, how are you today?”, “Follow my face”, “What do you see?”, or “Check my calendar today.”",
        tabListening: "Live Face: Listening State",
        tabTracking: "TRACK Mode: Eye Contact",
        p1: "“Hello Milo, what can we do today?”",
        p2: "“Look at me and follow while we talk.”",
        p3: "“Check this note on my desk and summarize it.”",
        p4: "“Read today’s calendar and latest emails.”"
      },
      faq: {
        eyebrow: "Help & Troubleshooting",
        title: "Common first-setup questions",
        q1: "I don’t see GISMO_AP in my iPhone Wi-Fi list — what should I check?",
        a1: "Confirm the underside power switch is ON and the green front LED bar is lit. If the battery was depleted, plug in the USB-C cable for 1–2 minutes and refresh Wi-Fi Settings.",
        q2: "Milo fails to connect to my home Wi-Fi network.",
        a2: "Milo’s Wi-Fi module supports 2.4 GHz networks only (5 GHz-only SSIDs will not connect). Also double-check password capitalization.",
        q3: "The QR scanner isn’t picking up the box QR card quickly.",
        a3: "Tap the flashlight icon at the top right of the Karekod Tara screen and hold the QR card ~15–20 cm from the camera. You can also paste the key manually in the Access Key field.",
        q4: "Face tracking (TAKİP) is on, but the chassis isn’t rotating.",
        a4: "Verify that your robot shows Çevrimiçi (Online) over 2.4 GHz Wi-Fi, battery level is above 5%, and your room lighting lets the front TrueDepth/camera see your face clearly."
      },
      footer: {
        backLanding: "‹ Back to Home",
        supportLink: "Support Center",
        privacy: "Privacy Policy",
        etbis: "Registered with ETBİS."
      }
    }
  };

  let currentLang = localStorage.getItem("milo-lang") === "en" ? "en" : "tr";

  function getVal(obj, path) {
    return path.split(".").reduce((acc, part) => (acc ? acc[part] : undefined), obj);
  }

  function applyLang(lang) {
    currentLang = lang;
    localStorage.setItem("milo-lang", lang);
    document.documentElement.lang = lang;
    const dict = QS_I18N[lang];
    document.title = dict.pageTitle;

    const langBtn = document.getElementById("qs-lang-btn");
    if (langBtn) {
      langBtn.textContent = lang === "tr" ? "EN" : "TR";
      langBtn.setAttribute(
        "aria-label",
        lang === "tr" ? "Switch language to English" : "Dili Türkçeye çevir"
      );
    }

    document.querySelectorAll("[data-qs-i18n]").forEach((el) => {
      const val = getVal(dict, el.dataset.qsI18n);
      if (typeof val === "string") {
        el.textContent = val;
      }
    });

    document.querySelectorAll("[data-qs-html]").forEach((el) => {
      const val = getVal(dict, el.dataset.qsHtml);
      if (typeof val === "string") {
        el.innerHTML = val;
      }
    });
  }

  // Interactive Hardware Stage Tab Switcher
  document.addEventListener("DOMContentLoaded", () => {
    const langBtn = document.getElementById("qs-lang-btn");
    if (langBtn) {
      langBtn.addEventListener("click", () => {
        applyLang(currentLang === "tr" ? "en" : "tr");
      });
    }

    document.querySelectorAll("[data-hw-stage]").forEach((stage) => {
      const img = stage.querySelector("img");
      const tabs = stage.querySelectorAll(".qs-hw-tab");
      const captionEl = stage.querySelector(".qs-hw-caption");

      tabs.forEach((tab) => {
        tab.addEventListener("click", () => {
          tabs.forEach((t) => {
            t.classList.remove("is-active");
            t.setAttribute("aria-selected", "false");
          });
          tab.classList.add("is-active");
          tab.setAttribute("aria-selected", "true");

          if (img && tab.dataset.src) {
            img.src = tab.dataset.src;
            if (tab.dataset.alt) img.alt = tab.dataset.alt;
          }
          if (captionEl && tab.dataset.tags) {
            const tags = tab.dataset.tags.split("|").map((s) => s.trim()).filter(Boolean);
            captionEl.innerHTML = tags.map((tag) => `<span class="qs-callout-tag">${tag}</span>`).join("");
          }
        });
      });
    });

    // Active jump bar tracking + horizontal scroll controls
    const jumpShell = document.getElementById("qs-jump-shell");
    const jumpTrack = document.getElementById("qs-jump-track");
    const jumpPrevBtn = document.getElementById("qs-jump-prev");
    const jumpNextBtn = document.getElementById("qs-jump-next");
    const jumpLinks = Array.from(document.querySelectorAll(".qs-jump-link"));
    const stepSections = jumpLinks
      .map((a) => document.querySelector(a.getAttribute("href")))
      .filter(Boolean);

    function syncJumpArrows() {
      if (!jumpTrack || !jumpShell) return;
      const maxScroll = Math.max(0, jumpTrack.scrollWidth - jumpTrack.clientWidth);
      const hasLeft = jumpTrack.scrollLeft > 4;
      const hasRight = jumpTrack.scrollLeft < maxScroll - 4;
      jumpShell.classList.toggle("has-left", hasLeft);
      jumpShell.classList.toggle("has-right", hasRight);
      if (jumpPrevBtn) jumpPrevBtn.hidden = !hasLeft;
      if (jumpNextBtn) jumpNextBtn.hidden = !hasRight;
    }

    if (jumpTrack) {
      if (jumpPrevBtn) {
        jumpPrevBtn.addEventListener("click", () => {
          jumpTrack.scrollBy({ left: -240, behavior: "smooth" });
        });
      }
      if (jumpNextBtn) {
        jumpNextBtn.addEventListener("click", () => {
          jumpTrack.scrollBy({ left: 240, behavior: "smooth" });
        });
      }

      // Translate vertical mouse-wheel over the horizontal step bar into horizontal scrolling
      jumpTrack.addEventListener(
        "wheel",
        (e) => {
          if (jumpTrack.scrollWidth <= jumpTrack.clientWidth) return;
          if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
            e.preventDefault();
            jumpTrack.scrollLeft += e.deltaY;
          }
        },
        { passive: false }
      );

      // Drag-to-scroll for desktop mice (preserves click navigation when not dragged)
      let isDragging = false;
      let startX = 0;
      let startScroll = 0;
      let moved = false;

      jumpTrack.addEventListener("mousedown", (e) => {
        if (e.button !== 0) return;
        isDragging = true;
        moved = false;
        startX = e.pageX;
        startScroll = jumpTrack.scrollLeft;
      });
      window.addEventListener("mousemove", (e) => {
        if (!isDragging) return;
        const dx = e.pageX - startX;
        if (Math.abs(dx) > 4) moved = true;
        jumpTrack.scrollLeft = startScroll - dx;
      });
      window.addEventListener("mouseup", () => {
        isDragging = false;
      });
      jumpTrack.addEventListener("click", (e) => {
        if (moved) {
          e.preventDefault();
          moved = false;
        }
      });

      jumpTrack.addEventListener("scroll", syncJumpArrows, { passive: true });
      window.addEventListener("resize", syncJumpArrows);
      if ("ResizeObserver" in window) {
        new ResizeObserver(syncJumpArrows).observe(jumpTrack);
      }
      requestAnimationFrame(syncJumpArrows);
    }

    if ("IntersectionObserver" in window && stepSections.length) {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              const id = "#" + entry.target.id;
              jumpLinks.forEach((link) => {
                const active = link.getAttribute("href") === id;
                link.classList.toggle("is-active", active);
                if (active && jumpTrack && jumpTrack.scrollWidth > jumpTrack.clientWidth) {
                  const targetLeft =
                    link.offsetLeft - jumpTrack.clientWidth / 2 + link.offsetWidth / 2;
                  jumpTrack.scrollTo({ left: Math.max(0, targetLeft), behavior: "smooth" });
                }
              });
            }
          });
        },
        { rootMargin: "-25% 0px -60% 0px", threshold: 0.05 }
      );
      stepSections.forEach((sec) => observer.observe(sec));
    }

    if (langBtn && jumpTrack) {
      langBtn.addEventListener("click", () => requestAnimationFrame(syncJumpArrows));
    }

    applyLang(currentLang);
    syncJumpArrows();
  });
})();
