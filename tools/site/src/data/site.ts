import { z } from 'zod';

export const languages = ['pl', 'en'] as const;
export type Lang = typeof languages[number];
const address = z.string().regex(/^\/(?!\/)(?:[a-z0-9-]+\/)*(?:#[a-z0-9-]+)?$/);
const entry = z.tuple([z.string().min(1), address]);
const link = (pl: [string, string], en: [string, string]) =>
  ({ pl: entry.parse(pl), en: entry.parse(en) });

export const routes = {
  home: link(['Strona główna', '/pl/'], ['Home', '/']),
  cinema: link(['Światy albumów','/swiaty/'],['Album worlds','/worlds/']),
  worlds: link(['Wszystkie światy', '/pl/#worlds'], ['All worlds', '/#worlds']),
  raport: link(['Rap-Ort', '/rap-ort/pl/'], ['Rap-Ort', '/rap-ort/']),
  film: link(['Prawda Sumienia', '/rap-ort/prawda-sumienia/pl/'], ['Truth of Conscience', '/rap-ort/prawda-sumienia/']),
  sztab: link(['SZTAB', '/sztab/pl/'], ['SZTAB', '/sztab/']),
  between: link(['Między Wierszami', '/miedzy-wierszami/'], ['Between the Lines', '/between-the-lines/']),
  archive: link(['Archiwum','/archiwum/'],['Archive','/archive/']),
  studio: link(['Pracownia nauczyciela','/pracownia/'],['Teacher studio','/classroom/']),
  education: link(['Akademia','/edukacja/'],['Academy','/education/']),
  listening: link(['Słuchowiska','/sluchowiska/'],['Audio stories','/audio-stories/']),
  music: link(['Muzyka', '/music/pl/'], ['Music', '/music/']),
  institutions: link(['Dla instytucji', '/for-institutions/pl/'], ['For institutions', '/for-institutions/']),
  author: link(['Autor', '/authorial-profile/pl/'], ['Author', '/authorial-profile/']),
  press: link(['Dla mediów', '/press-recognition/pl/'], ['Press', '/press-recognition/']),
  contact: link(['Kontakt', '/contact/pl/'], ['Contact', '/contact/'])
};
export const worlds = ['cinema','worlds', 'raport', 'film', 'listening', 'education', 'archive', 'sztab', 'between'] as const;
export const primary = ['music', 'institutions', 'author', 'contact'] as const;
export const links = [
  ['YouTube', 'https://www.youtube.com/@VIBROS%C5%81AW'],
  ['Spotify', 'https://open.spotify.com/artist/0df87MMIM1VOy2dR1DM2oF?si=43tAoNqVTzm30f-KjWXtTg&nd=1&dlsi=47cbfbb08014407d'],
  ['LinkedIn', 'https://www.linkedin.com/in/vibroslaw'],
  ['Linktree', 'https://linktr.ee/vibroslaw']
] as const;
export const email = z.email().parse('peter.lichwala@gmail.com');
export function mail(subject = '') {
  return 'mailto:' + email + (subject ? '?subject=' + encodeURIComponent(subject + ' - Veritas Humanum') : '');
}
export const labels = {
  pl: { nav: 'Nawigacja główna', skip: 'Przejdź do treści', worlds: 'Światy', lang: 'Wybór języka',
    menu: 'Menu', mode: 'Tryb wyświetlania', close: 'Zamknij', search: 'Szukaj', placeholder: 'Tytuł, album, postać lub pseudonim',
    pages: 'Na stronie', tracks: 'Wyniki wyszukiwania', top: 'Wróć na górę', social: 'Oficjalne kanały', tagline: 'Muzyka, film i pamięć.',
    quiet: 'Ogranicz ruch', noMotion: 'Animacje wyłączone w ustawieniach urządzenia.', fail: 'Otwórz katalog muzyczny',
    empty: 'Brak wyników. Spróbuj podać sam tytuł.', wait: 'Wczytuję nagrania…', count: 'Liczba wyników',
    press: 'Zapytanie medialne', pressCTA: 'Kontakt dla prasy' },
  en: { nav: 'Main navigation', skip: 'Skip to content', worlds: 'Worlds', lang: 'Language',
    menu: 'Menu', mode: 'Display mode', close: 'Close', search: 'Search', placeholder: 'Song, album, name or alias',
    pages: 'On this site', tracks: 'Search results', top: 'Back to top', social: 'Official channels', tagline: 'Music, film and memory.',
    quiet: 'Reduce motion', noMotion: 'Your device settings disable motion.', fail: 'Open the music catalogue',
    empty: 'No results. Try a shorter title.', wait: 'Loading recordings…', count: 'Results',
    press: 'Media enquiry', pressCTA: 'Press enquiries' }
};
