import { z } from 'zod';
import type { Lang } from './site';

const text = z.string().trim().min(1).max(230).regex(/^[^<>\u0000-\u001f]+$/);
const subject = text.max(70).regex(/^[\p{L} ]+$/u);
const topic = z.strictObject({ title: text, intro: text, subject });
const section = z.strictObject({ title: text, points: z.array(text).length(3) });
const contract = z.strictObject({
  description: text, short: text, intro: text, action: text, subject, location: text, languages: text,
  copy: text, copied: text, select: text, heading: text, notes: text, notesLead: text, ask: text,
  topics: z.tuple([topic, topic, topic]), guide: z.tuple([section, section])
});
const content = {
  pl: {
    description: 'Kontakt z Piotrem Lichwałą / Vibrosław w sprawie pokazów, współpracy instytucjonalnej, wydarzeń polonijnych, mediów i partnerstw kulturalnych Veritas Humanum.',
    short: 'Kontakt w sprawie pokazów, współpracy instytucjonalnej, wydarzeń polonijnych, mediów i partnerstw kulturalnych.',
    intro: 'Porozmawiajmy o pokazie filmu, spotkaniu autorskim lub współpracy przy Twoim wydarzeniu.',
    action: 'Zapytaj o pokaz', subject: 'Zapytanie o pokaz', location: 'Greater Manchester, Wielka Brytania', languages: 'Polski i angielski',
    copy: 'Kopiuj adres e-mail', copied: 'Adres skopiowany', select: 'Zaznaczyłem adres. Skopiuj go z menu urządzenia.',
    heading: 'W jakiej sprawie piszesz?', notes: 'Co warto napisać w wiadomości?',
    notesLead: 'Na początek wystarczy krótki e-mail. Jeśli znasz już szczegóły, dopisz je do wiadomości.',
    ask: 'Masz inne pytanie?',
    topics: [
      { title: 'Pokaz dla instytucji', intro: 'Projekcje i zajęcia dla szkół, uczelni, muzeów i domów kultury.', subject: 'Zapytanie o pokaz instytucjonalny' },
      { title: 'Wydarzenie polonijne', intro: 'Spotkania i obchody rocznicowe w polskich klubach i szkołach za granicą.', subject: 'Program polonijny' },
      { title: 'Media i kuratorzy', intro: 'Wywiady, materiały prasowe, źródła i współpraca przy programach kulturalnych.', subject: 'Zapytanie medialne lub kuratorskie' }
    ],
    guide: [
      { title: 'Gdzie i dla kogo', points: ['Nazwa organizacji, miasto i kraj', 'Termin lub przedział dat i przewidywana publiczność', 'Wybrany projekt i język pokazu lub napisów'] },
      { title: 'Jak ma wyglądać spotkanie', points: ['Sam pokaz lub seans z rozmową z autorem na miejscu albo online', 'Warunki techniczne i potrzebne materiały edukacyjne', 'Plany promocji, obecność mediów i dodatkowe uwagi'] }
    ]
  },
  en: {
    description: 'Contact Piotr Lichwała / Vibrosław for screenings, institutional collaboration, Polish diaspora events, media enquiries and cultural partnerships within Veritas Humanum.',
    short: 'Contact for screenings, institutional collaboration, media enquiries, Polish diaspora events and cultural partnerships.',
    intro: 'Get in touch to arrange a film screening, invite me to speak or discuss a collaboration for your event.',
    action: 'Request a screening', subject: 'Screening enquiry', location: 'Greater Manchester, United Kingdom', languages: 'Polish and English',
    copy: 'Copy email address', copied: 'Address copied', select: 'Address selected. Use your device’s copy command.',
    heading: 'What would you like to discuss?', notes: 'What should I include in my email?',
    notesLead: 'A short email is enough to start. If you have any of these details, please include them.',
    ask: 'Have another question?',
    topics: [
      { title: 'Institutional screening', intro: 'Film screenings and educational programmes for schools, universities, museums and cultural centres.', subject: 'Institutional screening enquiry' },
      { title: 'Polish community event', intro: 'Talks and commemorations for Polish clubs, community groups and schools abroad.', subject: 'Polish diaspora programme' },
      { title: 'Media and curators', intro: 'Interviews, press materials, sources and partnerships for cultural programmes.', subject: 'Media or curatorial enquiry' }
    ],
    guide: [
      { title: 'Venue and audience', points: ['Organisation, city and country', 'Proposed date or period and expected audience', 'Project of interest and screening or subtitle languages'] },
      { title: 'Format and materials', points: ['A screening on its own or with a Q&A in person or online', 'Technical setup and any educational materials you need', 'Press coverage, promotion and any additional notes'] }
    ]
  }
};
export const contact = z.strictObject({pl: contract, en: contract}).parse(content) satisfies Record<Lang, z.infer<typeof contract>>;
