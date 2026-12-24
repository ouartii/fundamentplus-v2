// Chatbot van FundamentPlus: teksten, lokale antwoorden (zonder AI) en noodherkenning.
// Alle antwoorden komen uit de bestaande content van de site; niets toevoegen wat FundamentPlus niet zelf zegt.

import { AMB, DAG, HOME, JEUGDSTEM, KLACHT, SITE, WERKEN, WONEN } from "./site";

export type ChatLink = { label: string; to?: string; href?: string };
export type ChatAction = "aanmelding" | "kennismaking" | "aanbod" | "contact" | "bellen" | "vacatures";

export const BOT = {
  name: "FundamentPlus",
  subtitle: "Digitale assistent · altijd bereikbaar",
  welcome: "Hoi! Ik ben de digitale assistent van FundamentPlus. Waarmee kan ik je helpen?",
  privacyNote: "Deel geen persoonlijke gegevens in vrije vragen. Gesprekken worden geanonimiseerd bewaard.",
  unknown: `Daar kan ik op onze website geen antwoord op vinden. Bel ons op ${SITE.phone}, of stel je vraag via het contactformulier.`,
  suggest: `Ik weet niet precies wat je bedoelt. Gaat je vraag over een van deze onderwerpen? Staat je vraag er niet bij, bel ons dan op ${SITE.phone} of gebruik het contactformulier.`,
  error: `Er ging iets mis. Bel ons op ${SITE.phone}, of gebruik het contactformulier.`,
};

export const ACTION_LINKS: Record<ChatAction, ChatLink> = {
  aanmelding: { label: "Aanmelden" },
  kennismaking: { label: "Plan een kennismaking" },
  aanbod: { label: "Bekijk ons aanbod", to: "/#aanbod" },
  contact: { label: "Contactformulier", to: "/contact/" },
  bellen: { label: `Bel ${SITE.phone}`, href: SITE.phoneHref },
  vacatures: { label: "Werken bij", to: "/werken-bij/" },
};

// --- Noodherkenning (ook in vrije vragen in andere talen) ---------------------
export const EMERGENCY_RE =
  /\b(nood(geval|situatie)?|onveilig|niet (meer )?veilig|gevaar|in gevaar|bedreig\w*|mishandel\w*|geweld|misbruik|uitbuit\w*|weggelopen|emergency|unsafe|danger|abuse|violence)\b/i;
export const SELFHARM_RE =
  /(su[iï]cid\w*|zelfmoord|zelfdoding|niet meer leven|dood (wil|willen)|zelfbeschadig\w*|mezelf (pijn|iets aan)|kill myself|suicide|self[- ]?harm)/i;

export const EMERGENCY_TEXT = `Is er direct gevaar? Bel 112. Bij huiselijk geweld of kindermishandeling kun je gratis en dag en nacht bellen met Veilig Thuis: 0800-2000. FundamentPlus is bereikbaar op ${SITE.phone}.`;
export const SELFHARM_TEXT =
  "Denk je aan zelfdoding? Praat erover: bel 113 Zelfmoordpreventie op 0800-0113 (gratis, dag en nacht) of chat via 113.nl. Bij direct gevaar: bel 112.";
export const EMERGENCY_LINKS: ChatLink[] = [
  { label: "Bel 112", href: "tel:112" },
  { label: "Veilig Thuis 0800-2000", href: "tel:08002000" },
  { label: `Bel FundamentPlus ${SITE.phone}`, href: SITE.phoneHref },
];
export const SELFHARM_LINKS: ChatLink[] = [
  { label: "Bel 113: 0800-0113", href: "tel:08000113" },
  { label: "Bel 112", href: "tel:112" },
];

// --- Lokale antwoorden: snelknoppen en terugval als de AI niet beschikbaar is ---
export type Topic = { id: string; label: string; keys: string[]; text: string; links?: ChatLink[]; actions?: ChatAction[] };

const faq = (q: string) => HOME.faq.find((f) => f.q === q)?.a.join(" ") ?? "";

export const TOPICS: Topic[] = [
  {
    id: "voor-wie",
    label: "Voor wie is FundamentPlus?",
    keys: ["voor wie", "doelgroep", "jongeren", "jongvolwassenen", "leeftijd", "who", "age"],
    text: faq("Voor wie is FundamentPlus bedoeld?"),
    actions: ["kennismaking"],
  },
  {
    id: "aanbod",
    label: "Ons aanbod",
    keys: ["aanbod", "hulp", "begeleiding", "wat bieden", "diensten", "services", "help"],
    text: "FundamentPlus biedt woonbegeleiding (begeleid wonen en groepswonen), ambulante begeleiding thuis, op school of in de buurt, en dagbesteding met echte werkervaring.",
    links: [
      { label: "Woonbegeleiding", to: "/begeleid-wonen/" },
      { label: "Ambulante begeleiding", to: "/ambulante-begeleiding/" },
      { label: "Dagbesteding", to: "/dagbesteding/" },
    ],
  },
  {
    id: "wonen",
    label: "Begeleid wonen",
    keys: ["wonen", "woonbegeleiding", "begeleid wonen", "crisisplek", "groepswonen", "fase", "fases", "woonlocatie", "housing", "living"],
    text: `${WONEN.lead} We werken in drie fases: herstel, verantwoordelijkheid en zelfstandig wonen.`,
    links: [{ label: "Meer over woonbegeleiding", to: "/begeleid-wonen/" }],
    actions: ["aanmelding"],
  },
  {
    id: "ambulant",
    label: "Ambulante begeleiding",
    keys: ["ambulant", "thuis", "school", "buurt", "thuisbegeleiding", "home"],
    text: `${AMB.what.text} ${AMB.forWho.text}`,
    links: [{ label: "Meer over ambulante begeleiding", to: "/ambulante-begeleiding/" }],
    actions: ["kennismaking"],
  },
  {
    id: "dagbesteding",
    label: "Dagbesteding",
    keys: ["dagbesteding", "werkervaring", "dagprogramma", "structuur", "wasstraat", "daytime"],
    text: `${DAG.lead} ${DAG.practice.text}`,
    links: [{ label: "Meer over dagbesteding", to: "/dagbesteding/" }],
    actions: ["kennismaking"],
  },
  {
    id: "meiden",
    label: "Meidenspecifieke begeleiding",
    keys: ["meiden", "meisjes", "girls talk", "mensenhandel", "uitbuiting", "loverboy", "manipulatie"],
    text: AMB.girls.text.join(" "),
    links: [{ label: "Meer over Girls' Talk", to: "/ambulante-begeleiding/#meiden" }],
    actions: ["bellen"],
  },
  {
    id: "forensisch",
    label: "Forensische begeleiding",
    keys: ["forensisch", "justitie", "politie", "reclassering", "delict"],
    text: AMB.forensic.text.join(" "),
    links: [{ label: "Meer over forensische begeleiding", to: "/ambulante-begeleiding/#forensisch" }],
    actions: ["kennismaking"],
  },
  {
    id: "vergoeding",
    label: "Wordt het vergoed?",
    keys: ["kosten", "vergoed", "vergoeding", "indicatie", "jeugdwet", "wmo", "betalen", "prijs"],
    text: faq("Wordt de begeleiding vergoed?"),
    actions: ["kennismaking"],
  },
  {
    id: "aanmelden",
    label: "Aanmelden",
    keys: ["aanmeld", "inschrijv", "intake", "plaatsing", "apply", "register", "sign up"],
    text: `${faq("Hoe meld ik een jongere aan?")} Je kunt je hier in de chat aanmelden, of eerst een kennismaking plannen.`,
    actions: ["aanmelding", "kennismaking"],
  },
  {
    id: "locaties",
    label: "Woonlocaties",
    keys: ["locatie", "locaties", "woonlocatie", "woonlocaties", "waar", "almere", "haarlem", "zaanstad", "zwanenburg", "regio", "werkgebied"],
    text: `We hebben woonlocaties in ${WONEN.locations.map((l) => l.city).join(", ")}. We werken in ${SITE.regions.join(", ")}.`,
    links: [{ label: "Onze woonlocaties", to: "/begeleid-wonen/" }],
  },
  {
    id: "contact",
    label: "Contact & adres",
    keys: ["contact", "bellen", "telefoon", "nummer", "adres", "mail", "bereikbaar", "openingstijd", "kantoor", "phone", "address"],
    text: `Bel ons op ${SITE.phone} of mail naar ${SITE.email}. Ons kantoor is aan de ${SITE.street}, ${SITE.postal} ${SITE.city}. Er is altijd iemand bereikbaar, ook 's nachts.`,
    actions: ["bellen", "contact"],
  },
  {
    id: "werken",
    label: "Werken bij FundamentPlus",
    keys: ["vacature", "werken bij", "solliciteer", "baan", "job", "werk", "collega"],
    text: `We zoeken collega's voor deze functies: ${WERKEN.roles.join(", ")}. ${WERKEN.hours}, onder meer op onze 24-uurslocaties in Amsterdam en Almere.`,
    links: [{ label: "Werken bij FundamentPlus", to: "/werken-bij/" }],
    actions: ["vacatures"],
  },
  {
    id: "klacht",
    label: "Een klacht indienen",
    keys: ["klacht", "ontevreden", "complaint", "klachtenreglement"],
    text: `${KLACHT.lead} Je klacht komt binnen bij de directie en je krijgt binnen 3 weken een bevestiging. Je kunt ook terecht bij Klachtenportaal Zorg.`,
    links: [{ label: "Klachtenreglement", to: "/klachtenregelement/" }],
  },
  {
    id: "vertrouwenspersoon",
    label: "Vertrouwenspersoon",
    keys: ["vertrouwenspersoon", "jeugdstem", "onafhankelijk", "rechten"],
    text: `${JEUGDSTEM.lead} Bel gratis ${JEUGDSTEM.phone}.`,
    links: [
      { label: "Over JeugdStem", to: "/jeugdstem/" },
      { label: `Bel JeugdStem ${JEUGDSTEM.phone}`, href: JEUGDSTEM.phoneHref },
    ],
  },
];

export const QUICK_TOPICS = ["aanbod", "voor-wie", "vergoeding", "contact"];
