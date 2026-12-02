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
      voiceListening: 'Zikre başlayın. İlk 2-3 zikirde zikriniz tanınır, sonra o zikirler de sayıya eklenir.',
      voiceCounting: 'Sayılıyor. Biriyle konuşacaksanız Duraklat’a basabilirsiniz.',
      voiceSensitivity: 'Hassasiyet',
      voiceLow: 'Düşük',
      voiceMedium: 'Orta',
      voiceHigh: 'Yüksek',
      voiceHelp: 'İlk 2-3 tekrardan zikriniz tanınır. Sonra yavaş da okusanız hızlı da, ara verseniz de sayılır; zikre benzemeyen konuşmalar sayılmaz. Başka bir zikre geçince yeniden tanınır. Ses telefondan dışarı çıkmaz; ekran açık kalmalı.',
      voiceDenied: 'Mikrofon izni verilmedi. Tarayıcı ayarlarından mikrofon iznini açıp tekrar deneyin.',
      voiceUnsupported: 'Bu tarayıcı mikrofonu desteklemiyor.',
      voiceError: 'Mikrofon başlatılamadı.',
      voiceLevel: 'Ses seviyesi',
      voicePause: 'Duraklat',
      voiceBeta: 'Deneme',
      voiceStateListening: 'Dinliyorum',
      voiceStateAnalyzing: 'Zikriniz tanınıyor',
      voiceStateCounting: 'Sayılıyor',
      voiceStatePaused: 'Duraklatıldı',
      voiceFound: 'Zikriniz tanındı · ilk {n} zikir eklendi',
      voiceInfoLabel: 'Hassasiyet nedir?',
      voiceInfoIntro: 'Hassasiyet, sesin ne kadar alçak olabileceğini ve bir sesin zikre ne kadar benzemesi gerektiğini belirler.',
      voiceInfoLow: 'Düşük: Gürültülü ortamlar için ya da konuşmaları sayıyorsa. Zikre daha çok benzeyen sesleri sayar.',
      voiceInfoMedium: 'Orta: Çoğu durumda yeterli.',
      voiceInfoHigh: 'Yüksek: Alçak sesle okuyorsanız ya da zikirleri atlıyorsa. Daha esnektir; konuşmayı sayma ihtimali artar.',
      voiceInfoNote: 'Zikriniz ilk tekrarlardan bir şablon olarak öğrenilir; her yeni ses bu şablonla, okuma hızınıza göre esnetilerek karşılaştırılır.',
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
      voiceListening: 'Start reciting. Your dhikr is recognised within the first 2-3 repetitions, and those are added too.',
      voiceCounting: 'Counting. Tap Pause if you need to talk to someone.',
      voiceSensitivity: 'Sensitivity',
      voiceLow: 'Low',
      voiceMedium: 'Medium',
      voiceHigh: 'High',
      voiceHelp: 'Your dhikr is recognised from the first 2-3 repetitions. After that it counts whether you recite slowly, quickly or with pauses; talk that does not sound like the dhikr is not counted. Switching to another dhikr is recognised again. Audio never leaves the phone; keep the screen on.',
      voiceDenied: 'Microphone permission was not granted. Allow the microphone in the browser settings and try again.',
      voiceUnsupported: 'This browser does not support the microphone.',
      voiceError: 'The microphone could not be started.',
      voiceLevel: 'Sound level',
      voicePause: 'Pause',
      voiceBeta: 'Beta',
      voiceStateListening: 'Listening',
      voiceStateAnalyzing: 'Recognising your dhikr',
      voiceStateCounting: 'Counting',
      voiceStatePaused: 'Paused',
      voiceFound: 'Dhikr recognised · first {n} added',
      voiceInfoLabel: 'What is sensitivity?',
      voiceInfoIntro: 'Sensitivity sets how quiet the voice may be and how closely a sound must resemble the dhikr.',
      voiceInfoLow: 'Low: for noisy rooms or if talking is counted. Only sounds very close to the dhikr count.',
      voiceInfoMedium: 'Medium: fine for most cases.',
      voiceInfoHigh: 'High: for soft recitation or if dhikr are missed. More flexible; more likely to count talking.',
      voiceInfoNote: 'Your dhikr is learned as a template from the first repetitions; every new sound is compared with it, stretched to your pace.',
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

  /* Sesle sayma: zikrin tekrar ritmini yakalar.
     Aynı zikir tekrar tekrar söylendiğinde sesin tınısı ve hece düzeni her
     tekrarda aynı şekilde döner; bu "ritim" sohbette yoktur. Her 20 ms'de
     16 frekans bandından bir kare alınır, son 4 saniyenin kareleri kendisiyle
     kaydırılarak karşılaştırılır (otokorelasyon). Güçlü bir tekrar bulunursa
     tekrar süresi zikrin süresidir ve okuma süresi buna bölünerek sayılır.
     Öğrenme adımı gerekmez; ses telefondan dışarı çıkmaz. */
  const VOICE_PROFILES = {
    low: { voicedRatio: 4, startStrength: 0.55, matchRatio: 1.15, matchMargin: 0.45 },
    medium: { voicedRatio: 3, startStrength: 0.5, matchRatio: 1.25, matchMargin: 0.6 },
    high: { voicedRatio: 2.5, startStrength: 0.45, matchRatio: 1.35, matchMargin: 0.8 },
  };

  const FRAME_MS = 20;
  const SPEECH_END_MS = 900; // bu kadar sessizlik bir okumayı bitirir
  const MIN_LEVEL = 0.003;
  const FP_BANDS = 16;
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

  /* Şablonla sayma.
     1) Sesli kareler (sessizlikler atılarak) 40 ms'lik adımlarla bir akışa
        dizilir; böylece duraklamalar ve nefes araları karşılaştırmayı bozmaz.
     2) Başlangıçta zikir tekrarının ritmi aranır (otokorelasyon). Bulununca
        son iki tekrar zikrin "şablonu" olur ve o ana kadar okunanlar sayılır.
     3) Sonra akışın her yeni parçası şablonla DTW ile karşılaştırılır: DTW
        hızı esnettiği için yavaş ya da hızlı okunan zikir de eşleşir. Eşleşen
        parça sayılır ve şablonu günceller; eşleşmeyen parça (konuşma) atlanır.
     4) Konuşmadan sonra tek bir eşleşmeye güvenilmez, art arda iki eşleşme
        beklenir. Uzun süre eşleşme olmazsa (başka zikre geçilmiş olabilir)
        ritim yeniden aranır. */
  const STEP_LAG_MIN = 12; // 0,48 sn (40 ms adım)
  const STEP_LAG_MAX = 62; // 2,5 sn
  const BOOT_WINDOW = 100; // 4 sn sesli konuşma
  const STREAM_KEEP = 400;

  function averageFrames(a, b) {
    const out = new Array(FP_BANDS);
    for (let k = 0; k < FP_BANDS; k += 1) {
      out[k] = (a[k] + b[k]) / 2;
    }
    return out;
  }

  /** Akıştaki en güçlü tekrar: { strength (0-1), lag (adım) }. İki katı süreyi seçmemek için ilk güçlü tepe alınır. */
  function findStreamRepetition(seq) {
    const n = seq.length;
    if (n < STEP_LAG_MIN * 2.1) {
      return { strength: 0, lag: null };
    }
    const mean = new Array(FP_BANDS).fill(0);
    seq.forEach((row) => {
      for (let k = 0; k < FP_BANDS; k += 1) {
        mean[k] += row[k] / n;
      }
    });
    const centered = seq.map((row) => row.map((value, k) => value - mean[k]));
    const scores = new Map();
    const maxLag = Math.min(STEP_LAG_MAX, Math.floor(n / 2.1));
    for (let lag = STEP_LAG_MIN; lag < maxLag; lag += 1) {
      let dot = 0;
      let normA = 0;
      let normB = 0;
      for (let i = 0; i + lag < n; i += 1) {
        const x = centered[i];
        const y = centered[i + lag];
        for (let k = 0; k < FP_BANDS; k += 1) {
          dot += x[k] * y[k];
          normA += x[k] * x[k];
          normB += y[k] * y[k];
        }
      }
      if (normA > 0 && normB > 0) {
        scores.set(lag, dot / Math.sqrt(normA * normB));
      }
    }
    if (!scores.size) {
      return { strength: 0, lag: null };
    }
    let best = -1;
    let bestLag = null;
    scores.forEach((score, lag) => {
      if (score > best) {
        best = score;
        bestLag = lag;
      }
    });
    const lags = Array.from(scores.keys()).sort((x, y) => x - y);
    for (const lag of lags) {
      const score = scores.get(lag);
      const prev = scores.has(lag - 1) ? scores.get(lag - 1) : -1;
      const next = scores.has(lag + 1) ? scores.get(lag + 1) : -1;
      if (score >= 0.85 * best && score >= prev && score >= next) {
        return { strength: best, lag };
      }
    }
    return { strength: best, lag: bestLag };
  }

  /**
   * Konuşmada hece hece tını değişir; sabit bir bip ya da uğultu tekrar etse
   * de değişmez. Ritim aramasına yalnız tınısı değişen sesler alınır.
   */
  function hasSpeechVariety(seq) {
    if (!seq.length) {
      return false;
    }
    let total = 0;
    for (let k = 0; k < FP_BANDS; k += 1) {
      let mean = 0;
      seq.forEach((row) => {
        mean += row[k] / seq.length;
      });
      let variance = 0;
      seq.forEach((row) => {
        variance += (row[k] - mean) ** 2 / seq.length;
      });
      total += variance;
    }
    return total / FP_BANDS >= 6;
  }

  /**
   * Alt dizi DTW: şablonun, parçanın başından başlayan her bitişe göre
   * ortalama uzaklığı (yol uzunluğuna bölünmüş). Başlangıç 3 adım esnek.
   */
  function dtwCosts(template, segment, mean) {
    const rows = template.length;
    const cols = segment.length;
    const cost = (a, b) => {
      let sum = 0;
      for (let k = 0; k < FP_BANDS; k += 1) {
        const d = (a[k] - mean[k]) - (b[k] - mean[k]);
        sum += d * d;
      }
      return Math.sqrt(sum / FP_BANDS);
    };
    let prevD = new Array(cols).fill(Infinity);
    let prevL = new Array(cols).fill(1);
    for (let j = 0; j < cols; j += 1) {
      if (j < 3) {
        prevD[j] = cost(template[0], segment[j]);
        prevL[j] = 1;
      }
    }
    for (let i = 1; i < rows; i += 1) {
      const curD = new Array(cols).fill(Infinity);
      const curL = new Array(cols).fill(1);
      for (let j = 0; j < cols; j += 1) {
        let bestD = prevD[j];
        let bestL = prevL[j];
        let bestAvg = bestD / bestL;
        if (j > 0) {
          const diagAvg = prevD[j - 1] / prevL[j - 1];
          if (diagAvg < bestAvg) {
            bestD = prevD[j - 1];
            bestL = prevL[j - 1];
            bestAvg = diagAvg;
          }
          const leftAvg = curD[j - 1] / curL[j - 1];
          if (leftAvg < bestAvg) {
            bestD = curD[j - 1];
            bestL = curL[j - 1];
            bestAvg = leftAvg;
          }
        }
        curD[j] = bestD + cost(template[i], segment[j]);
        curL[j] = bestL + 1;
      }
      prevD = curD;
      prevL = curL;
    }
    return prevD.map((d, j) => d / prevL[j]);
  }

  /**
   * Zikir sayacı: process(level, features, timeMs) yeni eklenecek zikir
   * sayısını döner. Saf fonksiyon: testlerde yapay karelerle denenir.
   */
  function createRhythmCounter(profileName, options = {}) {
    const profile = VOICE_PROFILES[profileName] || VOICE_PROFILES.medium;
    const onEvent = typeof options.onEvent === 'function' ? options.onEvent : null;
    const levels = [];
    let noise = MIN_LEVEL / profile.voicedRatio;
    let speechLevel = 0;
    let frameIndex = 0;
    let half = null; // 40 ms adımın ilk yarısı
    let stream = []; // sesli adımlar
    let offset = 0; // stream[0]'ın mutlak sırası
    let state = 'boot';
    let bootFrom = 0; // ritim aramasının başladığı mutlak sıra
    let lastVoicedMs = -Infinity;
    let speaking = false;
    let templates = [];
    let period = 0;
    let mean = null;
    let limit = 0;
    let cursor = 0;
    let misses = 0;
    let pending = 0;
    let lostFrom = 0;

    const at = (index) => stream[index - offset];
    const slice = (from, to) => stream.slice(from - offset, to - offset);
    const streamEnd = () => offset + stream.length;

    function restartBoot() {
      state = 'boot';
      bootFrom = streamEnd();
      templates = [];
      misses = 0;
      pending = 0;
    }

    function tryBoot() {
      const from = Math.max(bootFrom, streamEnd() - BOOT_WINDOW);
      const seq = slice(from, streamEnd());
      const { strength, lag } = findStreamRepetition(seq);
      if (!lag || strength < profile.startStrength || !hasSpeechVariety(seq)) {
        return 0;
      }
      period = lag;
      mean = new Array(FP_BANDS).fill(0);
      seq.forEach((row) => {
        for (let k = 0; k < FP_BANDS; k += 1) {
          mean[k] += row[k] / seq.length;
        }
      });
      const end = streamEnd();
      templates = [slice(end - lag, end), slice(end - 2 * lag, end - lag)];
      const base = dtwCosts(templates[0], templates[1], mean).at(-1);
      // Kabul sınırı: iki tekrarın birbirine uzaklığının biraz üstü.
      limit = Math.max(base * profile.matchRatio, base + profile.matchMargin);
      state = 'track';
      misses = 0;
      pending = 0;
      const added = Math.max(1, Math.round(seq.length / lag));
      if (globalThis.__ZM_TRACE) {
        globalThis.__ZM_TRACE.push(['boot', from, end, lag, added, Math.round(limit * 100) / 100]);
      }
      // Sayılan zikirlerin bittiği yer: yarım kalan zikir bir sonraki parçaya kalır,
      // yuvarlanarak sayıldıysa o zikrin sonundan devam edilir.
      cursor = from + added * lag;
      if (onEvent) {
        onEvent('rhythm', { strength, periodMs: lag * FRAME_MS * 2 });
      }
      return added;
    }

    // Şablona en iyi uyan bitişi bul: { distance, length } (adım cinsinden).
    function bestMatch(segment, allowShort) {
      let best = null;
      const minLen = Math.max(4, Math.floor(period * 0.6));
      templates.forEach((template) => {
        const costs = dtwCosts(template, segment, mean);
        const from = allowShort ? Math.min(minLen, costs.length) - 1 : minLen - 1;
        for (let j = Math.max(0, from); j < costs.length; j += 1) {
          // Tempo esnekliği: %30 yavaş ya da hızlı okuma serbest; daha fazlası
          // (bir buçuk zikri tek zikir saymak gibi) cezalandırılır.
          const stretch = Math.abs(Math.log((j + 1) / template.length));
          const distance = costs[j] + Math.max(0, stretch - 0.26) * 3;
          if (!best || distance < best.distance) {
            best = { distance, length: j + 1 };
          }
        }
      });
      return best;
    }

    function track(final) {
      let added = 0;
      for (;;) {
        const available = streamEnd() - cursor;
        const window = Math.ceil(period * 1.6);
        if (available < window && !(final && available >= Math.floor(period * 0.6))) {
          break;
        }
        const segment = slice(cursor, cursor + Math.min(window, available));
        const match = bestMatch(segment, final);
        if (!match) {
          break;
        }
        if (globalThis.__ZM_TRACE) {
          globalThis.__ZM_TRACE.push([cursor, Math.round(match.distance * 100) / 100, Math.round(limit * 100) / 100, match.length, period, final ? 'F' : '']);
        }
        // Okumanın son zikri çoğu zaman yarım kalır ya da uzar: biraz daha esnek ol.
        if (match.distance <= (final ? limit * 1.2 : limit)) {
          if (misses >= 3 && pending === 0 && !final) {
            // Konuşmadan sonra: tek eşleşmeye güvenme, bir sonrakini bekle.
            pending = 1;
          } else {
            added += 1 + pending;
            pending = 0;
            misses = 0;
            // Şablon sabit kalır (ilk iki tekrar); güncellemek zamanla kaymaya,
            // bir buçuk ya da yarım zikre kilitlenmeye yol açıyordu.
            period = Math.round(period * 0.8 + match.length * 0.2);
          }
          cursor += match.length;
        } else {
          pending = 0;
          misses += 1;
          cursor += Math.max(2, Math.round(period * 0.2));
          if (misses === 3) {
            lostFrom = cursor;
            if (onEvent) {
              onEvent('talk', {});
            }
          }
        }
        if (final && streamEnd() - cursor < Math.floor(period * 0.6)) {
          break;
        }
      }
      return added;
    }

    function finishSpeech() {
      speaking = false;
      half = null;
      if (state !== 'track') {
        return 0;
      }
      const added = track(true);
      cursor = streamEnd();
      return added;
    }

    return {
      get listening() {
        return state === 'track' && misses < 3;
      },
      get recognised() {
        return state === 'track';
      },
      get speaking() {
        return speaking;
      },
      get period() {
        return state === 'track' ? period * FRAME_MS * 2 : null;
      },
      threshold() {
        return Math.max(MIN_LEVEL, Math.min(noise * profile.voicedRatio, speechLevel * 0.25));
      },
      flush() {
        return speaking ? finishSpeech() : 0;
      },
      process(level, features, timeMs) {
        frameIndex += 1;
        levels.push(level);
        if (levels.length > 250) {
          levels.shift();
        }
        // Ortam gürültüsü: son 5 saniyenin en sessiz %10'u; uzun okumada eşik
        // okuma sesinin (en yüksek %5) dörtte birini geçmez.
        if (frameIndex % 5 === 0 || levels.length < 10) {
          const sorted = levels.slice().sort((x, y) => x - y);
          noise = sorted[Math.floor(sorted.length * 0.1)];
          speechLevel = sorted[Math.floor(sorted.length * 0.95)];
        }
        const voiced = level >= this.threshold();
        if (!voiced) {
          if (speaking && timeMs - lastVoicedMs > SPEECH_END_MS) {
            return finishSpeech();
          }
          return 0;
        }
        lastVoicedMs = timeMs;
        speaking = true;
        if (!half) {
          half = features;
          return 0;
        }
        stream.push(averageFrames(half, features));
        half = null;
        if (stream.length > STREAM_KEEP) {
          const drop = stream.length - STREAM_KEEP;
          stream = stream.slice(drop);
          offset += drop;
          cursor = Math.max(cursor, offset);
          bootFrom = Math.max(bootFrom, offset);
        }
        if (state === 'boot') {
          return streamEnd() % 3 === 0 ? tryBoot() : 0;
        }
        // Şablon kayboldu (konuşma ya da başka zikir): şablonla aramaya devam
        // ederken yeni bir ritim de ara; şablona benzemeyen güçlü bir ritim
        // bulunursa başka zikre geçilmiştir, yeni şablonla başla.
        if (misses >= 3 && streamEnd() % 3 === 0 && streamEnd() - lostFrom >= STEP_LAG_MIN * 2.1) {
          const from = Math.max(lostFrom, streamEnd() - BOOT_WINDOW);
          const { strength, lag } = findStreamRepetition(slice(from, streamEnd()));
          if (lag && strength >= profile.startStrength) {
            const candidate = slice(streamEnd() - lag, streamEnd());
            const distance = Math.min(...templates.map((template) => dtwCosts(template, candidate, mean).at(-1)));
            if (distance > limit) {
              bootFrom = from;
              state = 'boot';
              return tryBoot();
            }
          }
        }
        return track(false);
      },
    };
  }

  const voice = {
    active: false,
    starting: false,
    paused: false,
    stream: null,
    context: null,
    analyser: null,
    timer: null,
    counter: null,
    buffer: null,
    spectrum: null,
    edges: null,
    statusTimer: null,
    state: null,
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
      settings: { haptic: true, sound: false, keepAwake: false, voiceSensitivity: 'medium' },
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

  /** Pencere ~64 ms olacak şekilde FFT boyu (16 kHz'de 1024, 48 kHz'de 4096): örnekleme hızından bağımsız aynı özellikler. */
  function fftSizeFor(sampleRate) {
    return 2 ** Math.round(Math.log2(sampleRate * 0.064));
  }

  /** Yerinde radix-2 FFT (re, im uzunluğu 2'nin kuvveti). */
  function fft(re, im) {
    const n = re.length;
    for (let i = 1, j = 0; i < n; i += 1) {
      let bit = n >> 1;
      for (; j & bit; bit >>= 1) {
        j ^= bit;
      }
      j ^= bit;
      if (i < j) {
        [re[i], re[j]] = [re[j], re[i]];
        [im[i], im[j]] = [im[j], im[i]];
      }
    }
    for (let len = 2; len <= n; len <<= 1) {
      const angle = (-2 * Math.PI) / len;
      const wr = Math.cos(angle);
      const wi = Math.sin(angle);
      for (let i = 0; i < n; i += len) {
        let cr = 1;
        let ci = 0;
        for (let k = 0; k < len / 2; k += 1) {
          const ar = re[i + k + len / 2] * cr - im[i + k + len / 2] * ci;
          const ai = re[i + k + len / 2] * ci + im[i + k + len / 2] * cr;
          re[i + k + len / 2] = re[i + k] - ar;
          im[i + k + len / 2] = im[i + k] - ai;
          re[i + k] += ar;
          im[i + k] += ai;
          const next = cr * wr - ci * wi;
          ci = cr * wi + ci * wr;
          cr = next;
        }
      }
    }
  }

  /** 20 ms'lik ses parçasından seviye (RMS) ve 16 bantlık özellik çıkarır. */
  function analyseHop(samples) {
    const win = voice.window;
    const size = win.length;
    win.copyWithin(0, samples.length);
    win.set(samples, size - samples.length);
    let sum = 0;
    for (let i = 0; i < samples.length; i += 1) {
      sum += samples[i] * samples[i];
    }
    const level = Math.sqrt(sum / samples.length);
    const re = voice.fftRe;
    const im = voice.fftIm;
    for (let i = 0; i < size; i += 1) {
      re[i] = win[i] * voice.blackman[i];
      im[i] = 0;
    }
    fft(re, im);
    const spectrum = voice.spectrum;
    for (let k = 0; k < size / 2; k += 1) {
      spectrum[k] = 20 * Math.log10(Math.sqrt(re[k] * re[k] + im[k] * im[k]) / size + 1e-12);
    }
    return { level, features: frameFeatures(spectrum, voice.edges) };
  }

  function flashVoiceStatus(message) {
    setVoiceStatus(message);
    clearTimeout(voice.statusTimer);
    voice.statusTimer = setTimeout(showVoiceProgress, 2500);
  }

  function showVoiceProgress() {
    if (!voice.counter) {
      return;
    }
    if (voice.paused) {
      setVoiceStatus(t('voicePaused'));
    } else if (voice.counter.listening) {
      setVoiceStatus(t('voiceCounting'));
    } else {
      setVoiceStatus(t('voiceListening'));
    }
  }

  function handleRhythmEvent(type, detail) {
    if (global.__ZM_DEBUG) {
      global.__ZM_DEBUG.push([type, Math.round(global.performance.now()), detail && detail.strength ? Math.round(detail.strength * 100) / 100 : null]);
    }
    if (type === 'talk') {
      flashVoiceStatus(t('voiceRejected'));
    }
  }

  function newCounter() {
    return createRhythmCounter(ui.data.settings.voiceSensitivity, { onEvent: handleRhythmEvent });
  }

  function addVoiceCounts(count) {
    for (let i = 0; i < count; i += 1) {
      increment();
    }
  }

  function toggleVoicePause() {
    if (!voice.active) {
      return;
    }
    voice.paused = !voice.paused;
    if (voice.paused) {
      // Duraklatmadan önce okunanları tamamla, sonra yeni bir sayaçla başla.
      addVoiceCounts(voice.counter.flush());
    }
    voice.counter = newCounter();
    updateVoiceUI();
    showVoiceProgress();
  }

  /** Mikrofon açıkken sayacın üstündeki durum: dinliyor / ritim aranıyor / sayılıyor. */
  function updateVoiceState() {
    if (!ui || !ui.voiceState) {
      return;
    }
    let state = null;
    if (voice.active) {
      if (voice.paused) {
        state = 'paused';
      } else if (voice.counter && voice.counter.listening) {
        state = 'counting';
      } else if (voice.counter && voice.counter.speaking && !voice.counter.recognised) {
        state = 'analyzing';
      } else {
        state = 'listening';
      }
    }
    if (state === voice.state) {
      return;
    }
    voice.state = state;
    ui.voiceState.hidden = !state;
    ui.voiceState.dataset.state = state || '';
    const keys = { listening: 'voiceStateListening', analyzing: 'voiceStateAnalyzing', counting: 'voiceStateCounting', paused: 'voiceStatePaused' };
    ui.voiceStateText.textContent = state ? t(keys[state]) : '';
    if (ui.pad) {
      ui.pad.classList.toggle('is-analyzing', state === 'analyzing');
    }
    // Durumu sayacın içinde de göster: kullanıcı oraya bakıyor.
    if (ui.tapHint) {
      ui.tapHint.textContent = state ? t(keys[state]) : t('padLabel');
      ui.tapHint.dataset.state = state || '';
      ui.tapHint.hidden = state ? false : ui.tapHint.dataset.total > 0;
    }
  }

  /** Mikrofondan gelen her 20 ms'lik parça için: sayacı ilerlet, göstergeleri güncelle. */
  function handleHop(samples) {
    if (!voice.active || !ui) {
      return;
    }
    const { level, features } = analyseHop(samples);
    voice.timeMs += FRAME_MS;
    if (ui.voiceMeter) {
      const ratio = voice.paused ? 0 : Math.min(1, level / (voice.counter.threshold() * 3));
      ui.voiceMeter.style.transform = `scaleX(${ratio.toFixed(3)})`;
      ui.voiceMeter.classList.toggle('is-speaking', !voice.paused && voice.counter.listening);
    }
    if (voice.paused) {
      updateVoiceState();
      return;
    }
    const wasCounting = voice.counter.listening;
    const added = voice.counter.process(level, features, voice.timeMs);
    if (global.__ZM_DEBUG && added > 0) {
      global.__ZM_DEBUG.push([Math.round(voice.timeMs), added, Math.round(voice.counter.period || 0)]);
    }
    if (added > 0) {
      addVoiceCounts(added);
      if (!wasCounting && voice.counter.listening) {
        // Ritim yakalandı: beklerken okunanlar topluca eklendi, bunu göster.
        flashVoiceStatus(t('voiceFound', { n: added }));
      } else {
        showVoiceProgress();
      }
    }
    updateVoiceState();
  }

  /** Mikrofon sesini 20 ms'lik parçalara bölen düğüm: AudioWorklet, yoksa ScriptProcessor. */
  async function connectHopSource(context, source) {
    const hop = Math.round(context.sampleRate * 0.02);
    const mute = context.createGain();
    mute.gain.value = 0;
    mute.connect(context.destination);
    if (context.audioWorklet && typeof global.AudioWorkletNode === 'function') {
      try {
        await context.audioWorklet.addModule('zikirmatik-worklet.js');
        const node = new global.AudioWorkletNode(context, 'zikirmatik-frames');
        node.port.onmessage = (event) => handleHop(event.data);
        source.connect(node);
        node.connect(mute);
        return { node, mute };
      } catch (error) {
        /* eski tarayıcı: aşağıdaki yola geç */
      }
    }
    const node = context.createScriptProcessor(1024, 1, 1);
    let pendingSamples = new Float32Array(0);
    node.onaudioprocess = (event) => {
      const input = event.inputBuffer.getChannelData(0);
      const merged = new Float32Array(pendingSamples.length + input.length);
      merged.set(pendingSamples);
      merged.set(input, pendingSamples.length);
      let offset = 0;
      while (merged.length - offset >= hop) {
        handleHop(merged.slice(offset, offset + hop));
        offset += hop;
      }
      pendingSamples = merged.slice(offset);
    };
    source.connect(node);
    node.connect(mute);
    return { node, mute };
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
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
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
      const fftSize = fftSizeFor(context.sampleRate);
      const blackman = new Float32Array(fftSize);
      for (let i = 0; i < fftSize; i += 1) {
        blackman[i] = 0.42 - 0.5 * Math.cos((2 * Math.PI * i) / (fftSize - 1)) + 0.08 * Math.cos((4 * Math.PI * i) / (fftSize - 1));
      }
      Object.assign(voice, {
        active: true,
        paused: false,
        stream,
        context,
        window: new Float32Array(fftSize),
        blackman,
        fftRe: new Float32Array(fftSize),
        fftIm: new Float32Array(fftSize),
        spectrum: new Float32Array(fftSize / 2),
        edges: bandEdges(context.sampleRate, fftSize / 2),
        counter: newCounter(),
        timeMs: 0,
      });
      voice.graph = await connectHopSource(context, source);
      showVoiceProgress();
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
    clearTimeout(voice.statusTimer);
    if (voice.graph) {
      voice.graph.node.disconnect();
      voice.graph.mute.disconnect();
      voice.graph = null;
    }
    // Durdurulurken okunmakta olan zikirleri de say.
    if (voice.counter && ui && !voice.paused) {
      addVoiceCounts(voice.counter.flush());
    }
    if (voice.stream) {
      voice.stream.getTracks().forEach((track) => track.stop());
    }
    if (voice.context) {
      voice.context.close().catch(() => {});
    }
    Object.assign(voice, {
      active: false, paused: false, stream: null, context: null, counter: null, spectrum: null, window: null,
    });
    if (ui) {
      setVoiceStatus('');
      updateVoiceUI();
      updateVoiceState();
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
      addVoiceCounts(voice.counter.flush());
      voice.counter = newCounter();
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
    const beta = el('span', 'zm-voice__beta', t('voiceBeta'));
    button.append(icon, label, beta);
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
    panel.append(meterTrack, pause, sensitivityRow, info, el('p', 'zm-voice__help muted', t('voiceHelp')));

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

    const voiceState = el('div', 'zm-voice-state');
    voiceState.hidden = true;
    voiceState.setAttribute('aria-live', 'polite');
    const voiceStateDot = el('span', 'zm-voice-state__dot');
    voiceStateDot.setAttribute('aria-hidden', 'true');
    const voiceStateText = el('span', 'zm-voice-state__text');
    voiceState.append(voiceStateDot, voiceStateText);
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

    hero.append(header, arabic, label, voiceState, padWrap, meta, finished, controls, voiceBlock.wrap, toggles, hint, live);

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
      voiceState,
      voiceStateText,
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
    ui.tapHint.dataset.total = String(view.total);
    ui.tapHint.hidden = voice.state ? false : view.total > 0;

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
      if (ui.pad && typeof ui.pad.scrollIntoView === 'function') {
        ui.pad.scrollIntoView({ block: 'start' });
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
      computeView, computeStreak, loadData, createRhythmCounter, findStreamRepetition, VOICE_PROFILES, PRESETS, STORAGE_KEY,
      fft, bandEdges, frameFeatures, fftSizeFor,
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);
