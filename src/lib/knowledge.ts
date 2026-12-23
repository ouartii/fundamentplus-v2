// Kennisbank voor de chatbot. De tekst van alle pagina's wordt bij de build uit de gerenderde
// HTML gehaald (scripts/kb-extract.mjs). Hier staan alleen de vaste gegevens die niet als lopende
// tekst op een pagina staan (adres, nummers, keurmerken, aanmelden via de chat).
import { CERTS, SITE, WONEN } from "../content/site";

export type KbChunk = { p: string; u: string; h: string; q?: string; t: string };

export function knowledgeIntro(): string {
  const s = SITE;
  return `# Organisatie
Naam: ${s.name}. Slogan: ${s.tagline}. Website: ${s.url}. Jeugdhulp voor jongeren en jongvolwassenen in ${s.regions.join(", ")}.
Pagina's: Woonbegeleiding /begeleid-wonen/, Ambulante begeleiding /ambulante-begeleiding/, Dagbesteding /dagbesteding/, Over ons /over-ons/, Werken bij /werken-bij/, Aanmelden /aanmelden/, Contact /contact/, Klachtenreglement /klachtenregelement/, JeugdStem /jeugdstem/, Privacybeleid /privacy/.`;
}

export function knowledgeBase(): KbChunk[] {
  const s = SITE;
  return [
    {
      p: "Contact",
      u: "/contact/",
      h: "Contactgegevens en bereikbaarheid",
      t: `Je bereikt FundamentPlus op ${s.phone} of via ${s.email}. Ons kantoor is aan de ${s.street}, ${s.postal} ${s.city}. Er is altijd iemand bereikbaar, ook 's nachts. Je kunt ook een bericht sturen via het contactformulier op de website.`,
    },
    {
      p: "Contact",
      u: "/contact/",
      h: "Noodgevallen",
      t: `Bij direct gevaar bel je 112. Bij huiselijk geweld of kindermishandeling kun je gratis en dag en nacht bellen met Veilig Thuis: 0800-2000. FundamentPlus is bereikbaar op ${s.phone}.`,
    },
    {
      p: "Over ons",
      u: "/over-ons/",
      h: "Erkenning en keurmerken",
      t: `FundamentPlus is ${CERTS.map((c) => c.alt).join("; ")}.`,
    },
    {
      p: "Woonbegeleiding",
      u: "/begeleid-wonen/",
      h: "Woonlocaties",
      t: `FundamentPlus heeft woonlocaties in: ${WONEN.locations.map((l) => `${l.city} (${l.setting.toLowerCase()})`).join("; ")}.`,
    },
    {
      p: "Aanmelden",
      u: "/aanmelden/",
      h: "Aanmelden via de chat",
      t: "Je kunt een jongere aanmelden via het aanmeldformulier op de website, of direct hier in de chat met dezelfde vragen. Je kunt ook eerst een kennismaking plannen. Zelf aanmelden kan ook, zonder verwijzer.",
    },
  ];
}
