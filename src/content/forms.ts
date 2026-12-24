// Velden van alle formulieren. Gedeeld door de formulieren op de site en de chatbot.
import type { FormKind } from "../lib/sendForm";

export type Field = {
  name: string;
  label: string;
  type?: "text" | "email" | "tel" | "date" | "time" | "textarea" | "file" | "radio";
  required?: boolean;
  autoComplete?: string;
  half?: boolean;
  options?: string[];
  hint?: string;
};
const BASE: Field[] = [
  { name: "voornaam", label: "Voornaam", required: true, autoComplete: "given-name", half: true },
  { name: "achternaam", label: "Achternaam", required: true, autoComplete: "family-name", half: true },
  { name: "email", label: "E-mailadres", type: "email", required: true, autoComplete: "email", half: true },
  { name: "telefoon", label: "Telefoonnummer", type: "tel", autoComplete: "tel", half: true },
];

export const FIELDS: Record<FormKind, Field[]> = {
  contact: [...BASE, { name: "bericht", label: "Bericht", type: "textarea", required: true }],
  aanmelden: [
    { name: "voornaam", label: "Voornaam jongere", required: true, half: true },
    { name: "achternaam", label: "Achternaam jongere", required: true, half: true },
    { name: "geboortedatum", label: "Geboortedatum", type: "date", half: true },
    { name: "telefoon", label: "Telefoonnummer", type: "tel", autoComplete: "tel", required: true, half: true },
    { name: "email", label: "E-mailadres", type: "email", autoComplete: "email", required: true },
    { name: "organisatie", label: "Naam organisatie", hint: "Als je via een organisatie aanmeldt", half: true },
    { name: "verwijzer", label: "Naam verwijzer", hint: "Niet verplicht", half: true },
    { name: "adres", label: "Adres", autoComplete: "street-address" },
    { name: "postcode", label: "Postcode", autoComplete: "postal-code", half: true },
    { name: "plaats", label: "Plaats", autoComplete: "address-level2", half: true },
    { name: "bericht", label: "Hulpvraag of bericht", type: "textarea" },
  ],
  sollicitatie: [
    ...BASE,
    { name: "functie", label: "Functie", options: ["Pedagogisch medewerker A", "Woonbegeleider", "Ambulant hulpverlener", "Gedragswetenschapper", "Open sollicitatie"] },
    { name: "bericht", label: "Motivatie", type: "textarea" },
    { name: "cv", label: "Cv (pdf of Word, max. 5 MB)", type: "file" },
  ],
  klacht: [
    ...BASE,
    { name: "adres", label: "Adres", autoComplete: "street-address" },
    { name: "postcode", label: "Postcode", autoComplete: "postal-code", half: true },
    { name: "plaats", label: "Woonplaats", autoComplete: "address-level2", half: true },
    { name: "voor", label: "Ik vul dit formulier in", type: "radio", options: ["voor mijzelf", "voor iemand anders"], required: true },
    { name: "bericht", label: "Informatie over de klacht", type: "textarea", required: true },
    { name: "gemeld", label: "Is de klacht al gemeld bij een medewerker? Zo ja, bij wie?" },
    { name: "datum", label: "Datum van de klacht", type: "date", half: true },
    { name: "tijd", label: "Tijdstip", type: "time", half: true },
    { name: "vertrouwenspersoon", label: "Wil je dat een vertrouwenspersoon de klacht afhandelt?", type: "radio", options: ["Ja", "Nee"] },
    { name: "oplossing", label: "Gewenste oplossing", type: "textarea" },
  ],
};

export const SUBMIT: Record<FormKind, string> = {
  contact: "Bericht versturen",
  aanmelden: "Aanmelding versturen",
  sollicitatie: "Sollicitatie versturen",
  klacht: "Klacht versturen",
};

