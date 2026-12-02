/* == Zikirmatik =========================================================
   Dijital tesbih: büyük dokunma alanı, hedef halkası, tur sayımı,
   namaz sonrası 33/33/33 sıralı tesbih, kendi zikirlerini ekleme,
   günlük/toplam istatistik, titreşim, ses ve ekranı açık tutma.

   main.js bu modülü `window.Zikirmatik.render(container)` ile çağırır ve
   sayfadan ayrılırken `window.Zikirmatik.destroy()` ile temizler.
   Bütün veriler yalnızca bu cihazda (localStorage) saklanır.
   =================================================================== */
(function zikirmatikModule(global) {
  'use strict';

  const STORAGE_KEY = 'tesbihat:zikirmatik';
  const STORAGE_VERSION = 1;
  const HISTORY_RETENTION_DAYS = 90;
  const MAX_TARGET = 100000;
  const MAX_CUSTOM = 30;
  const RESET_CONFIRM_MS = 3000;

  const HAPTIC = {
    tap: 12,
    step: [0, 18, 40, 18],
    complete: [0, 30, 60, 30, 60, 30],
    undo: 6,
    soft: 8,
  };

  const STRINGS = {
    tr: {
      title: 'Zikirmatik',
      intro: 'Daireye dokunarak sayın. Sayımınız bu cihazda saklanır.',
      padLabel: 'Saymak için dokunun',
      padAria: '{label}: {count} / {target}. Saymak için dokunun.',
      padAriaFree: '{label}: {count}. Saymak için dokunun.',
      hint: 'Klavyede Boşluk veya Enter ile sayabilir, − ile geri alabilirsiniz.',
      round: 'Tur {n}',
      total: 'Toplam {n}',
      step: 'Adım {current}/{total}',
      next: 'Sıradaki: {label}',
      done: 'Tamamlandı',
      sequenceDone: 'Tesbih tamamlandı. Allah kabul etsin.',
      roundDone: '{n}. tur tamamlandı',
      restart: 'Yeniden başla',
      undo: 'Geri al',
      reset: 'Sıfırla',
      resetConfirm: 'Emin misiniz?',
      haptic: 'Titreşim',
      sound: 'Ses',
      keepAwake: 'Ekran açık',
      voiceStart: 'Sesle say',
      voiceStop: 'Sesle saymayı durdur',
      voiceListening: 'Dinleniyor. Her zikirden sonra kısa bir nefes arası verin.',
      voiceSensitivity: 'Hassasiyet',
      voiceLow: 'Düşük',
      voiceMedium: 'Orta',
      voiceHigh: 'Yüksek',
      voiceHelp: 'Her zikrin sesi ve süresi bir kez öğrenilir; sonra ara vermeden okuduğunuzda da sayılır, araya giren başka konuşmalar sayılmaz. Ses telefondan dışarı çıkmaz. Ekran açık kalmalı.',
      voiceDenied: 'Mikrofon izni verilmedi. Tarayıcı ayarlarından mikrofon iznini açıp tekrar deneyin.',
      voiceUnsupported: 'Bu tarayıcı mikrofonu desteklemiyor.',
      voiceError: 'Mikrofon başlatılamadı.',
      voiceLevel: 'Ses seviyesi',
      voiceLearning: 'Sesinizi ve zikrin süresini öğreniyorum: ilk {n} zikirde kısa bir ara verin ({done}/{n}).',
      voiceLearned: 'Öğrendim. Artık ara vermeden okuyabilirsiniz.',
      voiceReady: 'Dinleniyor. Ara vermeden okuyabilirsiniz.',
      voiceRelearn: 'Yeniden öğret',
      voicePause: 'Duraklat',
      voiceInfoLabel: 'Hassasiyet nedir?',
      voiceInfoIntro: 'Hassasiyet, ne kadar alçak ve kısa bir sesin sayılmaya aday olacağını belirler.',
      voiceInfoLow: 'Düşük: Gürültülü ortamlar için ya da fazladan sayıyorsa. Ses, arka plandan 4 kat yüksek olmalı; zikirler arasında 0,4 sn ara aranır.',
      voiceInfoMedium: 'Orta: Çoğu durumda yeterli. Ses arka plandan 3 kat yüksek olmalı; 0,3 sn ara aranır.',
      voiceInfoHigh: 'Yüksek: Alçak sesle ya da hızlı okuyorsanız. Ses arka plandan 2 kat yüksek yeter, 0,2 sn ara aranır; ufak sesleri de yakalayabilir.',
      voiceInfoNote: 'Sesin zikir olup olmadığına hassasiyet değil, ilk 3 zikirde öğrenilen ses parmak izi karar verir.',
      voiceResume: 'Devam et',
      voicePaused: 'Duraklatıldı. Konuşmanız sayılmıyor.',
      voiceRejected: 'Zikre benzemeyen bir ses duyuldu, sayılmadı.',
      statsTitle: 'Sayım özeti',
      today: 'Bugün',
      lifetime: 'Toplam',
      streak: 'Seri',
      streakDays: '{n} gün',
      last7: 'Son 7 gün',
      presetsTitle: 'Zikir seç',
      presetsHint: 'Her zikrin sayımı ayrı tutulur, kaldığınız yerden devam edersiniz.',
      free: 'Sınırsız',
      targetBadge: '{n}',
      sequenceBadge: '3 × 33',
      active: 'Seçili',
      addTitle: 'Kendi zikrini ekle',
      addName: 'Zikrin adı',
      addNamePlaceholder: 'Ör. Yâ Hafîz',
      addArabic: 'Arapça metin (isteğe bağlı)',
      addTarget: 'Hedef (0 = sınırsız)',
      addSave: 'Ekle',
      addCancel: 'Vazgeç',
      addError: 'Lütfen zikrin adını yazın.',
      addLimit: 'En fazla {n} kişisel zikir ekleyebilirsiniz.',
      remove: 'Sil',
      removeConfirm: '“{label}” silinsin mi? Bu zikrin sayımı da silinir.',
      custom: 'Kişisel',
      weekdays: ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'],
    },
    en: {
      title: 'Tasbih Counter',
      intro: 'Tap the circle to count. Your counts stay on this device.',
      padLabel: 'Tap to count',
      padAria: '{label}: {count} of {target}. Tap to count.',
      padAriaFree: '{label}: {count}. Tap to count.',
      hint: 'On a keyboard, press Space or Enter to count and − to undo.',
      round: 'Round {n}',
      total: 'Total {n}',
      step: 'Step {current}/{total}',
      next: 'Next: {label}',
      done: 'Completed',
      sequenceDone: 'Tasbih completed. May Allah accept it.',
      roundDone: 'Round {n} completed',
      restart: 'Start again',
      undo: 'Undo',
      reset: 'Reset',
      resetConfirm: 'Are you sure?',
      haptic: 'Vibration',
      sound: 'Sound',
      keepAwake: 'Keep screen on',
      voiceStart: 'Count by voice',
      voiceStop: 'Stop voice counting',
      voiceListening: 'Listening. Leave a short breath between each dhikr.',
      voiceSensitivity: 'Sensitivity',
      voiceLow: 'Low',
      voiceMedium: 'Medium',
      voiceHigh: 'High',
      voiceHelp: 'The sound and length of each dhikr are learned once; after that it counts even when you recite without pausing, and other talk is ignored. Audio never leaves the phone. Keep the screen on.',
      voiceDenied: 'Microphone permission was not granted. Allow the microphone in the browser settings and try again.',
      voiceUnsupported: 'This browser does not support the microphone.',
      voiceError: 'The microphone could not be started.',
      voiceLevel: 'Sound level',
      voiceLearning: 'Learning how long this dhikr takes: pause briefly after the first {n} ({done}/{n}).',
      voiceLearned: 'Got it. You can now recite without pausing.',
      voiceReady: 'Listening. You can recite without pausing.',
      voiceRelearn: 'Learn again',
      voicePause: 'Pause',
      voiceInfoLabel: 'What is sensitivity?',
      voiceInfoIntro: 'Sensitivity decides how quiet and how short a sound can be and still be considered.',
      voiceInfoLow: 'Low: for noisy rooms or when it counts too many. The voice must be 4× the background; a 0.4 s pause separates dhikr.',
      voiceInfoMedium: 'Medium: fine for most cases. 3× the background; a 0.3 s pause.',
      voiceInfoHigh: 'High: for soft or fast recitation. 2× the background is enough, a 0.2 s pause; may also pick up small noises.',
      voiceInfoNote: 'Whether a sound is the dhikr is decided by the fingerprint learned from the first 3 recitations, not by sensitivity.',
      voiceResume: 'Resume',
      voicePaused: 'Paused. Talking is not counted.',
      voiceRejected: 'Heard something that is not the dhikr; not counted.',
      statsTitle: 'Summary',
      today: 'Today',
      lifetime: 'All time',
      streak: 'Streak',
      streakDays: '{n} days',
      last7: 'Last 7 days',
      presetsTitle: 'Choose a dhikr',
      presetsHint: 'Each dhikr keeps its own count, so you can pick up where you left off.',
      free: 'Unlimited',
      targetBadge: '{n}',
      sequenceBadge: '3 × 33',
      active: 'Selected',
      addTitle: 'Add your own dhikr',
      addName: 'Name',
      addNamePlaceholder: 'e.g. Ya Hafiz',
      addArabic: 'Arabic text (optional)',
      addTarget: 'Target (0 = unlimited)',
      addSave: 'Add',
      addCancel: 'Cancel',
      addError: 'Please enter a name.',
      addLimit: 'You can add up to {n} personal dhikr.',
      remove: 'Delete',
      removeConfirm: 'Delete “{label}”? Its count will be deleted too.',
      custom: 'Personal',
      weekdays: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    },
  };

  /* Arapça metinler uygulamanın kendi içerik dosyalarındaki yazımla aynıdır. */
  const PRESETS = [
    {
      id: 'namaz-tesbihi',
      label: { tr: 'Namaz sonrası tesbih', en: 'Post-prayer tasbih' },
      steps: [
        { label: { tr: 'Sübhânallah', en: 'Subhanallah' }, arabic: 'سُبْحَانَ اللّٰهِ', target: 33 },
        { label: { tr: 'Elhamdülillah', en: 'Alhamdulillah' }, arabic: 'اَلْحَمْدُ لِلّٰهِ', target: 33 },
        { label: { tr: 'Allâhu Ekber', en: 'Allahu Akbar' }, arabic: 'اللّٰهُ أَكْبَرُ', target: 33 },
      ],
    },
    { id: 'kelime-i-tevhid', label: { tr: 'Lâ ilâhe illallah', en: 'La ilaha illallah' }, arabic: 'لَا إِلٰهَ إِلَّا اللّٰهُ', target: 100 },
    { id: 'istigfar', label: { tr: 'Estağfirullah', en: 'Astaghfirullah' }, arabic: 'أَسْتَغْفِرُ اللّٰهَ', target: 100 },
    { id: 'salavat', label: { tr: 'Allâhümme salli alâ seyyidinâ Muhammed', en: 'Allahumma salli ala sayyidina Muhammad' }, arabic: 'اَللّٰهُمَّ صَلِّ عَلَى سَيِّدِنَا مُحَمَّدٍ', target: 100 },
    { id: 'subhanallahi-ve-bihamdihi', label: { tr: 'Sübhânallâhi ve bihamdihî', en: 'Subhanallahi wa bihamdihi' }, arabic: 'سُبْحَانَ اللّٰهِ وَبِحَمْدِهِ', target: 100 },
    { id: 'la-havle', label: { tr: 'Lâ havle ve lâ kuvvete illâ billâh', en: 'La hawla wa la quwwata illa billah' }, arabic: 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللّٰهِ', target: 100 },
    { id: 'hasbunallah', label: { tr: 'Hasbunallâhu ve ni’me’l-vekîl', en: 'Hasbunallahu wa ni’mal wakil' }, arabic: 'حَسْبُنَا اللّٰهُ وَنِعْمَ الْوَكِيلُ', target: 100 },
    { id: 'ya-latif', label: { tr: 'Yâ Latîf', en: 'Ya Latif' }, arabic: 'يَا لَطِيفُ', target: 129 },
    { id: 'serbest', label: { tr: 'Serbest sayaç', en: 'Free counter' }, arabic: '', target: 0 },
  ];

  const DEFAULT_PRESET_ID = PRESETS[0].id;

  /* Sesle sayma: kelime tanımadan, her söylenişi (ses patlamasını) sayar.
     onRatio: konuşmanın ortam gürültüsünün kaç katı olması gerektiği,
     gapMs: iki zikri ayıran sessizlik, minUtterMs: sayılacak en kısa ses. */
  const VOICE_PROFILES = {
    low: { onRatio: 4, minLevel: 0.03, gapMs: 380, minUtterMs: 320 },
    medium: { onRatio: 3, minLevel: 0.02, gapMs: 300, minUtterMs: 250 },
    high: { onRatio: 2.2, minLevel: 0.012, gapMs: 230, minUtterMs: 180 },
  };

  /**
   * Ses seviyesinden (RMS, 0-1) zikir sayan durum makinesi.
   * - Aralarda sessizlik varsa her ses bloğu bir zikirdir.
   * - Zikrin süresi (unitMs) öğrenildiyse, ara vermeden okunan uzun bir ses
   *   bloğu da süresine bölünerek sayılır; sayı okurken canlı artar.
   * process(level, timeMs) o anda sayılmaya aday zaman aralıklarını
   * ([{ start, end }], çoğunlukla boş) döner; bunlar ses parmak iziyle doğrulanır.
   * Saf fonksiyon: testlerde yapay sinyalle denenir.
   */
  function createUtteranceDetector(profileName, options = {}) {
    const profile = VOICE_PROFILES[profileName] || VOICE_PROFILES.medium;
    let unitMs = Number.isFinite(options.unitMs) ? options.unitMs : null;
    const onSegment = typeof options.onSegment === 'function' ? options.onSegment : null;
    // align(start, minEnd, maxEnd): zikrin gerçek bitişini sesten bulur (parmak izine en çok
    // benzeyen bitiş). Yoksa öğrenilen süre kullanılır.
    const align = typeof options.align === 'function' ? options.align : null;
    let noise = 0.005;
    let speaking = false;
    let startMs = 0;
    let lastLoudMs = 0;
    let aboveSinceMs = null;
    let liveCount = 0;
    let countedUntil = 0;
    return {
      get noise() {
        return noise;
      },
      get speaking() {
        return speaking;
      },
      get unitMs() {
        return unitMs;
      },
      setUnit(ms) {
        unitMs = Number.isFinite(ms) && ms > 0 ? ms : null;
      },
      threshold() {
        return Math.max(noise * profile.onRatio, profile.minLevel);
      },
      process(level, timeMs) {
        const onThreshold = Math.max(noise * profile.onRatio, profile.minLevel);
        const offThreshold = onThreshold * 0.6;
        if (!speaking) {
          // Sessizken ortam gürültüsünü yavaşça öğren.
          if (level < onThreshold) {
            noise = noise * 0.97 + level * 0.03;
            aboveSinceMs = null;
            return [];
          }
          if (aboveSinceMs === null) {
            aboveSinceMs = timeMs;
          }
          // Tıkırtı gibi çok kısa sesleri atla: 60 ms boyunca eşik üstünde kalmalı.
          if (timeMs - aboveSinceMs >= 60) {
            speaking = true;
            startMs = aboveSinceMs;
            lastLoudMs = timeMs;
            liveCount = 0;
            countedUntil = startMs;
          }
          return [];
        }
        if (level >= offThreshold) {
          lastLoudMs = timeMs;
          // Ara vermeden okunurken: her zikir süresi dolduğunda bir say.
          // %15 pay, bir zikri erken saymamak için; eksik kalan sonda tamamlanır.
          if (unitMs && timeMs - countedUntil >= unitMs * 1.3) {
            let end = countedUntil + unitMs;
            if (align) {
              const aligned = align(countedUntil, countedUntil + unitMs * 0.8, countedUntil + unitMs * 1.25);
              if (Number.isFinite(aligned)) {
                end = aligned;
              }
            }
            liveCount += 1;
            const span = { start: countedUntil, end };
            countedUntil = end;
            return [span];
          }
          return [];
        }
        if (timeMs - lastLoudMs >= profile.gapMs) {
          speaking = false;
          aboveSinceMs = null;
          const duration = lastLoudMs - startMs;
          if (duration < profile.minUtterMs) {
            return [];
          }
          let extra;
          if (!unitMs) {
            extra = 1;
          } else {
            // Bu okuyuştaki gerçek tempo: canlı sayılan zikirlerin ortalama süresi.
            const period = liveCount > 0 ? (countedUntil - startMs) / liveCount : unitMs;
            const rest = lastLoudMs - countedUntil;
            extra = rest < period * 0.55 ? 0 : Math.max(1, Math.round(rest / period));
          }
          const spans = [];
          if (extra > 0) {
            const step = (lastLoudMs - countedUntil) / extra;
            for (let i = 0; i < extra; i += 1) {
              spans.push({ start: countedUntil + i * step, end: countedUntil + (i + 1) * step });
            }
          }
          if (onSegment) {
            onSegment(duration, liveCount + extra, { start: startMs, end: lastLoudMs });
          }
          return spans;
        }
        return [];
      },
    };
  }

  const VOICE_CALIBRATION_SAMPLES = 3;

  /* Ses parmak izi: her 20 ms'de 150-4000 Hz arası 16 bandın enerjisi
     (dB). Bir zikrin parmak izi bu karelerin 32 parçaya sıkıştırılmış
     hâlidir. Aynı kişinin aynı zikri birbirine çok benzer; araya giren
     sohbetin hece düzeni ve tınısı farklıdır. Karşılaştırma DTW ile
     (konuşma hızındaki küçük farkları esneterek) yapılır. */
  const FP_BANDS = 16;
  const FP_FRAMES = 32;
  const FP_MIN_HZ = 150;
  const FP_MAX_HZ = 4000;

  function bandEdges(sampleRate, binCount) {
    const edges = [];
    const hzPerBin = sampleRate / 2 / binCount;
    for (let i = 0; i <= FP_BANDS; i += 1) {
      const hz = FP_MIN_HZ * (FP_MAX_HZ / FP_MIN_HZ) ** (i / FP_BANDS);
      edges.push(Math.min(binCount - 1, Math.max(1, Math.round(hz / hzPerBin))));
    }
    return edges;
  }

  /** Frekans dizisinden (dB) tek karelik özellik vektörü; tını şekli için ortalaması çıkarılır. */
  function frameFeatures(spectrum, edges) {
    const bands = new Array(FP_BANDS);
    let mean = 0;
    for (let b = 0; b < FP_BANDS; b += 1) {
      const from = edges[b];
      const to = Math.max(from + 1, edges[b + 1]);
      let sum = 0;
      for (let k = from; k < to; k += 1) {
        sum += Math.max(-120, spectrum[k]);
      }
      bands[b] = sum / (to - from);
      mean += bands[b];
    }
    mean /= FP_BANDS;
    return bands.map((value) => value - mean);
  }

  /** Kareleri sabit uzunlukta (FP_FRAMES) bir parmak izine sıkıştırır. */
  function makeFingerprint(frames) {
    if (!frames || frames.length < 4) {
      return null;
    }
    const out = [];
    for (let i = 0; i < FP_FRAMES; i += 1) {
      const from = Math.floor((i * frames.length) / FP_FRAMES);
      const to = Math.max(from + 1, Math.floor(((i + 1) * frames.length) / FP_FRAMES));
      const avg = new Array(FP_BANDS).fill(0);
      for (let k = from; k < to; k += 1) {
        for (let b = 0; b < FP_BANDS; b += 1) {
          avg[b] += frames[k][b] / (to - from);
        }
      }
      out.push(avg);
    }
    // Mikrofon ve ortamın sabit renklenmesini at: her bandın ortalamasını çıkar.
    for (let b = 0; b < FP_BANDS; b += 1) {
      const mean = out.reduce((sum, row) => sum + row[b], 0) / FP_FRAMES;
      out.forEach((row) => {
        row[b] = Math.round((row[b] - mean) * 10) / 10;
      });
    }
    return out;
  }

  /** İki parmak izi arasındaki DTW uzaklığı (kare başına ortalama). */
  function fingerprintDistance(a, b) {
    const n = a.length;
    const m = b.length;
    const band = 6;
    const cost = (x, y) => {
      let sum = 0;
      for (let k = 0; k < FP_BANDS; k += 1) {
        const d = x[k] - y[k];
        sum += d * d;
      }
      return Math.sqrt(sum / FP_BANDS);
    };
    const INF = Number.POSITIVE_INFINITY;
    let prev = new Array(m + 1).fill(INF);
    prev[0] = 0;
    for (let i = 1; i <= n; i += 1) {
      const row = new Array(m + 1).fill(INF);
      for (let j = Math.max(1, i - band); j <= Math.min(m, i + band); j += 1) {
        row[j] = cost(a[i - 1], b[j - 1]) + Math.min(prev[j], row[j - 1], prev[j - 1]);
      }
      prev = row;
    }
    return prev[m] / (n + m);
  }

  /** Öğrenme örneklerinden kabul eşiği: örneklerin birbirine uzaklığının biraz üstü. */
  function fingerprintThreshold(templates) {
    const distances = [];
    for (let i = 0; i < templates.length; i += 1) {
      for (let j = i + 1; j < templates.length; j += 1) {
        distances.push(fingerprintDistance(templates[i], templates[j]));
      }
    }
    const base = distances.length ? distances.reduce((sum, d) => sum + d, 0) / distances.length : 2;
    return Math.round((base * 1.6 + 0.6) * 100) / 100;
  }

  function matchesFingerprint(model, fingerprint) {
    if (!model || !Array.isArray(model.templates) || !model.templates.length || !fingerprint) {
      return true;
    }
    const best = Math.min(...model.templates.map((template) => fingerprintDistance(template, fingerprint)));
    return best <= model.threshold;
  }

  const voice = {
    active: false,
    starting: false,
    stream: null,
    context: null,
    analyser: null,
    timer: null,
    detector: null,
    buffer: null,
    key: null,
    samples: [],
    paused: false,
    spectrum: null,
    edges: null,
    frames: [],
    rejected: 0,
    lastAccepted: 0,
    statusTimer: null,
    period: null,
  };

  let pendingVoiceStart = false;

  let ui = null;
  let audioContext = null;
  let wakeLock = null;
  let resetTimer = null;
  let announceTimer = null;

  /* ------------------------------------------------------------ helpers */

  function getLanguage() {
    const lang = (document.documentElement.getAttribute('lang') || 'tr').slice(0, 2).toLowerCase();
    return STRINGS[lang] ? lang : 'tr';
  }

  function t(key, params) {
    const dict = STRINGS[getLanguage()] || STRINGS.tr;
    let template = dict[key];
    if (template === undefined) {
      template = STRINGS.tr[key];
    }
    if (typeof template !== 'string') {
      return template;
    }
    if (!params) {
      return template;
    }
    return template.replace(/\{(\w+)\}/g, (match, name) => (params[name] !== undefined ? String(params[name]) : match));
  }

  function pickLabel(label) {
    if (!label) {
      return '';
    }
    if (typeof label === 'string') {
      return label;
    }
    return label[getLanguage()] || label.tr || '';
  }

  function formatNumber(value) {
    try {
      return new Intl.NumberFormat(getLanguage() === 'en' ? 'en-US' : 'tr-TR').format(value);
    } catch (error) {
      return String(value);
    }
  }

  function toDateKey(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  function todayKey() {
    return toDateKey(new Date());
  }

  function clampInt(value, min, max, fallback) {
    const number = Number.parseInt(value, 10);
    if (!Number.isFinite(number)) {
      return fallback;
    }
    return Math.min(max, Math.max(min, number));
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) {
      node.className = className;
    }
    if (text !== undefined && text !== null) {
      node.textContent = text;
    }
    return node;
  }

  /* ------------------------------------------------------------ storage */

  function createEmptyData() {
    return {
      version: STORAGE_VERSION,
      activeId: DEFAULT_PRESET_ID,
      sessions: {},
      custom: [],
      settings: { haptic: true, sound: false, keepAwake: false, voiceSensitivity: 'medium', voiceModels: {} },
      history: {},
      lifetime: 0,
    };
  }

  function sanitiseCustom(list) {
    if (!Array.isArray(list)) {
      return [];
    }
    const seen = new Set();
    return list
      .filter((item) => item && typeof item === 'object' && typeof item.id === 'string' && typeof item.label === 'string')
      .map((item) => ({
        id: item.id.slice(0, 64),
        label: item.label.trim().slice(0, 80),
        arabic: typeof item.arabic === 'string' ? item.arabic.trim().slice(0, 200) : '',
        target: clampInt(item.target, 0, MAX_TARGET, 0),
        custom: true,
      }))
      .filter((item) => {
        if (!item.label || seen.has(item.id)) {
          return false;
        }
        seen.add(item.id);
        return true;
      })
      .slice(0, MAX_CUSTOM);
  }

  function sanitiseVoiceModels(models) {
    const clean = {};
    if (!models || typeof models !== 'object') {
      return clean;
    }
    Object.entries(models).forEach(([key, model]) => {
      if (!model || typeof model !== 'object') {
        return;
      }
      const unit = Number(model.unit);
      const threshold = Number(model.threshold);
      const templates = Array.isArray(model.templates)
        ? model.templates
          .filter((tpl) => Array.isArray(tpl) && tpl.length === FP_FRAMES
            && tpl.every((row) => Array.isArray(row) && row.length === FP_BANDS && row.every(Number.isFinite)))
          .slice(0, 5)
        : [];
      if (Number.isFinite(unit) && unit >= 250 && unit <= 8000 && Number.isFinite(threshold) && templates.length) {
        clean[key] = { unit: Math.round(unit), threshold, templates };
      }
    });
    return clean;
  }

  function loadData() {
    const empty = createEmptyData();
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return empty;
      }
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') {
        return empty;
      }
      const data = createEmptyData();
      data.activeId = typeof parsed.activeId === 'string' ? parsed.activeId : DEFAULT_PRESET_ID;
      data.custom = sanitiseCustom(parsed.custom);
      if (parsed.sessions && typeof parsed.sessions === 'object') {
        Object.entries(parsed.sessions).forEach(([id, session]) => {
          if (!session || typeof session !== 'object') {
            return;
          }
          data.sessions[id] = {
            count: clampInt(session.count, 0, Number.MAX_SAFE_INTEGER, 0),
            step: clampInt(session.step, 0, 50, 0),
            completions: clampInt(session.completions, 0, Number.MAX_SAFE_INTEGER, 0),
          };
        });
      }
      if (parsed.settings && typeof parsed.settings === 'object') {
        data.settings.haptic = parsed.settings.haptic !== false;
        data.settings.sound = parsed.settings.sound === true;
        data.settings.keepAwake = parsed.settings.keepAwake === true;
        data.settings.voiceSensitivity = VOICE_PROFILES[parsed.settings.voiceSensitivity] ? parsed.settings.voiceSensitivity : 'medium';
        data.settings.voiceModels = sanitiseVoiceModels(parsed.settings.voiceModels);
      }
      if (parsed.history && typeof parsed.history === 'object') {
        Object.entries(parsed.history).forEach(([key, value]) => {
          if (/^\d{4}-\d{2}-\d{2}$/.test(key)) {
            data.history[key] = clampInt(value, 0, Number.MAX_SAFE_INTEGER, 0);
          }
        });
      }
      data.lifetime = clampInt(parsed.lifetime, 0, Number.MAX_SAFE_INTEGER, 0);
      return data;
    } catch (error) {
      console.warn('Zikirmatik verisi okunamadı, sıfırdan başlanıyor.', error);
      return empty;
    }
  }

  function pruneHistory(history) {
    const cutoff = new Date();
    cutoff.setHours(0, 0, 0, 0);
    cutoff.setDate(cutoff.getDate() - HISTORY_RETENTION_DAYS);
    const cutoffKey = toDateKey(cutoff);
    Object.keys(history).forEach((key) => {
      if (key < cutoffKey) {
        delete history[key];
      }
    });
  }

  function saveData() {
    if (!ui) {
      return;
    }
    try {
      pruneHistory(ui.data.history);
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(ui.data));
    } catch (error) {
      console.warn('Zikirmatik verisi kaydedilemedi.', error);
    }
  }

  /* ------------------------------------------------------------- model */

  function getAllPresets(data) {
    return PRESETS.concat(data.custom);
  }

  function findPreset(data, id) {
    return getAllPresets(data).find((preset) => preset.id === id) || PRESETS[0];
  }

  function getSteps(preset) {
    if (Array.isArray(preset.steps) && preset.steps.length) {
      return preset.steps;
    }
    return [{ label: preset.label, arabic: preset.arabic, target: preset.target }];
  }

  function isSequence(preset) {
    return Array.isArray(preset.steps) && preset.steps.length > 1;
  }

  function getSession(data, preset) {
    if (!data.sessions[preset.id]) {
      data.sessions[preset.id] = { count: 0, step: 0, completions: 0 };
    }
    const session = data.sessions[preset.id];
    const steps = getSteps(preset);
    if (session.step >= steps.length) {
      session.step = steps.length - 1;
    }
    return session;
  }

  /**
   * Görüntülenecek durumu hesaplar.
   * - Sıralı tesbih: her adımın kendi hedefi vardır; hedefe ulaşınca bir
   *   sonraki dokunuş sıradaki adımın ilk sayımı olur.
   * - Tek zikir: sayım sınırsız artar, halka her turda baştan dolar.
   */
  function computeView(preset, session) {
    const steps = getSteps(preset);
    const step = steps[session.step] || steps[0];
    const target = step.target || 0;
    const sequence = isSequence(preset);

    if (sequence) {
      const isLast = session.step === steps.length - 1;
      const stepDone = target > 0 && session.count >= target;
      return {
        sequence: true,
        steps,
        stepIndex: session.step,
        step,
        target,
        display: session.count,
        progress: target > 0 ? Math.min(1, session.count / target) : 0,
        stepDone,
        finished: isLast && stepDone,
        nextStep: !isLast ? steps[session.step + 1] : null,
        rounds: 0,
        total: session.count,
      };
    }

    if (target > 0) {
      const display = session.count === 0 ? 0 : ((session.count - 1) % target) + 1;
      return {
        sequence: false,
        steps,
        stepIndex: 0,
        step,
        target,
        display,
        progress: display / target,
        stepDone: display === target,
        finished: false,
        nextStep: null,
        rounds: Math.floor(session.count / target),
        total: session.count,
      };
    }

    return {
      sequence: false,
      steps,
      stepIndex: 0,
      step,
      target: 0,
      display: session.count,
      progress: 0,
      stepDone: false,
      finished: false,
      nextStep: null,
      rounds: 0,
      total: session.count,
    };
  }

  function recordTap(delta) {
    const key = todayKey();
    const current = ui.data.history[key] || 0;
    ui.data.history[key] = Math.max(0, current + delta);
    ui.data.lifetime = Math.max(0, ui.data.lifetime + delta);
  }

  /* ------------------------------------------------------------ effects */

  function vibrate(type) {
    if (!ui || !ui.data.settings.haptic) {
      return;
    }
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(HAPTIC[type] || HAPTIC.soft);
      }
    } catch (error) {
      /* titreşim desteklenmiyor */
    }
  }

  function playTone(type) {
    if (!ui || !ui.data.settings.sound || voice.active) {
      return;
    }
    try {
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) {
        return;
      }
      if (!audioContext) {
        audioContext = new AudioCtx();
      }
      if (audioContext.state === 'suspended') {
        audioContext.resume();
      }
      const notes = type === 'complete' ? [660, 880, 1320] : type === 'step' ? [660, 990] : [1200];
      const now = audioContext.currentTime;
      notes.forEach((frequency, index) => {
        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();
        const start = now + index * 0.11;
        const length = type === 'tap' ? 0.035 : 0.16;
        oscillator.type = 'sine';
        oscillator.frequency.value = frequency;
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(type === 'tap' ? 0.08 : 0.12, start + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
        oscillator.connect(gain).connect(audioContext.destination);
        oscillator.start(start);
        oscillator.stop(start + length + 0.02);
      });
    } catch (error) {
      /* ses desteklenmiyor */
    }
  }

  function supportsWakeLock() {
    return typeof navigator !== 'undefined' && navigator.wakeLock && typeof navigator.wakeLock.request === 'function';
  }

  async function syncWakeLock() {
    if (!supportsWakeLock()) {
      return;
    }
    const wanted = Boolean(ui && (ui.data.settings.keepAwake || voice.active) && document.visibilityState === 'visible');
    try {
      if (wanted && !wakeLock) {
        wakeLock = await navigator.wakeLock.request('screen');
        wakeLock.addEventListener('release', () => {
          wakeLock = null;
        });
      } else if (!wanted && wakeLock) {
        const lock = wakeLock;
        wakeLock = null;
        await lock.release();
      }
    } catch (error) {
      wakeLock = null;
    }
  }

  function announce(message) {
    if (!ui || !ui.live) {
      return;
    }
    clearTimeout(announceTimer);
    ui.live.textContent = '';
    announceTimer = setTimeout(() => {
      if (ui && ui.live) {
        ui.live.textContent = message;
      }
    }, 60);
  }

  function pulse(className) {
    if (!ui) {
      return;
    }
    const pad = ui.pad;
    pad.classList.remove(className);
    // Animasyonu yeniden tetiklemek için reflow.
    void pad.offsetWidth;
    pad.classList.add(className);
  }

  /* ------------------------------------------------------------ actions */

  function increment() {
    if (!ui) {
      return;
    }
    const preset = findPreset(ui.data, ui.data.activeId);
    const session = getSession(ui.data, preset);
    const before = computeView(preset, session);

    if (before.finished) {
      vibrate('soft');
      return;
    }

    if (before.sequence && before.stepDone) {
      session.step += 1;
      session.count = 1;
    } else {
      session.count += 1;
    }
    recordTap(1);

    const after = computeView(preset, session);
    if (after.finished) {
      session.completions += 1;
      vibrate('complete');
      playTone('complete');
      pulse('is-celebrating');
      announce(t('sequenceDone'));
    } else if (after.stepDone) {
      vibrate('step');
      playTone('step');
      pulse('is-celebrating');
      if (after.sequence) {
        announce(`${pickLabel(after.step.label)}: ${t('done')}. ${after.nextStep ? t('next', { label: pickLabel(after.nextStep.label) }) : ''}`);
      } else {
        session.completions = Math.max(session.completions, after.rounds);
        announce(t('roundDone', { n: after.rounds }));
      }
    } else {
      vibrate('tap');
      playTone('tap');
      pulse('is-tapped');
    }

    saveData();
    update();
  }

  function undo() {
    if (!ui) {
      return;
    }
    const preset = findPreset(ui.data, ui.data.activeId);
    const session = getSession(ui.data, preset);
    const view = computeView(preset, session);
    if (session.count === 0 && session.step === 0) {
      vibrate('soft');
      return;
    }
    if (view.finished && session.completions > 0) {
      session.completions -= 1;
    }
    if (view.sequence && session.count <= 1 && session.step > 0) {
      session.step -= 1;
      session.count = view.steps[session.step].target;
    } else {
      session.count = Math.max(0, session.count - 1);
    }
    recordTap(-1);
    vibrate('undo');
    saveData();
    update();
  }

  function cancelResetConfirm() {
    clearTimeout(resetTimer);
    resetTimer = null;
    if (ui && ui.resetButton) {
      ui.resetButton.classList.remove('is-confirming');
      ui.resetButton.querySelector('[data-label]').textContent = t('reset');
    }
  }

  function requestReset() {
    if (!ui) {
      return;
    }
    const preset = findPreset(ui.data, ui.data.activeId);
    const session = getSession(ui.data, preset);
    if (session.count === 0 && session.step === 0) {
      vibrate('soft');
      return;
    }
    if (!resetTimer) {
      ui.resetButton.classList.add('is-confirming');
      ui.resetButton.querySelector('[data-label]').textContent = t('resetConfirm');
      resetTimer = setTimeout(cancelResetConfirm, RESET_CONFIRM_MS);
      return;
    }
    cancelResetConfirm();
    session.count = 0;
    session.step = 0;
    vibrate('step');
    saveData();
    update();
  }

  function restartSequence() {
    if (!ui) {
      return;
    }
    const preset = findPreset(ui.data, ui.data.activeId);
    const session = getSession(ui.data, preset);
    session.count = 0;
    session.step = 0;
    saveData();
    update();
    ui.pad.focus({ preventScroll: true });
  }

  function selectPreset(id) {
    if (!ui) {
      return;
    }
    cancelResetConfirm();
    ui.data.activeId = findPreset(ui.data, id).id;
    saveData();
    update();
    renderPresetList();
    if (ui.hero && typeof ui.hero.scrollIntoView === 'function') {
      ui.hero.scrollIntoView({ block: 'start', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    }
  }

  function toggleSetting(name) {
    if (!ui) {
      return;
    }
    ui.data.settings[name] = !ui.data.settings[name];
    saveData();
    if (name === 'sound' && ui.data.settings.sound) {
      playTone('tap');
    }
    if (name === 'haptic' && ui.data.settings.haptic) {
      vibrate('tap');
    }
    if (name === 'keepAwake') {
      syncWakeLock();
    }
    updateToggles();
  }

  function addCustom(form) {
    if (!ui) {
      return;
    }
    const nameInput = form.querySelector('[name="zm-name"]');
    const arabicInput = form.querySelector('[name="zm-arabic"]');
    const targetInput = form.querySelector('[name="zm-target"]');
    const message = form.querySelector('[data-zm-form-message]');
    const label = nameInput.value.trim().slice(0, 80);
    if (!label) {
      message.textContent = t('addError');
      message.hidden = false;
      nameInput.focus();
      return;
    }
    if (ui.data.custom.length >= MAX_CUSTOM) {
      message.textContent = t('addLimit', { n: MAX_CUSTOM });
      message.hidden = false;
      return;
    }
    const item = {
      id: `custom-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
      label,
      arabic: arabicInput.value.trim().slice(0, 200),
      target: clampInt(targetInput.value, 0, MAX_TARGET, 0),
      custom: true,
    };
    ui.data.custom.push(item);
    form.reset();
    targetInput.value = '33';
    message.hidden = true;
    form.closest('details').open = false;
    selectPreset(item.id);
  }

  function removeCustom(id) {
    if (!ui) {
      return;
    }
    const item = ui.data.custom.find((entry) => entry.id === id);
    if (!item) {
      return;
    }
    if (!global.confirm(t('removeConfirm', { label: item.label }))) {
      return;
    }
    ui.data.custom = ui.data.custom.filter((entry) => entry.id !== id);
    delete ui.data.sessions[id];
    if (ui.data.activeId === id) {
      ui.data.activeId = DEFAULT_PRESET_ID;
    }
    saveData();
    update();
    renderPresetList();
  }

  function prefersReducedMotion() {
    return typeof global.matchMedia === 'function' && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  /* -------------------------------------------------------------- voice */

  function supportsMicrophone() {
    return typeof navigator !== 'undefined' && navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function'
      && Boolean(global.AudioContext || global.webkitAudioContext);
  }

  function setVoiceStatus(message, isError) {
    if (!ui || !ui.voiceStatus) {
      return;
    }
    ui.voiceStatus.textContent = message || '';
    ui.voiceStatus.classList.toggle('is-error', Boolean(isError));
  }

  function updateVoiceUI() {
    if (!ui || !ui.voiceButton) {
      return;
    }
    ui.voiceButton.classList.toggle('is-on', voice.active);
    ui.voiceButton.setAttribute('aria-pressed', voice.active ? 'true' : 'false');
    ui.voiceButton.querySelector('[data-voice-label]').textContent = voice.active ? t('voiceStop') : t('voiceStart');
    ui.voicePanel.hidden = !voice.active;
    if (ui.voicePause) {
      ui.voicePause.textContent = voice.paused ? `▶ ${t('voiceResume')}` : `⏸ ${t('voicePause')}`;
      ui.voicePause.classList.toggle('is-paused', voice.paused);
      ui.voicePause.setAttribute('aria-pressed', voice.paused ? 'true' : 'false');
    }
    ui.voiceSensitivity.querySelectorAll('button').forEach((button) => {
      const on = button.dataset.level === ui.data.settings.voiceSensitivity;
      button.classList.toggle('is-on', on);
      button.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    if (ui.hero) {
      ui.hero.classList.toggle('is-listening', voice.active);
    }
  }

  function readLevel() {
    const buffer = voice.buffer;
    voice.analyser.getFloatTimeDomainData(buffer);
    let sum = 0;
    for (let i = 0; i < buffer.length; i += 1) {
      sum += buffer[i] * buffer[i];
    }
    return Math.sqrt(sum / buffer.length);
  }

  /** Son ~20 saniyenin ses parmak izi karelerini zamanla birlikte tutar. */
  function recordFeatureFrame(now) {
    voice.analyser.getFloatFrequencyData(voice.spectrum);
    voice.frames.push({ t: now, f: frameFeatures(voice.spectrum, voice.edges) });
    if (voice.frames.length > 1000) {
      voice.frames.splice(0, voice.frames.length - 1000);
    }
  }

  function fingerprintBetween(start, end) {
    const frames = voice.frames.filter((frame) => frame.t >= start && frame.t <= end).map((frame) => frame.f);
    return makeFingerprint(frames);
  }

  /** Ara vermeden okurken zikrin bittiği anı, parmak izine en çok benzeyen bitişle bulur. */
  function alignToFingerprint(start, minEnd, maxEnd) {
    const model = currentModel();
    if (!model) {
      return null;
    }
    let bestEnd = null;
    let bestDistance = Number.POSITIVE_INFINITY;
    // Beklenen süre: bu okuyuşta şimdiye kadarki tempo, yoksa öğrenilen süre.
    const expected = voice.period || model.unit;
    for (let end = minEnd; end <= maxEnd; end += 30) {
      const fingerprint = fingerprintBetween(start, end);
      if (!fingerprint) {
        continue;
      }
      // Öğrenilen süreden sapmaya küçük bir ceza: belirsiz seste süre esas alınsın.
      const deviation = Math.abs(end - start - expected) / expected;
      const distance = Math.min(...model.templates.map((template) => fingerprintDistance(template, fingerprint))) + deviation;
      if (distance < bestDistance) {
        bestDistance = distance;
        bestEnd = end;
      }
    }
    if (bestEnd !== null) {
      voice.period = Math.round(expected * 0.6 + (bestEnd - start) * 0.4);
    }
    return bestEnd;
  }

  /** Öğrenilen süre ve parmak izi zikre (sıralı tesbihte adıma) özeldir. */
  function currentVoiceKey() {
    const preset = findPreset(ui.data, ui.data.activeId);
    if (isSequence(preset)) {
      const session = getSession(ui.data, preset);
      const view = computeView(preset, session);
      // Adım bittiyse sıradaki dokunuş bir sonraki adımı sayar.
      const step = view.stepDone && view.nextStep ? view.stepIndex + 1 : view.stepIndex;
      return `${preset.id}:${step}`;
    }
    return preset.id;
  }

  function currentModel() {
    return voice.key ? ui.data.settings.voiceModels[voice.key] || null : null;
  }

  function showVoiceProgress() {
    if (!voice.detector) {
      return;
    }
    if (voice.paused) {
      setVoiceStatus(t('voicePaused'));
    } else if (currentModel()) {
      setVoiceStatus(t('voiceReady'));
    } else {
      setVoiceStatus(t('voiceLearning', { n: VOICE_CALIBRATION_SAMPLES, done: voice.samples.length }));
    }
  }

  function syncVoiceKey() {
    const key = currentVoiceKey();
    if (key === voice.key) {
      return;
    }
    voice.key = key;
    voice.samples = [];
    const model = currentModel();
    voice.detector.setUnit(model ? model.unit : null);
    showVoiceProgress();
  }

  /** Bir ses bloğu bittiğinde: öğrenme sırasında örnek toplar, sonra süreyi uyarlar. */
  function handleVoiceSegment(duration, counted, span) {
    if (!ui || !voice.detector) {
      return;
    }
    voice.period = null;
    const models = ui.data.settings.voiceModels;
    const model = currentModel();
    if (!model) {
      const fingerprint = fingerprintBetween(span.start, span.end);
      if (!fingerprint) {
        return;
      }
      voice.samples.push({ duration, fingerprint });
      if (voice.samples.length >= VOICE_CALIBRATION_SAMPLES) {
        const durations = voice.samples.map((sample) => sample.duration).sort((x, y) => x - y);
        const templates = voice.samples.map((sample) => sample.fingerprint);
        models[voice.key] = {
          unit: Math.round(durations[Math.floor(durations.length / 2)]),
          threshold: fingerprintThreshold(templates),
          templates,
        };
        voice.detector.setUnit(models[voice.key].unit);
        voice.samples = [];
        saveData();
        setVoiceStatus(t('voiceLearned'));
        return;
      }
      showVoiceProgress();
      return;
    }
    // Okuma hızı zamanla değişir: süreyi yavaşça güncelle (yalnız kabul edilen bloklarda).
    if (counted >= 1 && counted <= 4 && voice.lastAccepted >= counted) {
      const next = Math.round(model.unit * 0.8 + (duration / counted) * 0.2);
      if (next >= 250 && next <= 8000) {
        model.unit = next;
        voice.detector.setUnit(next);
        saveData();
      }
    }
  }

  function relearnVoice() {
    if (!ui) {
      return;
    }
    const key = currentVoiceKey();
    delete ui.data.settings.voiceModels[key];
    saveData();
    if (voice.detector) {
      voice.key = key;
      voice.samples = [];
      voice.detector.setUnit(null);
      showVoiceProgress();
    }
  }

  function toggleVoicePause() {
    if (!voice.active) {
      return;
    }
    voice.paused = !voice.paused;
    if (!voice.paused) {
      // Duraklatma sırasında yarım kalan sesi sayma: dedektörü sıfırla.
      const model = currentModel();
      voice.detector = createUtteranceDetector(ui.data.settings.voiceSensitivity, {
        unitMs: model ? model.unit : null,
        onSegment: handleVoiceSegment,
        align: alignToFingerprint,
      });
      voice.samples = [];
    }
    updateVoiceUI();
    showVoiceProgress();
  }

  function voiceTick() {
    if (!voice.active || !ui) {
      return;
    }
    const now = global.performance && typeof global.performance.now === 'function' ? global.performance.now() : Date.now();
    const level = readLevel();
    if (ui.voiceMeter) {
      const ratio = voice.paused ? 0 : Math.min(1, level / (voice.detector.threshold() * 2));
      ui.voiceMeter.style.transform = `scaleX(${ratio.toFixed(3)})`;
      ui.voiceMeter.classList.toggle('is-speaking', !voice.paused && voice.detector.speaking);
    }
    if (voice.paused) {
      return;
    }
    if (!voice.detector.speaking) {
      syncVoiceKey();
    }
    recordFeatureFrame(now);
    const spans = voice.detector.process(level, now);
    if (!spans.length) {
      return;
    }
    const model = currentModel();
    let accepted = 0;
    spans.forEach((span) => {
      if (global.__ZM_DEBUG && model) {
        const fp = fingerprintBetween(span.start, span.end);
        global.__ZM_DEBUG.push({
          t: Math.round(span.start), len: Math.round(span.end - span.start), unit: model.unit, threshold: model.threshold,
          best: fp ? Math.min(...model.templates.map((tpl) => fingerprintDistance(tpl, fp))) : null,
        });
      }
      // Öğrenme bitmeden her blok sayılır; sonra parmak izi tutanlar sayılır.
      if (!model || matchesFingerprint(model, fingerprintBetween(span.start, span.end))) {
        accepted += 1;
        increment();
      }
    });
    voice.lastAccepted = accepted;
    if (accepted < spans.length && model) {
      voice.rejected += spans.length - accepted;
      setVoiceStatus(t('voiceRejected'));
      clearTimeout(voice.statusTimer);
      voice.statusTimer = setTimeout(showVoiceProgress, 2500);
    }
  }

  async function startVoice() {
    if (!ui || voice.active || voice.starting) {
      return;
    }
    if (!supportsMicrophone()) {
      setVoiceStatus(t('voiceUnsupported'), true);
      return;
    }
    voice.starting = true;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: false },
      });
      if (!ui) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      const context = new AudioCtx();
      if (context.state === 'suspended') {
        await context.resume();
      }
      const source = context.createMediaStreamSource(stream);
      const analyser = context.createAnalyser();
      analyser.fftSize = 1024;
      analyser.smoothingTimeConstant = 0;
      source.connect(analyser);
      Object.assign(voice, {
        active: true,
        paused: false,
        stream,
        context,
        analyser,
        buffer: new Float32Array(analyser.fftSize),
        spectrum: new Float32Array(analyser.frequencyBinCount),
        edges: bandEdges(context.sampleRate, analyser.frequencyBinCount),
        frames: [],
        detector: createUtteranceDetector(ui.data.settings.voiceSensitivity, { onSegment: handleVoiceSegment, align: alignToFingerprint }),
        key: null,
        samples: [],
        rejected: 0,
        lastAccepted: 0,
      });
      syncVoiceKey();
      voice.timer = setInterval(voiceTick, 20);
      syncWakeLock();
    } catch (error) {
      const denied = error && (error.name === 'NotAllowedError' || error.name === 'SecurityError');
      setVoiceStatus(denied ? t('voiceDenied') : t('voiceError'), true);
    } finally {
      voice.starting = false;
      updateVoiceUI();
    }
  }

  function stopVoice() {
    clearInterval(voice.timer);
    clearTimeout(voice.statusTimer);
    if (voice.stream) {
      voice.stream.getTracks().forEach((track) => track.stop());
    }
    if (voice.context) {
      voice.context.close().catch(() => {});
    }
    Object.assign(voice, {
      active: false, paused: false, stream: null, context: null, analyser: null, timer: null,
      detector: null, buffer: null, spectrum: null, frames: [], key: null, samples: [],
    });
    if (ui) {
      setVoiceStatus('');
      updateVoiceUI();
      syncWakeLock();
    }
  }

  function setVoiceSensitivity(level) {
    if (!ui || !VOICE_PROFILES[level]) {
      return;
    }
    ui.data.settings.voiceSensitivity = level;
    saveData();
    if (voice.active) {
      const model = currentModel();
      voice.detector = createUtteranceDetector(level, { unitMs: model ? model.unit : null, onSegment: handleVoiceSegment, align: alignToFingerprint });
    }
    updateVoiceUI();
  }

  function buildVoice() {
    const wrap = el('div', 'zm-voice');
    if (!supportsMicrophone()) {
      return { wrap, button: null };
    }
    const button = el('button', 'zm-voice__toggle');
    button.type = 'button';
    const icon = el('span', 'zm-voice__icon', '🎙️');
    icon.setAttribute('aria-hidden', 'true');
    const label = el('span', '', t('voiceStart'));
    label.dataset.voiceLabel = 'true';
    button.append(icon, label);
    button.addEventListener('click', () => (voice.active ? stopVoice() : startVoice()));

    const panel = el('div', 'zm-voice__panel');
    panel.hidden = true;
    const meterTrack = el('div', 'zm-voice__meter');
    meterTrack.setAttribute('role', 'img');
    meterTrack.setAttribute('aria-label', t('voiceLevel'));
    const meter = el('span', 'zm-voice__meter-fill');
    meterTrack.append(meter);
    const sensitivityRow = el('div', 'zm-voice__sensitivity');
    const labelWrap = el('span', 'zm-voice__sensitivity-label');
    labelWrap.append(document.createTextNode(t('voiceSensitivity')));
    const infoButton = el('button', 'zm-voice__info', 'ⓘ');
    infoButton.type = 'button';
    infoButton.setAttribute('aria-label', t('voiceInfoLabel'));
    infoButton.setAttribute('aria-expanded', 'false');
    labelWrap.append(infoButton);
    sensitivityRow.append(labelWrap);
    const info = el('div', 'zm-voice__info-panel');
    info.hidden = true;
    info.id = 'zm-voice-info';
    infoButton.setAttribute('aria-controls', info.id);
    info.append(el('p', '', t('voiceInfoIntro')));
    const list = el('ul');
    ['voiceInfoLow', 'voiceInfoMedium', 'voiceInfoHigh'].forEach((key) => list.append(el('li', '', t(key))));
    info.append(list, el('p', 'muted', t('voiceInfoNote')));
    infoButton.addEventListener('click', () => {
      info.hidden = !info.hidden;
      infoButton.setAttribute('aria-expanded', info.hidden ? 'false' : 'true');
    });
    const options = el('div', 'zm-voice__levels');
    [['low', 'voiceLow'], ['medium', 'voiceMedium'], ['high', 'voiceHigh']].forEach(([level, key]) => {
      const option = el('button', 'zm-voice__level', t(key));
      option.type = 'button';
      option.dataset.level = level;
      option.addEventListener('click', () => setVoiceSensitivity(level));
      options.append(option);
    });
    sensitivityRow.append(options);
    const pause = el('button', 'zm-voice__pause');
    pause.type = 'button';
    pause.addEventListener('click', toggleVoicePause);
    const relearn = el('button', 'zm-voice__relearn', t('voiceRelearn'));
    relearn.type = 'button';
    relearn.addEventListener('click', relearnVoice);
    panel.append(meterTrack, pause, sensitivityRow, info, relearn, el('p', 'zm-voice__help muted', t('voiceHelp')));

    const status = el('p', 'zm-voice__status');
    status.setAttribute('aria-live', 'polite');

    wrap.append(button, panel, status);
    Object.assign(ui, { voiceButton: button, voicePanel: panel, voiceMeter: meter, voiceSensitivity: options, voiceStatus: status, voicePause: pause });
    return { wrap, button };
  }

  /* ----------------------------------------------------------- keyboard */

  function handleKeydown(event) {
    if (!ui || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }
    const target = event.target;
    const tag = target && target.tagName ? target.tagName.toLowerCase() : '';
    if (['input', 'textarea', 'select'].includes(tag) || (target && target.isContentEditable)) {
      return;
    }
    // Başka bir panel (ayarlar vb.) açıksa karışma.
    const overlay = document.querySelector('.settings-overlay:not([hidden])');
    if (overlay) {
      return;
    }
    const key = event.key;
    const onButton = tag === 'button' || tag === 'summary' || tag === 'a';
    const isCountKey = ((key === ' ' || key === 'Enter') && !onButton) || key === '+';
    const isUndoKey = key === '-' || (key === 'Backspace' && !onButton);
    if (!isCountKey && !isUndoKey) {
      return;
    }
    event.preventDefault();
    // Tuşu basılı tutmak sayımı hızla artırmasın.
    if (event.repeat) {
      return;
    }
    if (isCountKey) {
      increment();
    } else {
      undo();
    }
  }

  function handleVisibility() {
    if (document.visibilityState !== 'visible' && voice.active) {
      stopVoice();
    }
    syncWakeLock();
    if (document.visibilityState === 'visible') {
      updateStats();
    }
  }

  /* ------------------------------------------------------------- render */

  function supportsVibration() {
    return typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
  }

  function buildToggle(name, icon, labelKey) {
    const button = el('button', 'zm-toggle');
    button.type = 'button';
    button.dataset.setting = name;
    const iconSpan = el('span', 'zm-toggle__icon', icon);
    iconSpan.setAttribute('aria-hidden', 'true');
    button.append(iconSpan, el('span', 'zm-toggle__label', t(labelKey)));
    button.addEventListener('click', () => toggleSetting(name));
    return button;
  }

  function buildHero() {
    const hero = el('article', 'card zm-hero');
    hero.setAttribute('aria-labelledby', 'zm-title');

    const header = el('header', 'zm-hero__header');
    const title = el('h2', 'zm-hero__title', t('title'));
    title.id = 'zm-title';
    const steps = el('ol', 'zm-steps');
    steps.setAttribute('aria-hidden', 'true');
    header.append(title, steps);

    const arabic = el('p', 'zm-arabic');
    arabic.setAttribute('lang', 'ar');
    arabic.setAttribute('dir', 'rtl');
    const label = el('p', 'zm-label');

    const padWrap = el('div', 'zm-pad-wrap');
    const pad = el('button', 'zm-pad');
    pad.type = 'button';
    const ringNs = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ringNs, 'svg');
    svg.setAttribute('class', 'zm-ring');
    svg.setAttribute('viewBox', '0 0 120 120');
    svg.setAttribute('aria-hidden', 'true');
    const track = document.createElementNS(ringNs, 'circle');
    track.setAttribute('class', 'zm-ring__track');
    const bar = document.createElementNS(ringNs, 'circle');
    bar.setAttribute('class', 'zm-ring__bar');
    [track, bar].forEach((circle) => {
      circle.setAttribute('cx', '60');
      circle.setAttribute('cy', '60');
      circle.setAttribute('r', '54');
    });
    svg.append(track, bar);
    const center = el('span', 'zm-pad__center');
    center.setAttribute('aria-hidden', 'true');
    const count = el('span', 'zm-pad__count', '0');
    const target = el('span', 'zm-pad__target');
    const tapHint = el('span', 'zm-pad__hint', t('padLabel'));
    center.append(count, target, tapHint);
    pad.append(svg, center);
    pad.addEventListener('click', increment);
    padWrap.append(pad);

    const meta = el('div', 'zm-meta');
    const round = el('span', 'zm-chip zm-chip--round');
    const total = el('span', 'zm-chip');
    const next = el('span', 'zm-chip zm-chip--next');
    meta.append(round, total, next);

    const finished = el('div', 'zm-finished');
    finished.hidden = true;
    const finishedText = el('p', 'zm-finished__text', t('sequenceDone'));
    const restart = el('button', 'button-pill zm-finished__restart', t('restart'));
    restart.type = 'button';
    restart.addEventListener('click', restartSequence);
    finished.append(finishedText, restart);

    const controls = el('div', 'zm-controls');
    const undoButton = el('button', 'zm-control');
    undoButton.type = 'button';
    undoButton.innerHTML = '<span aria-hidden="true">↶</span>';
    undoButton.append(el('span', '', t('undo')));
    undoButton.addEventListener('click', undo);
    const resetButton = el('button', 'zm-control zm-control--reset');
    resetButton.type = 'button';
    resetButton.innerHTML = '<span aria-hidden="true">⟲</span>';
    const resetLabel = el('span', '', t('reset'));
    resetLabel.dataset.label = 'true';
    resetButton.append(resetLabel);
    resetButton.addEventListener('click', requestReset);
    controls.append(undoButton, resetButton);

    const toggles = el('div', 'zm-toggles');
    // iPhone gibi titreşim desteği olmayan cihazlarda bu düğme gösterilmez.
    if (supportsVibration()) {
      toggles.append(buildToggle('haptic', '📳', 'haptic'));
    }
    toggles.append(buildToggle('sound', '🔊', 'sound'));
    if (supportsWakeLock()) {
      toggles.append(buildToggle('keepAwake', '☀️', 'keepAwake'));
    }

    const hint = el('p', 'zm-hint muted', t('hint'));
    const live = el('p', 'sr-only');
    live.setAttribute('aria-live', 'polite');

    const voiceBlock = buildVoice();

    hero.append(header, arabic, label, padWrap, meta, finished, controls, voiceBlock.wrap, toggles, hint, live);

    Object.assign(ui, {
      hero,
      steps,
      arabic,
      label,
      pad,
      bar,
      count,
      target,
      tapHint,
      round,
      total,
      next,
      finished,
      undoButton,
      resetButton,
      toggles,
      live,
    });
    return hero;
  }

  function buildStats() {
    const card = el('article', 'card zm-stats');
    const title = el('h3', 'zm-section-title', t('statsTitle'));
    const grid = el('div', 'zm-stats__grid');
    const makeStat = (labelKey) => {
      const box = el('div', 'zm-stat');
      const value = el('strong', 'zm-stat__value', '0');
      box.append(value, el('span', 'zm-stat__label', t(labelKey)));
      grid.append(box);
      return value;
    };
    ui.statToday = makeStat('today');
    ui.statStreak = makeStat('streak');
    ui.statLifetime = makeStat('lifetime');

    const chartTitle = el('p', 'zm-chart__title muted', t('last7'));
    const chart = el('div', 'zm-chart');
    chart.setAttribute('role', 'img');
    ui.chart = chart;
    card.append(title, grid, chartTitle, chart);
    return card;
  }

  function buildPresets() {
    const card = el('article', 'card zm-presets');
    card.append(el('h3', 'zm-section-title', t('presetsTitle')), el('p', 'muted zm-presets__hint', t('presetsHint')));
    const list = el('ul', 'zm-preset-list');
    list.addEventListener('click', (event) => {
      const removeButton = event.target.closest('[data-zm-remove]');
      if (removeButton) {
        removeCustom(removeButton.dataset.zmRemove);
        return;
      }
      const item = event.target.closest('[data-zm-preset]');
      if (item) {
        selectPreset(item.dataset.zmPreset);
      }
    });
    ui.presetList = list;

    const details = el('details', 'zm-add');
    const summary = el('summary', 'zm-add__summary', `＋ ${t('addTitle')}`);
    const form = el('form', 'zm-add__form');
    form.noValidate = true;
    form.innerHTML = `
      <label class="zm-field">
        <span class="zm-field__label"></span>
        <input name="zm-name" type="text" maxlength="80" autocomplete="off" required>
      </label>
      <label class="zm-field">
        <span class="zm-field__label"></span>
        <input name="zm-arabic" type="text" maxlength="200" dir="rtl" lang="ar" autocomplete="off">
      </label>
      <label class="zm-field zm-field--short">
        <span class="zm-field__label"></span>
        <input name="zm-target" type="number" min="0" max="${MAX_TARGET}" step="1" value="33" inputmode="numeric">
      </label>
      <p class="zm-form-message" data-zm-form-message hidden></p>
      <div class="zm-add__actions">
        <button type="submit" class="button-pill"></button>
        <button type="button" class="button-pill secondary" data-zm-cancel></button>
      </div>`;
    const labels = form.querySelectorAll('.zm-field__label');
    labels[0].textContent = t('addName');
    labels[1].textContent = t('addArabic');
    labels[2].textContent = t('addTarget');
    form.querySelector('[name="zm-name"]').placeholder = t('addNamePlaceholder');
    form.querySelector('[type="submit"]').textContent = t('addSave');
    const cancel = form.querySelector('[data-zm-cancel]');
    cancel.textContent = t('addCancel');
    cancel.addEventListener('click', () => {
      form.reset();
      form.querySelector('[data-zm-form-message]').hidden = true;
      details.open = false;
    });
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      addCustom(form);
    });
    details.append(summary, form);

    card.append(list, details);
    return card;
  }

  function renderPresetList() {
    if (!ui || !ui.presetList) {
      return;
    }
    const list = ui.presetList;
    list.textContent = '';
    getAllPresets(ui.data).forEach((preset) => {
      const session = ui.data.sessions[preset.id];
      const view = computeView(preset, session || { count: 0, step: 0, completions: 0 });
      const isActive = preset.id === ui.data.activeId;

      const item = el('li', `zm-preset${isActive ? ' is-active' : ''}`);
      const button = el('button', 'zm-preset__main');
      button.type = 'button';
      button.dataset.zmPreset = preset.id;
      button.setAttribute('aria-pressed', isActive ? 'true' : 'false');

      const text = el('span', 'zm-preset__text');
      text.append(el('span', 'zm-preset__label', pickLabel(preset.label)));
      const arabicText = isSequence(preset)
        ? preset.steps.map((step) => step.arabic).join(' · ')
        : preset.arabic;
      if (arabicText) {
        const arabic = el('span', 'zm-preset__arabic', arabicText);
        arabic.setAttribute('lang', 'ar');
        arabic.setAttribute('dir', 'rtl');
        text.append(arabic);
      }

      const side = el('span', 'zm-preset__side');
      let badge;
      if (isSequence(preset)) {
        badge = t('sequenceBadge');
      } else if (preset.target > 0) {
        badge = t('targetBadge', { n: formatNumber(preset.target) });
      } else {
        badge = t('free');
      }
      side.append(el('span', 'zm-badge', badge));
      if (session && (session.count > 0 || session.step > 0)) {
        const progressText = view.sequence
          ? `${view.stepIndex + 1}/${view.steps.length} · ${formatNumber(view.display)}`
          : formatNumber(view.total);
        side.append(el('span', 'zm-preset__progress', progressText));
      }
      if (preset.custom) {
        side.append(el('span', 'zm-badge zm-badge--custom', t('custom')));
      }

      button.append(text, side);
      item.append(button);

      if (preset.custom) {
        const remove = el('button', 'zm-preset__remove');
        remove.type = 'button';
        remove.dataset.zmRemove = preset.id;
        remove.setAttribute('aria-label', `${t('remove')}: ${preset.label}`);
        remove.textContent = '✕';
        item.append(remove);
      }
      list.append(item);
    });
  }

  function updateToggles() {
    if (!ui) {
      return;
    }
    ui.toggles.querySelectorAll('[data-setting]').forEach((button) => {
      const on = Boolean(ui.data.settings[button.dataset.setting]);
      button.classList.toggle('is-on', on);
      button.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function computeStreak(history) {
    let streak = 0;
    const cursor = new Date();
    cursor.setHours(12, 0, 0, 0);
    // Bugün henüz sayım yoksa seri dünden itibaren hesaplanır.
    if (!(history[toDateKey(cursor)] > 0)) {
      cursor.setDate(cursor.getDate() - 1);
    }
    while (history[toDateKey(cursor)] > 0) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    }
    return streak;
  }

  function updateStats() {
    if (!ui || !ui.chart) {
      return;
    }
    const history = ui.data.history;
    ui.statToday.textContent = formatNumber(history[todayKey()] || 0);
    ui.statLifetime.textContent = formatNumber(ui.data.lifetime);
    ui.statStreak.textContent = t('streakDays', { n: formatNumber(computeStreak(history)) });

    const days = [];
    const cursor = new Date();
    cursor.setHours(12, 0, 0, 0);
    cursor.setDate(cursor.getDate() - 6);
    for (let i = 0; i < 7; i += 1) {
      const key = toDateKey(cursor);
      days.push({ key, day: cursor.getDay(), value: history[key] || 0, isToday: i === 6 });
      cursor.setDate(cursor.getDate() + 1);
    }
    const max = Math.max(1, ...days.map((entry) => entry.value));
    const weekdays = t('weekdays');
    ui.chart.textContent = '';
    days.forEach((entry) => {
      const column = el('div', `zm-chart__col${entry.isToday ? ' is-today' : ''}`);
      const barWrap = el('div', 'zm-chart__bar-wrap');
      const bar = el('div', 'zm-chart__bar');
      bar.style.setProperty('--zm-bar', String(entry.value / max));
      bar.title = `${entry.key}: ${formatNumber(entry.value)}`;
      barWrap.append(bar);
      column.append(
        el('span', 'zm-chart__value', entry.value ? formatNumber(entry.value) : ''),
        barWrap,
        el('span', 'zm-chart__day', weekdays[entry.day]),
      );
      ui.chart.append(column);
    });
    ui.chart.setAttribute(
      'aria-label',
      `${t('last7')}: ${days.map((entry) => `${weekdays[entry.day]} ${formatNumber(entry.value)}`).join(', ')}`,
    );
  }

  function update() {
    if (!ui) {
      return;
    }
    const preset = findPreset(ui.data, ui.data.activeId);
    const session = getSession(ui.data, preset);
    const view = computeView(preset, session);
    const stepLabel = pickLabel(view.step.label);

    // Adım noktaları (yalnızca sıralı tesbihte)
    ui.steps.textContent = '';
    ui.steps.hidden = !view.sequence;
    if (view.sequence) {
      view.steps.forEach((step, index) => {
        const dot = el('li', 'zm-steps__dot');
        if (index < view.stepIndex || (index === view.stepIndex && view.stepDone)) {
          dot.classList.add('is-done');
        } else if (index === view.stepIndex) {
          dot.classList.add('is-current');
        }
        dot.textContent = pickLabel(step.label);
        ui.steps.append(dot);
      });
    }

    ui.arabic.textContent = view.step.arabic || '';
    ui.arabic.hidden = !view.step.arabic;
    ui.label.textContent = view.sequence
      ? `${stepLabel} · ${t('step', { current: view.stepIndex + 1, total: view.steps.length })}`
      : stepLabel;

    ui.count.textContent = formatNumber(view.display);
    ui.target.textContent = view.target > 0 ? `/ ${formatNumber(view.target)}` : '∞';
    ui.tapHint.hidden = view.total > 0;

    const circumference = 2 * Math.PI * 54;
    ui.bar.style.strokeDasharray = `${circumference}`;
    ui.bar.style.strokeDashoffset = `${circumference * (1 - view.progress)}`;
    ui.pad.classList.toggle('is-free', view.target === 0);
    ui.pad.classList.toggle('is-complete', view.stepDone);
    ui.pad.classList.toggle('is-finished', view.finished);
    ui.pad.setAttribute(
      'aria-label',
      view.target > 0
        ? t('padAria', { label: stepLabel, count: view.display, target: view.target })
        : t('padAriaFree', { label: stepLabel, count: view.display }),
    );
    ui.pad.setAttribute('aria-disabled', view.finished ? 'true' : 'false');

    ui.round.hidden = view.sequence || view.target === 0;
    ui.round.textContent = t('round', { n: formatNumber(view.rounds + (view.stepDone ? 0 : 1)) });
    ui.total.hidden = view.sequence || view.target === 0 || view.total <= view.target;
    ui.total.textContent = t('total', { n: formatNumber(view.total) });
    ui.next.hidden = !(view.sequence && view.stepDone && view.nextStep);
    ui.next.textContent = view.nextStep ? t('next', { label: pickLabel(view.nextStep.label) }) : '';

    ui.finished.hidden = !view.finished;
    ui.undoButton.disabled = session.count === 0 && session.step === 0;
    ui.resetButton.disabled = session.count === 0 && session.step === 0;

    updateStats();
    updatePresetProgress(preset, session, view);
  }

  function updatePresetProgress(preset, session, view) {
    if (!ui || !ui.presetList) {
      return;
    }
    const button = ui.presetList.querySelector(`[data-zm-preset="${CSS.escape(preset.id)}"]`);
    if (!button) {
      return;
    }
    const side = button.querySelector('.zm-preset__side');
    let progress = side.querySelector('.zm-preset__progress');
    const hasProgress = session.count > 0 || session.step > 0;
    if (!hasProgress) {
      if (progress) {
        progress.remove();
      }
      return;
    }
    if (!progress) {
      progress = el('span', 'zm-preset__progress');
      side.insertBefore(progress, side.querySelector('.zm-badge--custom'));
    }
    progress.textContent = view.sequence
      ? `${view.stepIndex + 1}/${view.steps.length} · ${formatNumber(view.display)}`
      : formatNumber(view.total);
  }

  /* --------------------------------------------------------- public API */

  function render(container) {
    destroy();
    if (!container) {
      return;
    }
    ui = { data: loadData(), container };
    if (!getAllPresets(ui.data).some((preset) => preset.id === ui.data.activeId)) {
      ui.data.activeId = DEFAULT_PRESET_ID;
    }

    const root = el('div', 'zm');
    root.append(buildHero(), buildStats(), buildPresets());
    container.textContent = '';
    container.append(root);
    ui.root = root;

    renderPresetList();
    updateToggles();
    updateVoiceUI();
    update();

    document.addEventListener('keydown', handleKeydown);
    document.addEventListener('visibilitychange', handleVisibility);
    syncWakeLock();

    // Ana sayfadaki "Sesli Zikirmatik" kartından gelindiyse dinlemeyi başlat
    // (aynı dokunuş içinde olduğu için mikrofon izni sorulabilir).
    if (pendingVoiceStart) {
      pendingVoiceStart = false;
      startVoice();
      if (ui.voiceButton && typeof ui.voiceButton.scrollIntoView === 'function') {
        ui.voiceButton.scrollIntoView({ block: 'center' });
      }
    }

    // Klavyeyle hemen sayılabilsin diye odağı sayaç düğmesine taşı.
    try {
      ui.pad.focus({ preventScroll: true });
    } catch (error) {
      /* eski tarayıcılar */
    }
  }

  function destroy() {
    if (voice.active || voice.stream) {
      stopVoice();
    }
    document.removeEventListener('keydown', handleKeydown);
    document.removeEventListener('visibilitychange', handleVisibility);
    clearTimeout(resetTimer);
    clearTimeout(announceTimer);
    resetTimer = null;
    if (wakeLock) {
      const lock = wakeLock;
      wakeLock = null;
      lock.release().catch(() => {});
    }
    ui = null;
  }

  function getTodayTotal() {
    const data = ui ? ui.data : loadData();
    return data.history[todayKey()] || 0;
  }

  global.Zikirmatik = {
    render,
    destroy,
    getTodayTotal,
    supportsVoice: supportsMicrophone,
    requestVoiceStart() {
      pendingVoiceStart = true;
    },
    // Testler için
    _internal: {
      computeView, computeStreak, loadData, createUtteranceDetector, VOICE_PROFILES, PRESETS, STORAGE_KEY,
      makeFingerprint, fingerprintDistance, fingerprintThreshold, matchesFingerprint,
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);
