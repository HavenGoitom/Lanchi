// The fixed 35-item risk-awareness check (7 categories x 5 questions).
// Source: questions.json / questions_final.md supplied with the MASTER_PROMPT spec.
// English + Amharic wording come from the spec (the spec itself marks the Amharic
// as "not checked yet"). Afaan Oromo, Tigrinya, Somali and Afar are first-pass
// translations to match the rest of the app; a native speaker must review them
// before launch (see "Gaps your team must fill" in the MASTER_PROMPT spec).

export type AssessmentCategory =
  | "physical"
  | "emotional"
  | "threats"
  | "control"
  | "sexual"
  | "fear"
  | "safety";

export type AssessmentQuestion = {
  id: string;
  cat: AssessmentCategory;
  en: string;
  am: string;
  om: string;
  ti: string;
  so: string;
  aa: string;
  /** If answered above "Never", the danger flag is set (emergency help first). */
  critical: boolean;
  /** Three or more danger questions above "Never" means highRisk. */
  danger: boolean;
};

export const ASSESSMENT_CATEGORY_ORDER: AssessmentCategory[] = [
  "physical",
  "emotional",
  "threats",
  "control",
  "sexual",
  "fear",
  "safety",
];

export const ASSESSMENT_QUESTIONS: AssessmentQuestion[] = [
  // 1. Physical
  {
    id: "PH1", cat: "physical", critical: false, danger: false,
    en: "How often does your partner physically hurt you?",
    am: "ባልሽ ወይም አጋርሽ ምን ያህል ጊዜ በአካል ይጎዳሻል?",
    om: "Hiriyaan kee qaamaadhaan yeroo meeqa si miidha?",
    ti: "እቲ መጻምድትኺ ብኣካል ክንደይ ግዜ ይጎድኣኪ?",
    so: "Intee jeer lammaanahaagu jir ahaan ku dhaawacaa?",
    aa: "Ku bagul addá kollam waqdi si uduurusa?",
  },
  {
    id: "PH2", cat: "physical", critical: false, danger: false,
    en: "How often does he slap you?",
    am: "ባልሽ ወይም አጋርሽ ምን ያህል ጊዜ በጥፊ ይመታሻል?",
    om: "Yeroo meeqa kaballaan si rukuta?",
    ti: "ክንደይ ግዜ ብጥፍራ ይወቕዓኪ?",
    so: "Intee jeer uu ku dharbaaxaa?",
    aa: "Ku bagul kollam waqdi si gabatisa?",
  },
  {
    id: "PH3", cat: "physical", critical: false, danger: false,
    en: "How often does he push you, shake you, or throw something at you?",
    am: "ባልሽ ወይም አጋርሽ ምን ያህል ጊዜ ይገፋሻል፣ ያወዛውዝሻል ወይም ዕቃ ይወረውርብሻል?",
    om: "Yeroo meeqa si dhiibba, si raasaa, yookaan waan tokko sitti darbata?",
    ti: "ክንደይ ግዜ ይድፍኣኪ፣ ይናውጸኪ፣ ወይ ኣብ ልዕሊኺ ነገር ይድርብ?",
    so: "Intee jeer uu ku riixaa, ku ruxaa, ama wax ku soo tuuraa?",
    aa: "Ku bagul kollam waqdi si seeqa, si angayya, hinnay qumboo sih xaaqa?",
  },
  {
    id: "PH4", cat: "physical", critical: false, danger: false,
    en: "How often does he punch you with his fist or with something that could hurt you?",
    am: "ባልሽ ወይም አጋርሽ ምን ያህል ጊዜ በቡጢ ወይም ሊጎዳ በሚችል ዕቃ ይመታሻል?",
    om: "Yeroo meeqa kubeen yookaan waan si miidhuun si rukuta?",
    ti: "ክንደይ ግዜ ብኣጻብዕቱ ወይ ብዝጎድኣኪ ነገር ይወቕዓኪ?",
    so: "Intee jeer uu feer ama shay ku dhaawaci kara kugula daraa?",
    aa: "Ku bagul kollam waqdi gabaayak hinnay si udduruseh inki íl si oobisa?",
  },
  {
    id: "PH5", cat: "physical", critical: false, danger: false,
    en: "How often does he kick you, drag you, or beat you up?",
    am: "ባልሽ ወይም አጋርሽ ምን ያህል ጊዜ ይረግጥሻል፣ ይጎትትሻል ወይም ክፉኛ ይደበድብሻል?",
    om: "Yeroo meeqa si dhiita, si harkisa, yookaan si rukuta?",
    ti: "ክንደይ ግዜ ይረግጠኪ፣ ይጎትተኪ፣ ወይ ብሓይሊ ይወቕዓኪ?",
    so: "Intee jeer uu ku laadaa, ku jiidaa, ama si xun ku garaacaa?",
    aa: "Ku bagul kollam waqdi si loda, si gurra, hinnay si oobisa?",
  },

  // 2. Emotional
  {
    id: "EM1", cat: "emotional", critical: false, danger: false,
    en: "How often does your partner insult you or talk down to you?",
    am: "ባልሽ ወይም አጋርሽ ምን ያህል ጊዜ ይሰድብሻል ወይም ያንቋሽሽሻል?",
    om: "Yeroo meeqa si arrabsa yookaan si salphisa?",
    ti: "ክንደይ ግዜ ይጸርፈኪ ወይ የሕጽረኪ?",
    so: "Intee jeer uu ku aflagaadeeyaa ama ku fududaysaa?",
    aa: "Ku bagul kollam waqdi si xagra, hinnay si xixxigisa?",
  },
  {
    id: "EM2", cat: "emotional", critical: false, danger: false,
    en: "How often does your partner scream or curse at you?",
    am: "ባልሽ ወይም አጋርሽ ምን ያህል ጊዜ ይጮህብሻል ወይም ይራገምሻል?",
    om: "Yeroo meeqa sitti iyyee si abaara?",
    ti: "ክንደይ ግዜ ኣብ ልዕሊኺ ይጭርሕ ወይ ይረግም?",
    so: "Intee jeer uu kugu qayliyaa ama ku habaaraa?",
    aa: "Ku bagul kollam waqdi sih caagida, hinnay si abaara?",
  },
  {
    id: "EM3", cat: "emotional", critical: false, danger: false,
    en: "How often does he say or do something to humiliate you in front of others?",
    am: "ባልሽ ወይም አጋርሽ ምን ያህል ጊዜ በሰው ፊት ያዋርድሻል?",
    om: "Yeroo meeqa namoota duratti si xiqqeessa?",
    ti: "ክንደይ ግዜ ኣብ ቅድሚ ሰባት የዋርደኪ?",
    so: "Intee jeer uu dadka hortiisa kugu bahdilaacaa?",
    aa: "Ku bagul kollam waqdi sinam foocat si xixxibisa?",
  },
  {
    id: "EM4", cat: "emotional", critical: false, danger: false,
    en: "How often do arguments with your partner leave you feeling down or bad about yourself?",
    am: "ከባልሽ ወይም ከአጋርሽ ጋር ስትጨቃጨቁ ምን ያህል ጊዜ ዝቅ ያለ ወይም መጥፎ ስሜት ይሰማሻል?",
    om: "Yeroo meeqa walitti bu'iinsa hiriyaa kee waliin gadduu yookaan of badaaduu sitti dhaga'ama?",
    ti: "ክንደይ ግዜ ምስ መጻምድትኺ ምስ ትበኣስሱ ትሕት ኢልኪ ወይ ጽቡቕ ዘይብልኪ ይስምዓኪ?",
    so: "Intee jeer muranka lammaanahaagu kaga tago adiga oo murugaysan ama isku xun?",
    aa: "Ku bagul lá si esaawal ayyabeh sattaana hinnay umaane si naqabuy kollam waqdi?",
  },
  {
    id: "EM5", cat: "emotional", critical: false, danger: false,
    en: "How often does your partner abuse you emotionally?",
    am: "ባልሽ ወይም አጋርሽ ምን ያህል ጊዜ ስሜትሽን ይጎዳል?",
    om: "Yeroo meeqa miidhaa yaadaa si irratti raawwata?",
    ti: "ክንደይ ግዜ ብስምዒት ይጎድኣኪ?",
    so: "Intee jeer uu shucuur ahaan ku xadgudbaa?",
    aa: "Ku bagul kollam waqdi lubwantó si uddurusa?",
  },

  // 3. Threats
  {
    id: "TH1", cat: "threats", critical: false, danger: false,
    en: "How often does your partner threaten you with harm?",
    am: "ባልሽ ወይም አጋርሽ ምን ያህል ጊዜ ጉዳት እንደሚያደርስብሽ ያስፈራራሻል?",
    om: "Yeroo meeqa miidhaa sitti dhagaasisuun si sodaachisa?",
    ti: "ክንደይ ግዜ ብጉድኣት የፍርሀኪ?",
    so: "Intee jeer uu waxyeello kugu hanjabaa?",
    aa: "Ku bagul kollam waqdi udurru si meesisá?",
  },
  {
    id: "TH2", cat: "threats", critical: false, danger: false,
    en: "How often does he threaten to hurt or harm you or someone you care about?",
    am: "ባልሽ ወይም አጋርሽ ምን ያህል ጊዜ አንቺን ወይም የምትወጂውን ሰው እንደሚጎዳ ያስፈራራል?",
    om: "Yeroo meeqa si yookaan nama jaallattu miidhuu sitti himuun si sodaachisa?",
    ti: "ክንደይ ግዜ ንዓኪ ወይ ንዝትፈትውዮ ሰብ ከተጉዕ ኢሉ የፍርሀኪ?",
    so: "Intee jeer uu adiga ama qof aad danaynayso waxyeello u hanjabaa?",
    aa: "Ku bagul kollam waqdi si hinnay koo kaxxa kak tani num uduru si meesisá?",
  },
  {
    id: "TH3", cat: "threats", critical: false, danger: false,
    en: "How often does he scare or intimidate you?",
    am: "ባልሽ ወይም አጋርሽ ምን ያህል ጊዜ ያስፈራሻል ወይም ያሸብርሻል?",
    om: "Yeroo meeqa si sodaachisa yookaan si rifaachisa?",
    ti: "ክንደይ ግዜ የፍርሀኪ ወይ የሸብረኪ?",
    so: "Intee jeer uu ku cabsiyaa ama ku baqdin geliyaa?",
    aa: "Ku bagul kollam waqdi si meesisa hinnay si baggisa?",
  },
  {
    id: "TH4", cat: "threats", critical: true, danger: false,
    en: "How often does he threaten to kill you?",
    am: "ባልሽ ወይም አጋርሽ ምን ያህል ጊዜ እንደሚገድልሽ ያስፈራራሻል?",
    om: "Yeroo meeqa si ajjeesuu sitti himuun si sodaachisa?",
    ti: "ክንደይ ግዜ ክትቅተልኪ ኢሉ የፍርሀኪ?",
    so: "Intee jeer uu dil kugu hanjabaa?",
    aa: "Ku bagul kollam waqdi si qida si meesisá?",
  },
  {
    id: "TH5", cat: "threats", critical: false, danger: false,
    en: "How often does he threaten to harm your children?",
    am: "ባልሽ ወይም አጋርሽ ምን ያህል ጊዜ ልጆችሽን እንደሚጎዳ ያስፈራራል?",
    om: "Yeroo meeqa ijoollee kee miidhuu sitti himuun si sodaachisa?",
    ti: "ክንደይ ግዜ ንደቅኺ ከጉዕ ኢሉ የፍርሀኪ?",
    so: "Intee jeer uu carruurtaada waxyeello u hanjabaa?",
    aa: "Ku bagul kollam waqdi ku qunxaanu uduru si meesisá?",
  },

  // 4. Control
  {
    id: "CO1", cat: "control", critical: false, danger: false,
    en: "How often is he jealous or angry if you talk to other men?",
    am: "ባልሽ ወይም አጋርሽ ምን ያህል ጊዜ ከሌሎች ወንዶች ጋር ስታወሪ ይቀናል ወይም ይናደዳል?",
    om: "Yeroo meeqa dhiirota biroo waliin yoo dubbattu hinaaffaa yookaan aartee?",
    ti: "ክንደይ ግዜ ምስ ካልኦት ሰብኡት ምስ ትዘቲቲ ይቕንኣ ወይ ይቝጣዕ?",
    so: "Intee jeer uu masayraa ama cadhoodaa marka aad ragga kale la hadasho?",
    aa: "Ku bagul kollam waqdi numtin mâryan luk axawaytaah si macaasa hinnay si aysatti?",
  },
  {
    id: "CO2", cat: "control", critical: false, danger: false,
    en: "How often does he wrongly accuse you of being unfaithful?",
    am: "ባልሽ ወይም አጋርሽ ምን ያህል ጊዜ ያለ ምክንያት ታማኝ እንዳልሆንሽ ይከስሻል?",
    om: "Yeroo meeqa sababa malee amanamuu dhiistee jettii si himata?",
    ti: "ክንደይ ግዜ ብዘይ ምኽንያት ኣማኒ ኣይኰንኪን ኢሉ ይኸስሰኪ?",
    so: "Intee jeer uu si qaldan ku eedeeyaa in aad khiyaanaysay?",
    aa: "Ku bagul kollam waqdi sabaabak sinni daacila si elle kallaassa?",
  },
  {
    id: "CO3", cat: "control", critical: false, danger: false,
    en: "How often does he not allow you to meet your female friends?",
    am: "ባልሽ ወይም አጋርሽ ምን ያህል ጊዜ ሴት ጓደኞችሽን እንዳታገኚ ይከለክልሻል?",
    om: "Yeroo meeqa hiriyoota dubartootaa kee waliin akka wal argitan hin hayyamnu?",
    ti: "ክንደይ ግዜ ምስ ኣዕሩኽትኺ ኣንስቲ ክትራኸቢ ኣይፈቕደልኪን?",
    so: "Intee jeer uu kuu diidaa in aad la kulanto saaxiibbadaada dumar ah?",
    aa: "Ku bagul kollam waqdi ku kacalto araat luk itta geyaanam si kah waassa?",
  },
  {
    id: "CO4", cat: "control", critical: false, danger: false,
    en: "How often does he try to limit your contact with your family?",
    am: "ባልሽ ወይም አጋርሽ ምን ያህል ጊዜ ከቤተሰብሽ ጋር ያለሽን ግንኙነት ለመገደብ ይሞክራል?",
    om: "Yeroo meeqa maatii kee waliin walqunnamtii kee daangessuuf carraaqa?",
    ti: "ክንደይ ግዜ ምስ ስድራቤትኺ ዘሎኪ ርክብ ከጽብቦ ይፍትን?",
    so: "Intee jeer uu xiriirka aad la leedahay qoyskaaga xaddidaa?",
    aa: "Ku bagul kollam waqdi ku buqré luk itta gexxaanam si kah xaddiday?",
  },
  {
    id: "CO5", cat: "control", critical: false, danger: false,
    en: "How often does he insist on knowing where you are at all times?",
    am: "ባልሽ ወይም አጋርሽ ምን ያህል ጊዜ ሁልጊዜ የት እንዳለሽ ማወቅ ይጠይቃል?",
    om: "Yeroo meeqa yeroo hunda eessaa jirtu beekuu gaafata?",
    ti: "ክንደይ ግዜ ኩሉ ግዜ ኣበይ ከም ዘለኺ ክፈልጥ ይሓትት?",
    so: "Intee jeer uu ku adkaystaa in uu ogaado meesha aad joogto marka kasta?",
    aa: "Ku bagul kollam waqdi innih baaqat eexxek si kah essera?",
  },

  // 5. Sexual
  {
    id: "SX1", cat: "sexual", critical: false, danger: false,
    en: "How often does he physically force you to have sex when you do not want to?",
    am: "ባልሽ ወይም አጋርሽ ምን ያህል ጊዜ ባትፈልጊም በኃይል ወሲብ እንድትፈጽሚ ያስገድድሻል?",
    om: "Yeroo meeqa yoo fedhii hin qabaanne humnaan saalqunnamtii sireessu si dirqisiisa?",
    ti: "ክንደይ ግዜ ብዘይፍትወትኪ ብሓይሊ ጾታዊ ርክብ ክትገብሪ ይድርኸኪ?",
    so: "Intee jeer uu xoog kugula galmoodaa marka aad rabin?",
    aa: "Ku bagul kollam waqdi wantâ kal si kak fayxiinnah humaan si galmita?",
  },
  {
    id: "SX2", cat: "sexual", critical: false, danger: false,
    en: "How often does he force you, with threats or in any other way, to do sexual acts you do not want to do?",
    am: "ባልሽ ወይም አጋርሽ ምን ያህል ጊዜ ባትፈልጊም በማስፈራራት ወይም በሌላ መንገድ ወሲባዊ ድርጊት እንድትፈጽሚ ያስገድድሻል?",
    om: "Yeroo meeqa sodaachisuun yookaan karaa biraan hojii saalqunnamtii hin barbaanne akka hojjettu si dirqisiisa?",
    ti: "ክንደይ ግዜ ብፍርሒ ወይ ብኻልእ መገዲ ዘይትደልይዮ ጾታዊ ተግባር ክትገብሪ ይድርኸኪ?",
    so: "Intee jeer uu hanjabaad ama si kale ku qasbaa in aad sameyso falal galmo oo aad rabin?",
    aa: "Ku bagul kollam waqdi meeysi hinnay aka gitaan waam si kah fayxiinnah galtó si kah abisa?",
  },
  {
    id: "SX3", cat: "sexual", critical: false, danger: false,
    en: "How often does he physically force you to do any other sexual act you do not want to do?",
    am: "ባልሽ ወይም አጋርሽ ምን ያህል ጊዜ ባትፈልጊም ሌላ ወሲባዊ ድርጊት በኃይል እንድትፈጽሚ ያስገድድሻል?",
    om: "Yeroo meeqa hojii saalqunnamtii biraa hin barbaanne humnaan akka hojjettu si dirqisiisa?",
    ti: "ክንደይ ግዜ ብሓይሊ ካልእ ዘይትደልይዮ ጾታዊ ተግባር ክትገብሪ ይድርኸኪ?",
    so: "Intee jeer uu xoog ku qasbaa in aad sameyso fal galmo oo kale oo aad rabin?",
    aa: "Ku bagul kollam waqdi aka galto si kak fayxiinnah humaan si kah abisa?",
  },
  {
    id: "SX4", cat: "sexual", critical: false, danger: false,
    en: "How often do you have sex because you are afraid of what he might do?",
    am: "የሚያደርገውን ስለፈራሽ ብቻ ምን ያህል ጊዜ ወሲብ ትፈጽሚያለሽ?",
    om: "Waan inni godhu sodaachuu keetiin yeroo meeqa saalqunnamtii raawwatta?",
    ti: "ክንደይ ግዜ እንታይ ከም ዝገብር ስለ ዝፈርሕኪ ጾታዊ ርክብ ትገብሪ?",
    so: "Intee jeer aad galmooto sababtoo ah waxa uu sameyn karo ayaad ka baqdaa?",
    aa: "Ku bagul abi innah meeysi kak qajjibilittaah kollam waqdi galto abta?",
  },
  {
    id: "SX5", cat: "sexual", critical: false, danger: false,
    en: "How often does he force you to do a sexual act that you find degrading or humiliating?",
    am: "ባልሽ ወይም አጋርሽ ምን ያህል ጊዜ አዋራጅ ወይም የሚያሳፍር ወሲባዊ ድርጊት እንድትፈጽሚ ያስገድድሻል?",
    om: "Yeroo meeqa hojii saalqunnamtii salphisaa yookaan qaanii ta'e akka hojjettu si dirqisiisa?",
    ti: "ክንደይ ግዜ ዘዋርድ ወይ ዘሓፍር ጾታዊ ተግባር ክትገብሪ ይድርኸኪ?",
    so: "Intee jeer uu ku qasbaa in aad sameyso fal galmo oo aad u aragto mid bahdilaac ama ceeb ah?",
    aa: "Ku bagul kollam waqdi xixxibtó hinnay qasá kak geytimta galto si kah abisa?",
  },

  // 6. Fear
  {
    id: "FE1", cat: "fear", critical: false, danger: false,
    en: "How often are you afraid of your partner?",
    am: "ባልሽን ወይም አጋርሽን ምን ያህል ጊዜ ትፈሪያለሽ?",
    om: "Yeroo meeqa hiriyaa kee sodaatta?",
    ti: "ክንደይ ግዜ ካብ መጻምድትኺ ትፈርሂ?",
    so: "Intee jeer aad ka baqdaa lammaanahaaga?",
    aa: "Ku bagul kollam waqdi kak meesitta?",
  },
  {
    id: "FE2", cat: "fear", critical: false, danger: false,
    en: "How often do you feel frightened by what your partner says or does?",
    am: "ባልሽ ወይም አጋርሽ በሚናገረው ወይም በሚያደርገው ነገር ምን ያህል ጊዜ ትፈሪያለሽ?",
    om: "Waan hiriyaan kee jedhu yookaan godhuun yeroo meeqa rifaatta?",
    ti: "ክንደይ ግዜ ብዝዛረቦ ወይ ብዝገብሮ መጻምድትኺ ትሸብሪ?",
    so: "Intee jeer aad ka naxdaa waxa lammaanahaagu yidhaahdo ama sameeyo?",
    aa: "Ku bagul ittam hinnay abah waytam kollam waqdi kak meesitta?",
  },
  {
    id: "FE3", cat: "fear", critical: false, danger: false,
    en: "How often is there a lot of tension in your relationship?",
    am: "በግንኙነታችሁ ውስጥ ምን ያህል ጊዜ ብዙ ውጥረት ይኖራል?",
    om: "Hariiroo keessan keessatti yeroo meeqa dhiphina guddaa jira?",
    ti: "ኣብ ርክብኩም ክንደይ ግዜ ብዙሕ ጭንቀት ይህሉ?",
    so: "Intee jeer ay xiriirkiinnu kacsanaan badan leeyahay?",
    aa: "Sin garwaagadá addat kollam waqdi kaxxa dukkantó tani?",
  },
  {
    id: "FE4", cat: "fear", critical: false, danger: true,
    en: "How often has the violence become more frequent or worse in the last 6 months?",
    am: "ባለፉት 6 ወራት ውስጥ ጥቃቱ ምን ያህል ጊዜ እየበዛ ወይም እየባሰ መጥቷል?",
    om: "Ji'oota 6 darban keessatti jibbiin yeroo meeqa baay'atee yookaan hamaate?",
    ti: "ኣብ ዝሓለፉ 6 ኣዋርሕ ዓመጻ ክንደይ ግዜ ተደጋጊሙ ወይ ኣመኸረ?",
    so: "Intee jeer ay rabshadu soo noqnoqotay ama ka sii dartay 6dii bilood ee la soo dhaafay?",
    aa: "6 alsitteh addat kollam waqdi xagana kaxxaayte hinnay qaxumeh?",
  },
  {
    id: "FE5", cat: "fear", critical: true, danger: true,
    en: "How often do you feel that he could kill you?",
    am: "ሊገድልሽ እንደሚችል ምን ያህል ጊዜ ይሰማሻል?",
    om: "Si ajjeesuu kan danda'u natti dhaga'ama jedhii yeroo meeqa itti dhaga'ama?",
    ti: "ክቐትለኪ ይኽእል ኢልኪ ክንደይ ግዜ ይስምዓኪ?",
    so: "Intee jeer aad dareento in uu ku dili karo?",
    aa: "Si qidam duddah inki migaaq kollam waqdi sitta?",
  },

  // 7. Safety
  {
    id: "SA1", cat: "safety", critical: true, danger: true,
    en: "How often does he use a weapon against you or threaten you with one?",
    am: "ባልሽ ወይም አጋርሽ ምን ያህል ጊዜ መሣሪያ ተጠቅሞብሻል ወይም በመሣሪያ አስፈራርቶሻል?",
    om: "Yeroo meeqa meeshaa waraanaa sitti fayyadama yookaan sitti sodaachisee?",
    ti: "ክንደይ ግዜ ኣጽዋር ተጠቒሙ ወይ ብኣጽዋር ኣፍሪሁኪ?",
    so: "Intee jeer uu hub kugula dhaqmaa ama hub kugu hanjabaa?",
    aa: "Ku bagul kollam waqdi biil si kak faatisa hinnay biil si kah beesisa?",
  },
  {
    id: "SA2", cat: "safety", critical: true, danger: true,
    en: "How often does he try to strangle, choke or burn you?",
    am: "ባልሽ ወይም አጋርሽ ምን ያህል ጊዜ ሊያንቅሽ ወይም ሊያቃጥልሽ ይሞክራል?",
    om: "Yeroo meeqa si hagoogsuu, si hargansuu yookaan si gubuu carraaqa?",
    ti: "ክንደይ ግዜ ክትሓንቀቂ፣ ከተዕርር ወይ ከተቓጽል ይፍትን?",
    so: "Intee jeer uu isku dayaa in uu ku ceejiyo, ku margado, ama ku gubto?",
    aa: "Ku bagul kollam waqdi sinkil sih, hinnay si gub sih, si kah xiqa?",
  },
  {
    id: "SA3", cat: "safety", critical: false, danger: true,
    en: "How often is he violently and constantly jealous of you?",
    am: "ባልሽ ወይም አጋርሽ ምን ያህል ጊዜ በኃይል በተሞላ መንገድ ከመጠን በላይ ይቀናብሻል?",
    om: "Yeroo meeqa humnaan fi yeroo hunda innaaffaa?",
    ti: "ክንደይ ግዜ ብሓይሊ ኩሉ ግዜ ይቕንኣ?",
    so: "Intee jeer uu si xoog leh oo joogto ah ku maseyraa?",
    aa: "Ku bagul kollam waqdi qiyar xaganaay inkih si macaasa?",
  },
  {
    id: "SA4", cat: "safety", critical: false, danger: false,
    en: "How often does he follow or spy on you, leave threatening messages, destroy your property, or call you when you do not want him to?",
    am: "ባልሽ ወይም አጋርሽ ምን ያህል ጊዜ ይከታተልሻል፣ የሚያስፈራራ መልእክት ይልክብሻል፣ ንብረትሽን ያበላሻል ወይም ባትፈልጊ ይደውልልሻል?",
    om: "Yeroo meeqa si hordofa, si oggeessa, sanada sodaachisaa siif godha, qabeenya kee balleessa, yookaan yeroo hin barbaanne si bilbila?",
    ti: "ክንደይ ግዜ ይስዕበኪ፣ ይሰሕሰኪ፣ ዘፍርህ መልእኽቲ ይልእኸልኪ፣ ንብረትኺ የጥፍእ፣ ወይ ብዘይ ፍቓድኪ ይድውለልኪ?",
    so: "Intee jeer uu ku daba socdaa, ku basaasaa, fariimo hanjabaad kuu reebaa, hantidaada burburiyaa, ama marka aad rabin ku soo wacaa?",
    aa: "Ku bagul kollam waqdi si katay, si fisisa, meesi tira si kah teetrisa, ku maal sih bayisa, hinnay si kah faxximtawayt si caba?",
  },
  {
    id: "SA5", cat: "safety", critical: false, danger: false,
    en: "How often has he threatened or tried to kill himself?",
    am: "ባልሽ ወይም አጋርሽ ምን ያህል ጊዜ ራሱን እንደሚያጠፋ ተናግሯል ወይም ሞክሯል?",
    om: "Yeroo meeqa of ajjeesuu sitti himee yookaan carraaqee?",
    ti: "ክንደይ ግዜ ርእሱ ከቕትል ኢሉ ተዛሪቡ ወይ ፈቲኑ?",
    so: "Intee jeer uu is dili doonaa ku hanjabay ama isku dayay?",
    aa: "Ku bagul kollam waqdi isih qida sih faaticise hinnay xiqeh?",
  },
];
