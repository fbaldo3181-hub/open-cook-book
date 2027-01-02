/** Vocabulaire d'une langue. Casse et accents sont ignorés à la comparaison. */
export interface LanguagePack {
  sections: {
    ingredients: string[];
    preparation: string[];
    cooking: string[];
    steps: string[];
  };
  times: { preparation: string[]; cooking: string[] };
  servingsFor: string[]; // « Ingrédients pour 4 personnes »
  hours: string[];
  minutes: string[];
  units: string[];
  partitives: string[]; // « de », « of »… retirés devant le nom
}

const list = (s: string) => s.split('|');
const METRIC = 'kg|mg|g|cl|dl|ml|l';

function pack(
  p: Record<
    | 'ingredients'
    | 'preparation'
    | 'cooking'
    | 'steps'
    | 'prepTime'
    | 'cookTime'
    | 'servingsFor'
    | 'hours'
    | 'minutes'
    | 'units',
    string
  > & { partitives?: string },
): LanguagePack {
  return {
    sections: {
      ingredients: list(p.ingredients),
      preparation: list(p.preparation),
      cooking: list(p.cooking),
      steps: list(p.steps),
    },
    times: { preparation: list(p.prepTime), cooking: list(p.cookTime) },
    servingsFor: list(p.servingsFor),
    hours: list(`h|${p.hours}`),
    minutes: list(`min|mn|${p.minutes}`),
    units: list(p.units),
    partitives: p.partitives ? list(p.partitives) : [],
  };
}

export const LANGUAGES = {
  eng: pack({
    ingredients: 'ingredients',
    preparation: 'preparation',
    cooking: 'cooking',
    steps: 'steps|instructions|method|directions',
    prepTime: 'preparation time|prep time|preparation|prep',
    cookTime: 'cooking time|cook time|baking time|cooking|cook',
    servingsFor: 'for',
    hours: 'hr|hrs|hour|hours',
    minutes: 'mins|minute|minutes',
    units: `tablespoons|tablespoon|tbsp.|teaspoons|teaspoon|tsp.|pinches|pinch|packets|packet|cloves|clove|slices|slice|glasses|glass|cups|cup|zest|cans|can|jars|jar|a little|lbs|lb|oz|${METRIC}`,
    partitives: 'of ',
  }),
  cat: pack({
    ingredients: 'ingredients',
    preparation: 'preparació',
    cooking: 'cocció',
    steps: 'elaboració|passos|instruccions',
    prepTime: 'temps de preparació|preparació',
    cookTime: 'temps de cocció|cocció',
    servingsFor: 'per a|per',
    hours: 'hora|hores',
    minutes: 'minut|minuts',
    units: `cullerades soperes|cullerada sopera|culleradetes|culleradeta|cullerades|cullerada|pessics|pessic|sobres|sobre|grans|dents|dent|llesques|llesca|gots|got|tasses|tassa|ratlladura|pots|pot|una mica|${METRIC}`,
    partitives: "de |d'|d’",
  }),
  hrv: pack({
    ingredients: 'sastojci',
    preparation: 'priprema',
    cooking: 'kuhanje|pečenje',
    steps: 'postupak|upute|koraci',
    prepTime: 'vrijeme pripreme|priprema',
    cookTime: 'vrijeme kuhanja|vrijeme pečenja|kuhanje|pečenje',
    servingsFor: 'za',
    hours: 'sat|sata|sati',
    minutes: 'minuta|minute|minutu',
    units: `jušne žlice|jušna žlica|žličice|žličica|žlice|žlica|prstohvata|prstohvat|vrećice|vrećica|češnja|češnjeva|češanj|kriške|kriška|čaše|čaša|šalice|šalica|korica|staklenke|staklenka|malo|dag|${METRIC}`,
  }),
  dan: pack({
    ingredients: 'ingredienser',
    preparation: 'forberedelse|tilberedning',
    cooking: 'bagning|stegning',
    steps: 'fremgangsmåde|sådan gør du|instruktioner',
    prepTime: 'forberedelsestid|arbejdstid|forberedelse',
    cookTime: 'tilberedningstid|kogetid|bagetid|stegetid',
    servingsFor: 'til',
    hours: 't|time|timer',
    minutes: 'minut|minutter',
    units: `spiseskefulde|spiseskefuld|spsk.|teskefulde|teskefuld|tsk.|knivspids|poser|pose|brev|fed|skiver|skive|glas|kopper|kop|dåser|dåse|lidt|${METRIC}`,
  }),
  nld: pack({
    ingredients: 'ingrediënten',
    preparation: 'voorbereiding',
    cooking: 'koken|bakken',
    steps: 'bereiding|bereidingswijze|instructies|stappen',
    prepTime: 'voorbereidingstijd|bereidingstijd|voorbereiding',
    cookTime: 'kooktijd|baktijd|oventijd',
    servingsFor: 'voor',
    hours: 'u|uur|uren',
    minutes: 'minuut|minuten',
    units: `eetlepels|eetlepel|el|theelepels|theelepel|tl|snufjes|snufje|mespunt|zakjes|zakje|teentjes|teentje|tenen|teen|plakjes|plakje|plakken|plak|glazen|glas|kopjes|kopje|blikken|blik|potten|pot|beetje|${METRIC}`,
  }),
  fin: pack({
    ingredients: 'ainekset|ainesosat',
    preparation: 'valmistelu|valmistus',
    cooking: 'paistaminen|keittäminen',
    steps: 'ohje|ohjeet|valmistusohje|työvaiheet',
    prepTime: 'valmisteluaika|valmistusaika',
    cookTime: 'paistoaika|keittoaika|kypsennysaika',
    servingsFor: 'noin',
    hours: 't|tunti|tuntia',
    minutes: 'minuutti|minuuttia',
    units: `ruokalusikallista|ruokalusikallinen|rkl|teelusikallista|teelusikallinen|tl|ripaus|ripausta|pussi|pussia|kynsi|kynttä|viipale|viipaletta|lasi|lasia|kuppi|kuppia|purkki|purkkia|hiukan|${METRIC}`,
  }),
  fra: pack({
    ingredients: 'ingrédients',
    preparation: 'préparation',
    cooking: 'cuisson',
    steps: 'étapes|instructions|réalisation',
    prepTime: 'temps de préparation|préparation',
    cookTime: 'temps de cuisson|cuisson',
    servingsFor: 'pour',
    hours: 'heure|heures',
    minutes: 'minute|minutes',
    units: `cuillères à soupe|cuillère à soupe|cuill. à soupe|cuil. à soupe|c. à soupe|cuill. à s.|cuil. à s.|c. à s.|cuillères à café|cuillère à café|cuill. à café|cuil. à café|c. à café|cuill. à c.|cuil. à c.|c. à c.|pincées|pincée|sachets|sachet|gousses|gousse|tranches|tranche|verres|verre|zestes|zeste|tasses|tasse|pots|pot|un peu|${METRIC}`,
    partitives: "de |d'|d’",
  }),
  deu: pack({
    ingredients: 'zutaten',
    preparation: 'vorbereitung',
    cooking: 'kochen|backen',
    steps: 'zubereitung|anleitung|schritte',
    prepTime:
      'vorbereitungszeit|zubereitungszeit|arbeitszeit|vorbereitung|zubereitung',
    cookTime: 'kochzeit|backzeit|garzeit',
    servingsFor: 'für',
    hours: 'std|stunde|stunden',
    minutes: 'minute|minuten',
    units: `esslöffel|el|teelöffel|tl|prisen|prise|päckchen|pck.|zehen|zehe|scheiben|scheibe|gläser|glas|tassen|tasse|dosen|dose|becher|bund|etwas|${METRIC}`,
  }),
  ita: pack({
    ingredients: 'ingredienti',
    preparation: 'preparazione',
    cooking: 'cottura',
    steps: 'procedimento|istruzioni|passaggi',
    prepTime: 'tempo di preparazione|preparazione',
    cookTime: 'tempo di cottura|cottura',
    servingsFor: 'per',
    hours: 'ora|ore',
    minutes: 'minuto|minuti',
    units: `cucchiaini|cucchiaino|cucchiai|cucchiaio|pizzico|bustine|bustina|spicchi|spicchio|fette|fetta|bicchieri|bicchiere|tazze|tazza|scorza|vasetti|vasetto|un po'|${METRIC}`,
    partitives: "di |d'|d’",
  }),
  pol: pack({
    ingredients: 'składniki',
    preparation: 'przygotowanie',
    cooking: 'gotowanie|pieczenie',
    steps: 'sposób przygotowania|wykonanie|instrukcje|kroki',
    prepTime: 'czas przygotowania|przygotowanie',
    cookTime: 'czas gotowania|czas pieczenia|gotowanie|pieczenie',
    servingsFor: 'dla|na',
    hours: 'godz|godzina|godziny|godzin',
    minutes: 'minuta|minuty|minut',
    units: `łyżeczki|łyżeczka|łyżeczek|łyżki|łyżka|łyżek|szczypty|szczypta|szczypt|opakowania|opakowanie|ząbki|ząbek|ząbków|plastry|plastrów|plaster|szklanki|szklanka|szklanek|puszki|puszka|słoik|trochę|dag|${METRIC}`,
  }),
  por: pack({
    ingredients: 'ingredientes',
    preparation: 'preparação|preparo',
    cooking: 'cozedura|cozimento',
    steps: 'modo de preparo|modo de preparação|instruções|passos',
    prepTime: 'tempo de preparação|tempo de preparo|preparação|preparo',
    cookTime: 'tempo de cozedura|tempo de cozimento|cozedura|cozimento',
    servingsFor: 'para',
    hours: 'hora|horas',
    minutes: 'minuto|minutos',
    units: `colheres de sopa|colher de sopa|c. de sopa|colheres de chá|colher de chá|c. de chá|pitadas|pitada|saquetas|saqueta|pacotes|pacote|dentes|dente|fatias|fatia|copos|copo|chávenas|chávena|xícaras|xícara|raspa|latas|lata|um pouco|${METRIC}`,
    partitives: "de |d'|d’",
  }),
  ron: pack({
    ingredients: 'ingrediente',
    preparation: 'preparare|pregătire',
    cooking: 'gătire|coacere|fierbere',
    steps: 'mod de preparare|instrucțiuni|pași',
    prepTime: 'timp de preparare|timp de pregătire|preparare|pregătire',
    cookTime: 'timp de gătire|timp de coacere|gătire|coacere',
    servingsFor: 'pentru',
    hours: 'oră|ore',
    minutes: 'minut|minute',
    units: `lingurițe|linguriță|linguri|lingură|vârf de cuțit|praf|plicuri|plic|căței|cățel|felii|felie|pahare|pahar|căni|cană|coajă|borcane|borcan|puțin|${METRIC}`,
    partitives: 'de ',
  }),
  rus: pack({
    ingredients: 'ингредиенты|продукты',
    preparation: 'подготовка',
    cooking: 'варка|выпечка',
    steps: 'способ приготовления|приготовление|инструкция|шаги',
    prepTime: 'время подготовки|подготовка',
    cookTime: 'время приготовления|время готовки|варка|выпечка',
    servingsFor: 'для|на',
    hours: 'ч|час|часа|часов',
    minutes: 'мин|минута|минуты|минут',
    units:
      'столовые ложки|столовая ложка|столовых ложек|ст. л.|чайные ложки|чайная ложка|чайных ложек|ч. л.|щепотки|щепотка|пакетиков|пакетика|пакетик|зубчиков|зубчика|зубчик|ломтиков|ломтика|ломтик|стаканов|стакана|стакан|чашки|чашка|цедра|банки|банка|немного|кг|мг|г|мл|л',
  }),
  spa: pack({
    ingredients: 'ingredientes',
    preparation: 'preparación',
    cooking: 'cocción|horneado',
    steps: 'elaboración|modo de preparación|instrucciones|pasos',
    prepTime: 'tiempo de preparación|preparación',
    cookTime: 'tiempo de cocción|cocción|horneado',
    servingsFor: 'para',
    hours: 'hora|horas',
    minutes: 'minuto|minutos',
    units: `cucharaditas|cucharadita|cdta.|cucharadas|cucharada|cda.|pizcas|pizca|sobres|sobre|dientes|diente|rebanadas|rebanada|lonchas|loncha|vasos|vaso|tazas|taza|ralladura|botes|bote|latas|lata|un poco|${METRIC}`,
    partitives: 'de ',
  }),
  swe: pack({
    ingredients: 'ingredienser',
    preparation: 'förberedelse|förberedelser',
    cooking: 'tillagning|gräddning',
    steps: 'gör så här|instruktioner|steg',
    prepTime: 'förberedelsetid|förberedelse',
    cookTime: 'tillagningstid|koktid|gräddningstid|tillagning',
    servingsFor: 'för',
    hours: 'tim|timme|timmar',
    minutes: 'minut|minuter',
    units: `matskedar|matsked|msk.|teskedar|tesked|tsk.|krm|nypor|nypa|påsar|påse|klyftor|klyfta|skivor|skiva|glas|koppar|kopp|burkar|burk|lite|${METRIC}`,
  }),
  ukr: pack({
    ingredients: 'інгредієнти|продукти|складники',
    preparation: 'підготовка',
    cooking: 'варіння|випікання',
    steps: 'спосіб приготування|приготування|інструкція|кроки',
    prepTime: 'час підготовки|підготовка',
    cookTime: 'час приготування|час випікання|варіння|випікання',
    servingsFor: 'для|на',
    hours: 'год|година|години|годин',
    minutes: 'хв|хвилина|хвилини|хвилин',
    units:
      'столові ложки|столова ложка|столових ложок|ст. л.|чайні ложки|чайна ложка|чайних ложок|ч. л.|щіпки|щіпка|пучка|пакетиків|пакетики|пакетик|зубчиків|зубчики|зубчик|скибки|скибка|склянки|склянка|склянок|чашки|чашка|банки|банка|трохи|кг|мг|г|мл|л',
  }),
} satisfies Record<string, LanguagePack>;

export type Language = keyof typeof LANGUAGES;
