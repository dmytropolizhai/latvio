import type { TargetLanguageCode } from '../domain/languages.ts'
import type { LookupResult } from '../lookup/types.ts'

/**
 * A Latvian word or phrase with what it means in every target language.
 * `lv` is written as `normalizeWord` leaves it, because it becomes a dictionary entry.
 */
export type LessonWord = { lv: string } & Record<TargetLanguageCode, string>

export type Lesson = {
  /** Saved on the device once the lesson is finished: never change or reuse one. */
  id: string
  title: string
  words: readonly LessonWord[]
}

export type Unit = {
  title: string
  lessons: readonly Lesson[]
}

/**
 * The course, in the order it is learned. Within a lesson no two words may share
 * a translation, as the other words of the lesson are the wrong answers.
 */
export const COURSE: readonly Unit[] = [
  {
    title: 'First words',
    lessons: [
      {
        id: 'greetings',
        title: 'Hello and goodbye',
        words: [
          { lv: 'sveiki', uk: 'вітаю', ru: 'здравствуйте', en: 'hello', de: 'hallo', pl: 'cześć', lt: 'sveiki', et: 'tere', es: 'hola', fr: 'salut', it: 'salve' },
          { lv: 'labdien', uk: 'добрий день', ru: 'добрый день', en: 'good afternoon', de: 'guten Tag', pl: 'dzień dobry', lt: 'laba diena', et: 'tere päevast', es: 'buenos días', fr: 'bonjour', it: 'buongiorno' },
          { lv: 'labvakar', uk: 'добрий вечір', ru: 'добрый вечер', en: 'good evening', de: 'guten Abend', pl: 'dobry wieczór', lt: 'labas vakaras', et: 'tere õhtust', es: 'buenas tardes', fr: 'bonsoir', it: 'buonasera' },
          { lv: 'uz redzēšanos', uk: 'до побачення', ru: 'до свидания', en: 'goodbye', de: 'auf Wiedersehen', pl: 'do widzenia', lt: 'iki pasimatymo', et: 'head aega', es: 'adiós', fr: 'au revoir', it: 'arrivederci' },
          { lv: 'jā', uk: 'так', ru: 'да', en: 'yes', de: 'ja', pl: 'tak', lt: 'taip', et: 'jah', es: 'sí', fr: 'oui', it: 'sì' },
          { lv: 'nē', uk: 'ні', ru: 'нет', en: 'no', de: 'nein', pl: 'nie', lt: 'ne', et: 'ei', es: 'no', fr: 'non', it: 'no' },
        ],
      },
      {
        id: 'polite-words',
        title: 'Polite words',
        words: [
          { lv: 'paldies', uk: 'дякую', ru: 'спасибо', en: 'thank you', de: 'danke', pl: 'dziękuję', lt: 'ačiū', et: 'aitäh', es: 'gracias', fr: 'merci', it: 'grazie' },
          { lv: 'lūdzu', uk: 'будь ласка', ru: 'пожалуйста', en: 'please', de: 'bitte', pl: 'proszę', lt: 'prašau', et: 'palun', es: 'por favor', fr: "s'il vous plaît", it: 'per favore' },
          { lv: 'atvainojiet', uk: 'вибачте', ru: 'извините', en: 'excuse me', de: 'Entschuldigung', pl: 'przepraszam', lt: 'atsiprašau', et: 'vabandage', es: 'perdón', fr: 'excusez-moi', it: 'scusi' },
          { lv: 'nav par ko', uk: 'нема за що', ru: 'не за что', en: "you're welcome", de: 'gern geschehen', pl: 'nie ma za co', lt: 'nėra už ką', et: 'pole tänu väärt', es: 'de nada', fr: 'de rien', it: 'di niente' },
          { lv: 'labi', uk: 'добре', ru: 'хорошо', en: 'fine', de: 'gut', pl: 'dobrze', lt: 'gerai', et: 'hästi', es: 'bien', fr: 'bien', it: 'bene' },
          { lv: 'ar labu nakti', uk: 'на добраніч', ru: 'спокойной ночи', en: 'good night', de: 'gute Nacht', pl: 'dobranoc', lt: 'labanakt', et: 'head ööd', es: 'buenas noches', fr: 'bonne nuit', it: 'buonanotte' },
        ],
      },
      {
        id: 'meeting-people',
        title: 'Meeting people',
        words: [
          { lv: 'es', uk: 'я', ru: 'я', en: 'I', de: 'ich', pl: 'ja', lt: 'aš', et: 'mina', es: 'yo', fr: 'je', it: 'io' },
          { lv: 'tu', uk: 'ти', ru: 'ты', en: 'you', de: 'du', pl: 'ty', lt: 'tu', et: 'sina', es: 'tú', fr: 'tu', it: 'tu' },
          { lv: 'mani sauc', uk: 'мене звати', ru: 'меня зовут', en: 'my name is', de: 'ich heiße', pl: 'nazywam się', lt: 'mano vardas', et: 'minu nimi on', es: 'me llamo', fr: "je m'appelle", it: 'mi chiamo' },
          { lv: 'kā iet', uk: 'як справи', ru: 'как дела', en: 'how are you', de: "wie geht's", pl: 'co słychać', lt: 'kaip sekasi', et: 'kuidas läheb', es: 'qué tal', fr: 'comment ça va', it: 'come va' },
          { lv: 'prieks iepazīties', uk: 'приємно познайомитися', ru: 'приятно познакомиться', en: 'nice to meet you', de: 'freut mich', pl: 'miło mi', lt: 'malonu susipažinti', et: 'meeldiv tutvuda', es: 'mucho gusto', fr: 'enchanté', it: 'piacere' },
          { lv: 'draugs', uk: 'друг', ru: 'друг', en: 'friend', de: 'Freund', pl: 'przyjaciel', lt: 'draugas', et: 'sõber', es: 'amigo', fr: 'ami', it: 'amico' },
        ],
      },
    ],
  },
  {
    title: 'People',
    lessons: [
      {
        id: 'family',
        title: 'Family',
        words: [
          { lv: 'māte', uk: 'мати', ru: 'мать', en: 'mother', de: 'Mutter', pl: 'matka', lt: 'motina', et: 'ema', es: 'madre', fr: 'mère', it: 'madre' },
          { lv: 'tēvs', uk: 'батько', ru: 'отец', en: 'father', de: 'Vater', pl: 'ojciec', lt: 'tėvas', et: 'isa', es: 'padre', fr: 'père', it: 'padre' },
          { lv: 'brālis', uk: 'брат', ru: 'брат', en: 'brother', de: 'Bruder', pl: 'brat', lt: 'brolis', et: 'vend', es: 'hermano', fr: 'frère', it: 'fratello' },
          { lv: 'māsa', uk: 'сестра', ru: 'сестра', en: 'sister', de: 'Schwester', pl: 'siostra', lt: 'sesuo', et: 'õde', es: 'hermana', fr: 'sœur', it: 'sorella' },
          { lv: 'dēls', uk: 'син', ru: 'сын', en: 'son', de: 'Sohn', pl: 'syn', lt: 'sūnus', et: 'poeg', es: 'hijo', fr: 'fils', it: 'figlio' },
          { lv: 'meita', uk: 'дочка', ru: 'дочь', en: 'daughter', de: 'Tochter', pl: 'córka', lt: 'duktė', et: 'tütar', es: 'hija', fr: 'fille', it: 'figlia' },
        ],
      },
      {
        id: 'people',
        title: 'People',
        words: [
          { lv: 'vīrietis', uk: 'чоловік', ru: 'мужчина', en: 'man', de: 'Mann', pl: 'mężczyzna', lt: 'vyras', et: 'mees', es: 'hombre', fr: 'homme', it: 'uomo' },
          { lv: 'sieviete', uk: 'жінка', ru: 'женщина', en: 'woman', de: 'Frau', pl: 'kobieta', lt: 'moteris', et: 'naine', es: 'mujer', fr: 'femme', it: 'donna' },
          { lv: 'bērns', uk: 'дитина', ru: 'ребёнок', en: 'child', de: 'Kind', pl: 'dziecko', lt: 'vaikas', et: 'laps', es: 'niño', fr: 'enfant', it: 'bambino' },
          { lv: 'zēns', uk: 'хлопчик', ru: 'мальчик', en: 'boy', de: 'Junge', pl: 'chłopiec', lt: 'berniukas', et: 'poiss', es: 'chico', fr: 'garçon', it: 'ragazzo' },
          { lv: 'meitene', uk: 'дівчинка', ru: 'девочка', en: 'girl', de: 'Mädchen', pl: 'dziewczynka', lt: 'mergaitė', et: 'tüdruk', es: 'chica', fr: 'fille', it: 'ragazza' },
          { lv: 'ģimene', uk: "сім'я", ru: 'семья', en: 'family', de: 'Familie', pl: 'rodzina', lt: 'šeima', et: 'perekond', es: 'familia', fr: 'famille', it: 'famiglia' },
        ],
      },
      {
        id: 'big-and-small',
        title: 'Big and small',
        words: [
          { lv: 'liels', uk: 'великий', ru: 'большой', en: 'big', de: 'groß', pl: 'duży', lt: 'didelis', et: 'suur', es: 'grande', fr: 'grand', it: 'grande' },
          { lv: 'mazs', uk: 'маленький', ru: 'маленький', en: 'small', de: 'klein', pl: 'mały', lt: 'mažas', et: 'väike', es: 'pequeño', fr: 'petit', it: 'piccolo' },
          { lv: 'labs', uk: 'хороший', ru: 'хороший', en: 'good', de: 'gut', pl: 'dobry', lt: 'geras', et: 'hea', es: 'bueno', fr: 'bon', it: 'buono' },
          { lv: 'slikts', uk: 'поганий', ru: 'плохой', en: 'bad', de: 'schlecht', pl: 'zły', lt: 'blogas', et: 'halb', es: 'malo', fr: 'mauvais', it: 'cattivo' },
          { lv: 'jauns', uk: 'новий', ru: 'новый', en: 'new', de: 'neu', pl: 'nowy', lt: 'naujas', et: 'uus', es: 'nuevo', fr: 'nouveau', it: 'nuovo' },
          { lv: 'vecs', uk: 'старий', ru: 'старый', en: 'old', de: 'alt', pl: 'stary', lt: 'senas', et: 'vana', es: 'viejo', fr: 'vieux', it: 'vecchio' },
        ],
      },
    ],
  },
  {
    title: 'Numbers and days',
    lessons: [
      {
        id: 'numbers-0-5',
        title: 'Zero to five',
        words: [
          { lv: 'nulle', uk: 'нуль', ru: 'ноль', en: 'zero', de: 'null', pl: 'zero', lt: 'nulis', et: 'null', es: 'cero', fr: 'zéro', it: 'zero' },
          { lv: 'viens', uk: 'один', ru: 'один', en: 'one', de: 'eins', pl: 'jeden', lt: 'vienas', et: 'üks', es: 'uno', fr: 'un', it: 'uno' },
          { lv: 'divi', uk: 'два', ru: 'два', en: 'two', de: 'zwei', pl: 'dwa', lt: 'du', et: 'kaks', es: 'dos', fr: 'deux', it: 'due' },
          { lv: 'trīs', uk: 'три', ru: 'три', en: 'three', de: 'drei', pl: 'trzy', lt: 'trys', et: 'kolm', es: 'tres', fr: 'trois', it: 'tre' },
          { lv: 'četri', uk: 'чотири', ru: 'четыре', en: 'four', de: 'vier', pl: 'cztery', lt: 'keturi', et: 'neli', es: 'cuatro', fr: 'quatre', it: 'quattro' },
          { lv: 'pieci', uk: "п'ять", ru: 'пять', en: 'five', de: 'fünf', pl: 'pięć', lt: 'penki', et: 'viis', es: 'cinco', fr: 'cinq', it: 'cinque' },
        ],
      },
      {
        id: 'numbers-6-100',
        title: 'Six to a hundred',
        words: [
          { lv: 'seši', uk: 'шість', ru: 'шесть', en: 'six', de: 'sechs', pl: 'sześć', lt: 'šeši', et: 'kuus', es: 'seis', fr: 'six', it: 'sei' },
          { lv: 'septiņi', uk: 'сім', ru: 'семь', en: 'seven', de: 'sieben', pl: 'siedem', lt: 'septyni', et: 'seitse', es: 'siete', fr: 'sept', it: 'sette' },
          { lv: 'astoņi', uk: 'вісім', ru: 'восемь', en: 'eight', de: 'acht', pl: 'osiem', lt: 'aštuoni', et: 'kaheksa', es: 'ocho', fr: 'huit', it: 'otto' },
          { lv: 'deviņi', uk: "дев'ять", ru: 'девять', en: 'nine', de: 'neun', pl: 'dziewięć', lt: 'devyni', et: 'üheksa', es: 'nueve', fr: 'neuf', it: 'nove' },
          { lv: 'desmit', uk: 'десять', ru: 'десять', en: 'ten', de: 'zehn', pl: 'dziesięć', lt: 'dešimt', et: 'kümme', es: 'diez', fr: 'dix', it: 'dieci' },
          { lv: 'simts', uk: 'сто', ru: 'сто', en: 'hundred', de: 'hundert', pl: 'sto', lt: 'šimtas', et: 'sada', es: 'cien', fr: 'cent', it: 'cento' },
        ],
      },
      {
        id: 'days',
        title: 'Today and tomorrow',
        words: [
          { lv: 'šodien', uk: 'сьогодні', ru: 'сегодня', en: 'today', de: 'heute', pl: 'dzisiaj', lt: 'šiandien', et: 'täna', es: 'hoy', fr: "aujourd'hui", it: 'oggi' },
          { lv: 'rīt', uk: 'завтра', ru: 'завтра', en: 'tomorrow', de: 'morgen', pl: 'jutro', lt: 'rytoj', et: 'homme', es: 'mañana', fr: 'demain', it: 'domani' },
          { lv: 'vakar', uk: 'вчора', ru: 'вчера', en: 'yesterday', de: 'gestern', pl: 'wczoraj', lt: 'vakar', et: 'eile', es: 'ayer', fr: 'hier', it: 'ieri' },
          { lv: 'diena', uk: 'день', ru: 'день', en: 'day', de: 'Tag', pl: 'dzień', lt: 'diena', et: 'päev', es: 'día', fr: 'jour', it: 'giorno' },
          { lv: 'nakts', uk: 'ніч', ru: 'ночь', en: 'night', de: 'Nacht', pl: 'noc', lt: 'naktis', et: 'öö', es: 'noche', fr: 'nuit', it: 'notte' },
          { lv: 'nedēļa', uk: 'тиждень', ru: 'неделя', en: 'week', de: 'Woche', pl: 'tydzień', lt: 'savaitė', et: 'nädal', es: 'semana', fr: 'semaine', it: 'settimana' },
        ],
      },
    ],
  },
  {
    title: 'Food and drink',
    lessons: [
      {
        id: 'food',
        title: 'Food',
        words: [
          { lv: 'maize', uk: 'хліб', ru: 'хлеб', en: 'bread', de: 'Brot', pl: 'chleb', lt: 'duona', et: 'leib', es: 'pan', fr: 'pain', it: 'pane' },
          { lv: 'siers', uk: 'сир', ru: 'сыр', en: 'cheese', de: 'Käse', pl: 'ser', lt: 'sūris', et: 'juust', es: 'queso', fr: 'fromage', it: 'formaggio' },
          { lv: 'gaļa', uk: "м'ясо", ru: 'мясо', en: 'meat', de: 'Fleisch', pl: 'mięso', lt: 'mėsa', et: 'liha', es: 'carne', fr: 'viande', it: 'carne' },
          { lv: 'zivs', uk: 'риба', ru: 'рыба', en: 'fish', de: 'Fisch', pl: 'ryba', lt: 'žuvis', et: 'kala', es: 'pescado', fr: 'poisson', it: 'pesce' },
          { lv: 'ābols', uk: 'яблуко', ru: 'яблоко', en: 'apple', de: 'Apfel', pl: 'jabłko', lt: 'obuolys', et: 'õun', es: 'manzana', fr: 'pomme', it: 'mela' },
          { lv: 'zupa', uk: 'суп', ru: 'суп', en: 'soup', de: 'Suppe', pl: 'zupa', lt: 'sriuba', et: 'supp', es: 'sopa', fr: 'soupe', it: 'zuppa' },
        ],
      },
      {
        id: 'drinks',
        title: 'Drinks',
        words: [
          { lv: 'ūdens', uk: 'вода', ru: 'вода', en: 'water', de: 'Wasser', pl: 'woda', lt: 'vanduo', et: 'vesi', es: 'agua', fr: 'eau', it: 'acqua' },
          { lv: 'piens', uk: 'молоко', ru: 'молоко', en: 'milk', de: 'Milch', pl: 'mleko', lt: 'pienas', et: 'piim', es: 'leche', fr: 'lait', it: 'latte' },
          { lv: 'kafija', uk: 'кава', ru: 'кофе', en: 'coffee', de: 'Kaffee', pl: 'kawa', lt: 'kava', et: 'kohv', es: 'café', fr: 'café', it: 'caffè' },
          { lv: 'tēja', uk: 'чай', ru: 'чай', en: 'tea', de: 'Tee', pl: 'herbata', lt: 'arbata', et: 'tee', es: 'té', fr: 'thé', it: 'tè' },
          { lv: 'sula', uk: 'сік', ru: 'сок', en: 'juice', de: 'Saft', pl: 'sok', lt: 'sultys', et: 'mahl', es: 'zumo', fr: 'jus', it: 'succo' },
          { lv: 'alus', uk: 'пиво', ru: 'пиво', en: 'beer', de: 'Bier', pl: 'piwo', lt: 'alus', et: 'õlu', es: 'cerveza', fr: 'bière', it: 'birra' },
        ],
      },
      {
        id: 'shop-and-cafe',
        title: 'Shop and café',
        words: [
          { lv: 'es gribu', uk: 'я хочу', ru: 'я хочу', en: 'I want', de: 'ich will', pl: 'chcę', lt: 'aš noriu', et: 'ma tahan', es: 'quiero', fr: 'je veux', it: 'voglio' },
          { lv: 'cik maksā', uk: 'скільки коштує', ru: 'сколько стоит', en: 'how much is it', de: 'was kostet das', pl: 'ile kosztuje', lt: 'kiek kainuoja', et: 'kui palju maksab', es: 'cuánto cuesta', fr: 'combien ça coûte', it: 'quanto costa' },
          { lv: 'rēķins', uk: 'рахунок', ru: 'счёт', en: 'bill', de: 'Rechnung', pl: 'rachunek', lt: 'sąskaita', et: 'arve', es: 'cuenta', fr: 'addition', it: 'conto' },
          { lv: 'garšīgi', uk: 'смачно', ru: 'вкусно', en: 'delicious', de: 'lecker', pl: 'smacznie', lt: 'skanu', et: 'maitsev', es: 'delicioso', fr: 'délicieux', it: 'delizioso' },
          { lv: 'veikals', uk: 'магазин', ru: 'магазин', en: 'shop', de: 'Geschäft', pl: 'sklep', lt: 'parduotuvė', et: 'pood', es: 'tienda', fr: 'magasin', it: 'negozio' },
          { lv: 'nauda', uk: 'гроші', ru: 'деньги', en: 'money', de: 'Geld', pl: 'pieniądze', lt: 'pinigai', et: 'raha', es: 'dinero', fr: 'argent', it: 'soldi' },
        ],
      },
    ],
  },
  {
    title: 'Around town',
    lessons: [
      {
        id: 'places',
        title: 'Places',
        words: [
          { lv: 'māja', uk: 'будинок', ru: 'дом', en: 'house', de: 'Haus', pl: 'dom', lt: 'namas', et: 'maja', es: 'casa', fr: 'maison', it: 'casa' },
          { lv: 'pilsēta', uk: 'місто', ru: 'город', en: 'city', de: 'Stadt', pl: 'miasto', lt: 'miestas', et: 'linn', es: 'ciudad', fr: 'ville', it: 'città' },
          { lv: 'iela', uk: 'вулиця', ru: 'улица', en: 'street', de: 'Straße', pl: 'ulica', lt: 'gatvė', et: 'tänav', es: 'calle', fr: 'rue', it: 'via' },
          { lv: 'skola', uk: 'школа', ru: 'школа', en: 'school', de: 'Schule', pl: 'szkoła', lt: 'mokykla', et: 'kool', es: 'escuela', fr: 'école', it: 'scuola' },
          { lv: 'darbs', uk: 'робота', ru: 'работа', en: 'work', de: 'Arbeit', pl: 'praca', lt: 'darbas', et: 'töö', es: 'trabajo', fr: 'travail', it: 'lavoro' },
          { lv: 'stacija', uk: 'вокзал', ru: 'вокзал', en: 'station', de: 'Bahnhof', pl: 'dworzec', lt: 'stotis', et: 'jaam', es: 'estación', fr: 'gare', it: 'stazione' },
        ],
      },
      {
        id: 'directions',
        title: 'Finding the way',
        words: [
          { lv: 'kur', uk: 'де', ru: 'где', en: 'where', de: 'wo', pl: 'gdzie', lt: 'kur', et: 'kus', es: 'dónde', fr: 'où', it: 'dove' },
          { lv: 'šeit', uk: 'тут', ru: 'здесь', en: 'here', de: 'hier', pl: 'tutaj', lt: 'čia', et: 'siin', es: 'aquí', fr: 'ici', it: 'qui' },
          { lv: 'tur', uk: 'там', ru: 'там', en: 'there', de: 'dort', pl: 'tam', lt: 'ten', et: 'seal', es: 'allí', fr: 'là', it: 'là' },
          { lv: 'pa labi', uk: 'праворуч', ru: 'направо', en: 'to the right', de: 'rechts', pl: 'w prawo', lt: 'į dešinę', et: 'paremale', es: 'a la derecha', fr: 'à droite', it: 'a destra' },
          { lv: 'pa kreisi', uk: 'ліворуч', ru: 'налево', en: 'to the left', de: 'links', pl: 'w lewo', lt: 'į kairę', et: 'vasakule', es: 'a la izquierda', fr: 'à gauche', it: 'a sinistra' },
          { lv: 'taisni', uk: 'прямо', ru: 'прямо', en: 'straight ahead', de: 'geradeaus', pl: 'prosto', lt: 'tiesiai', et: 'otse', es: 'todo recto', fr: 'tout droit', it: 'dritto' },
        ],
      },
      {
        id: 'first-verbs',
        title: 'First verbs',
        words: [
          { lv: 'iet', uk: 'іти', ru: 'идти', en: 'to go', de: 'gehen', pl: 'iść', lt: 'eiti', et: 'minema', es: 'ir', fr: 'aller', it: 'andare' },
          { lv: 'runāt', uk: 'говорити', ru: 'говорить', en: 'to speak', de: 'sprechen', pl: 'mówić', lt: 'kalbėti', et: 'rääkima', es: 'hablar', fr: 'parler', it: 'parlare' },
          { lv: 'dzīvot', uk: 'жити', ru: 'жить', en: 'to live', de: 'leben', pl: 'żyć', lt: 'gyventi', et: 'elama', es: 'vivir', fr: 'vivre', it: 'vivere' },
          { lv: 'strādāt', uk: 'працювати', ru: 'работать', en: 'to work', de: 'arbeiten', pl: 'pracować', lt: 'dirbti', et: 'töötama', es: 'trabajar', fr: 'travailler', it: 'lavorare' },
          { lv: 'saprast', uk: 'розуміти', ru: 'понимать', en: 'to understand', de: 'verstehen', pl: 'rozumieć', lt: 'suprasti', et: 'aru saama', es: 'entender', fr: 'comprendre', it: 'capire' },
          { lv: 'zināt', uk: 'знати', ru: 'знать', en: 'to know', de: 'wissen', pl: 'wiedzieć', lt: 'žinoti', et: 'teadma', es: 'saber', fr: 'savoir', it: 'sapere' },
        ],
      },
    ],
  },
]

export const LESSONS: readonly Lesson[] = COURSE.flatMap((unit) => unit.lessons)

export function findLesson(id: string | undefined): Lesson | undefined {
  return LESSONS.find((lesson) => lesson.id === id)
}

/** The lesson to take now: the first one that isn't finished, or none when all are. */
export function nextLesson(finished: Record<string, unknown>): Lesson | undefined {
  return LESSONS.find((lesson) => !Object.hasOwn(finished, lesson.id))
}

/**
 * The words of a lesson as dictionary entries. The description and the example
 * count as not fetched yet, so that opening a word asks for them.
 */
export function entriesOf(lesson: Lesson, language: TargetLanguageCode): LookupResult[] {
  return lesson.words.map((word) => ({
    word: word.lv,
    language,
    translation: word[language],
    description: { status: 'failed' },
    example: { status: 'failed' },
  }))
}
