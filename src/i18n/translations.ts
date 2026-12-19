import type { Language } from '../core/nlpParser';
import type { MathErrorCode } from '../core/mathEngine';
import type { UnitCategory } from '../core/unitConverter';

export interface Translations {
  appName: string;
  tabs: {
    calculator: string;
    smart: string;
    converter: string;
    graph: string;
  };
  calc: {
    scientific: string;
    basic: string;
    placeholder: string;
    voiceHint: string;
    copied: string;
    copy: string;
    clear: string;
  };
  voice: {
    start: string;
    stop: string;
    listening: string;
    notSupported: string;
    editTranscript: string;
    speakResult: string;
    ttsOn: string;
    ttsOff: string;
    noUzVoice: string;
    resultSpokenPrefix: string;
  };
  smart: {
    title: string;
    subtitle: string;
    placeholder: string;
    solve: string;
    solving: string;
    examplesLabel: string;
    examples: string[];
    localMode: string;
    aiMode: string;
    aiNotConfigured: string;
    stepsTitle: string;
    couldNotParse: string;
    useInCalc: string;
  };
  converter: {
    units: string;
    currency: string;
    from: string;
    to: string;
    swap: string;
    cbuOfficial: string;
    offlineCache: string;
    refresh: string;
    categories: Record<UnitCategory, string>;
  };
  graph: {
    title: string;
    addFunction: string;
    placeholder: string;
    reset: string;
    zoomIn: string;
    zoomOut: string;
    hint: string;
    invalidExpr: string;
  };
  history: {
    title: string;
    empty: string;
    search: string;
    clearAll: string;
    modeCalc: string;
    modeVoice: string;
    modeAi: string;
  };
  errors: Record<MathErrorCode, string>;
}

export const TRANSLATIONS: Record<Language, Translations> = {
  uz: {
    appName: 'Smart Calculator',
    tabs: {
      calculator: 'Kalkulyator',
      smart: 'AI / Ovoz',
      converter: 'Konvertor',
      graph: 'Grafik',
    },
    calc: {
      scientific: 'Ilmiy (fx)',
      basic: 'Oddiy',
      placeholder: '0',
      voiceHint: 'Ovozli kiritish (Ctrl+M)',
      copied: 'Nusxalandi',
      copy: 'Nusxalash',
      clear: 'Tozalash',
    },
    voice: {
      start: 'Ovoz bilan aytish',
      stop: 'To‘xtatish',
      listening: 'Eshityapman...',
      notSupported: 'Bu brauzer ovozli kiritishni qo‘llab-quvvatlamaydi (Chrome/Edge tavsiya etiladi).',
      editTranscript: 'Aytilgan matn (xato bo‘lsa tahrirlab Enter bosing):',
      speakResult: 'Natijani ovozli o‘qish',
      ttsOn: 'Ovozli javob yoqilgan',
      ttsOff: 'Ovozli javob o‘chirilgan',
      noUzVoice: 'Tizimda o‘zbekcha TTS ovozi topilmadi (natija ekranda ko‘rsatiladi).',
      resultSpokenPrefix: 'Natija',
    },
    smart: {
      title: 'AI & Tabiiy Til Yechuvchisi',
      subtitle: 'Matn yoki ovoz orqali kundalik masalalarni yozing — lokal parser (oflayn) yoki server AI yechib beradi.',
      placeholder: 'Masalan: 5 mln ning 12% solig‘i qancha? yoki 200 mingdan 15% chegirma',
      solve: 'Yechish',
      solving: 'Hisoblanmoqda...',
      examplesLabel: 'Tezkor misollar:',
      examples: [
        '5 mln ning 12% soligi qancha?',
        '200 mingdan 15% chegirma',
        '144 ning ildizi',
        "yigirma besh qo'shuv o'n besh",
      ],
      localMode: 'Lokal NLP (Tezkor / Oflayn)',
      aiMode: 'Server AI (Bosqichma-bosqich)',
      aiNotConfigured: 'Serverda AI kalit (.env) sozlanmagan — lokal aqlli parser ishlatildi.',
      stepsTitle: 'Yechish bosqichlari:',
      couldNotParse: 'Ifodani tushunib bo‘lmadi. Aniqroq yozib ko‘ring (masalan: "500 ning 20%").',
      useInCalc: 'Kalkulyatorga o‘tkazish',
    },
    converter: {
      units: 'Birliklar',
      currency: 'Valyuta (CBU)',
      from: 'Dan',
      to: 'Ga',
      swap: 'Almashtirish',
      cbuOfficial: 'Markaziy Bank (CBU) rasmiy kursi',
      offlineCache: 'Oflayn / zaxira kurs',
      refresh: 'Yangilash',
      categories: {
        length: 'Uzunlik',
        weight: 'Og‘irlik',
        temperature: 'Harorat',
        area: 'Maydon',
        volume: 'Hajm',
        speed: 'Tezlik',
        time: 'Vaqt',
        data: 'Ma’lumot',
      },
    },
    graph: {
      title: 'Interaktiv 2D Grafik',
      addFunction: 'Funksiya qo‘shish',
      placeholder: 'Masalan: sin(x), x^2, 1/x',
      reset: 'Markazga',
      zoomIn: 'Yaqinlashtirish',
      zoomOut: 'Uzoqlashtirish',
      hint: 'Surish uchun ushlab torting, kattalashtirish uchun g‘ildirakni aylantiring.',
      invalidExpr: 'Noto‘g‘ri funksiya',
    },
    history: {
      title: 'Tarix',
      empty: 'Hozircha hisob-kitoblar yo‘q',
      search: 'Tarixdan qidirish...',
      clearAll: 'Hammasini tozalash',
      modeCalc: 'Kalkulyator',
      modeVoice: 'Ovoz',
      modeAi: 'AI / NLP',
    },
    errors: {
      DIVISION_BY_ZERO: '0 ga bo‘lish mumkin emas',
      OVERFLOW: 'Son juda katta (chegaradan oshdi)',
      DOMAIN_ERROR: 'Matematik soha xatosi (masalan, √-1)',
      SYNTAX_ERROR: 'Noto‘g‘ri ifoda',
    },
  },
  ru: {
    appName: 'Smart Calculator',
    tabs: {
      calculator: 'Калькулятор',
      smart: 'ИИ / Голос',
      converter: 'Конвертер',
      graph: 'График',
    },
    calc: {
      scientific: 'Научный (fx)',
      basic: 'Обычный',
      placeholder: '0',
      voiceHint: 'Голосовой ввод (Ctrl+M)',
      copied: 'Скопировано',
      copy: 'Копировать',
      clear: 'Очистить',
    },
    voice: {
      start: 'Сказать голосом',
      stop: 'Остановить',
      listening: 'Слушаю...',
      notSupported: 'Браузер не поддерживает голосовой ввод (рекомендуется Chrome/Edge).',
      editTranscript: 'Распознанный текст (можно исправить и нажать Enter):',
      speakResult: 'Озвучивать результат',
      ttsOn: 'Озвучка включена',
      ttsOff: 'Озвучка выключена',
      noUzVoice: 'Голос для выбранного языка не найден в системе.',
      resultSpokenPrefix: 'Результат',
    },
    smart: {
      title: 'ИИ и Естественный Язык',
      subtitle: 'Пишите или диктуйте задачи обычными словами — локальный парсер (офлайн) или серверный ИИ решит их.',
      placeholder: 'Например: скидка 15% от 200 или корень из 144',
      solve: 'Решить',
      solving: 'Вычисляю...',
      examplesLabel: 'Быстрые примеры:',
      examples: [
        'скидка 15% от 200',
        '20% от 500',
        'корень из 144',
        'двадцать пять плюс пятнадцать',
      ],
      localMode: 'Локальный NLP (Быстро / Офлайн)',
      aiMode: 'Серверный ИИ (Пошагово)',
      aiNotConfigured: 'AI-ключ на сервере (.env) не задан — использован локальный парсер.',
      stepsTitle: 'Шаги решения:',
      couldNotParse: 'Не удалось распознать выражение. Попробуйте точнее (напр., "20% от 500").',
      useInCalc: 'Открыть в калькуляторе',
    },
    converter: {
      units: 'Единицы',
      currency: 'Валюта (ЦБ РУз)',
      from: 'Из',
      to: 'В',
      swap: 'Поменять',
      cbuOfficial: 'Официальный курс ЦБ РУз (CBU)',
      offlineCache: 'Офлайн / резервный курс',
      refresh: 'Обновить',
      categories: {
        length: 'Длина',
        weight: 'Вес',
        temperature: 'Температура',
        area: 'Площадь',
        volume: 'Объём',
        speed: 'Скорость',
        time: 'Время',
        data: 'Данные',
      },
    },
    graph: {
      title: 'Интерактивный 2D График',
      addFunction: 'Добавить функцию',
      placeholder: 'Например: sin(x), x^2, 1/x',
      reset: 'Сброс',
      zoomIn: 'Приблизить',
      zoomOut: 'Отдалить',
      hint: 'Перетаскивайте для сдвига, колёсико мыши — для масштаба.',
      invalidExpr: 'Неверная функция',
    },
    history: {
      title: 'История',
      empty: 'История вычислений пуста',
      search: 'Поиск по истории...',
      clearAll: 'Очистить всё',
      modeCalc: 'Калькулятор',
      modeVoice: 'Голос',
      modeAi: 'ИИ / NLP',
    },
    errors: {
      DIVISION_BY_ZERO: 'Деление на ноль невозможно',
      OVERFLOW: 'Число слишком велико (переполнение)',
      DOMAIN_ERROR: 'Ошибка области определения (напр., √-1)',
      SYNTAX_ERROR: 'Некорректное выражение',
    },
  },
  en: {
    appName: 'Smart Calculator',
    tabs: {
      calculator: 'Calculator',
      smart: 'AI / Voice',
      converter: 'Converter',
      graph: 'Graph',
    },
    calc: {
      scientific: 'Scientific (fx)',
      basic: 'Basic',
      placeholder: '0',
      voiceHint: 'Voice input (Ctrl+M)',
      copied: 'Copied',
      copy: 'Copy',
      clear: 'Clear',
    },
    voice: {
      start: 'Speak expression',
      stop: 'Stop listening',
      listening: 'Listening...',
      notSupported: 'Speech recognition is not supported in this browser (try Chrome/Edge).',
      editTranscript: 'Recognized text (edit if needed and press Enter):',
      speakResult: 'Speak result aloud',
      ttsOn: 'Voice output on',
      ttsOff: 'Voice output off',
      noUzVoice: 'No system TTS voice found for this language.',
      resultSpokenPrefix: 'Result',
    },
    smart: {
      title: 'AI & Natural Language Solver',
      subtitle: 'Type or speak everyday math problems — solved instantly offline or step-by-step via server AI.',
      placeholder: 'Example: 15% discount on 200 or square root of 144',
      solve: 'Solve',
      solving: 'Solving...',
      examplesLabel: 'Quick examples:',
      examples: [
        '15% discount on 200',
        '20% of 500',
        'square root of 144',
        'twenty five plus fifteen',
      ],
      localMode: 'Local NLP (Instant / Offline)',
      aiMode: 'Server AI (Step-by-step)',
      aiNotConfigured: 'No AI key configured in server .env — solved using local NLP.',
      stepsTitle: 'Solution steps:',
      couldNotParse: 'Could not understand the query. Try e.g. "20% of 500".',
      useInCalc: 'Send to Calculator',
    },
    converter: {
      units: 'Units',
      currency: 'Currency (CBU)',
      from: 'From',
      to: 'To',
      swap: 'Swap',
      cbuOfficial: 'Central Bank of Uzbekistan (CBU) official rate',
      offlineCache: 'Offline / fallback rate',
      refresh: 'Refresh',
      categories: {
        length: 'Length',
        weight: 'Weight',
        temperature: 'Temperature',
        area: 'Area',
        volume: 'Volume',
        speed: 'Speed',
        time: 'Time',
        data: 'Data',
      },
    },
    graph: {
      title: 'Interactive 2D Grapher',
      addFunction: 'Add function',
      placeholder: 'e.g. sin(x), x^2, 1/x',
      reset: 'Reset',
      zoomIn: 'Zoom in',
      zoomOut: 'Zoom out',
      hint: 'Drag to pan, scroll wheel to zoom.',
      invalidExpr: 'Invalid expression',
    },
    history: {
      title: 'History',
      empty: 'No calculations yet',
      search: 'Search history...',
      clearAll: 'Clear all',
      modeCalc: 'Calculator',
      modeVoice: 'Voice',
      modeAi: 'AI / NLP',
    },
    errors: {
      DIVISION_BY_ZERO: 'Cannot divide by zero',
      OVERFLOW: 'Number is too large (overflow)',
      DOMAIN_ERROR: 'Math domain error (e.g. √-1)',
      SYNTAX_ERROR: 'Invalid expression',
    },
  },
};
