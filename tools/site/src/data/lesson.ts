export const pilot = {
  id:'lesson-np-017-01', revision:1, track:'trk-np-017', person:'ignacy-jan-paderewski',
  card:'ijp',date:'2026-12-18',
  pl:{
    title:'Co pamięta miasto?',
    evidence:'W archiwum zachowały się m.in. fotografie uroczystości i tekst przemówienia Paderewskiego. Fotografia pokazuje, jak wyglądał plac. Z tekstu dowiesz się, jakie słowa przygotował fundator.',
    thought:'Po „Przekazaniu” album zamyka „Polsko, trwaj”. Pytanie o to, co przekażemy dalej, to jedna z możliwych interpretacji tej kolejności.',
    prompt:'Które miejsce w Twojej okolicy opowiada historię sprzed Twoich narodzin? Co warto o nim przekazać komuś młodszemu?',
    questions:[
      ['Kiedy odsłonięto Pomnik Grunwaldzki w Krakowie?', ['W 1410 roku','W 1910 roku','W 1918 roku'],1,'Odsłonięcie odbyło się 15 lipca 1910 roku, w pięćsetną rocznicę bitwy pod Grunwaldem.'],
      ['Gdzie szukać słów przygotowanych przez fundatora?', ['Na fotografii placu','W dzisiejszej piosence','W tekście przemówienia'],2,'Archiwum przechowuje tekst przemówienia. Pozwala on sprawdzić brzmienie słów Paderewskiego.'],
      ['Jak potraktować pytanie o pamięć w zakończeniu albumu?', ['Jako współczesną interpretację','Jako cytat z przemówienia','Jako opis archiwalnej fotografii'],0,'To odczytanie kolejności dwóch utworów. Słowa fundatora można sprawdzić w źródle.']
    ]
  },
  en:{
    title:'What does a city remember?',
    evidence:'The archive holds photographs of the ceremony and the text of Paderewski’s speech. A photograph shows the square. The text records the words the benefactor prepared.',
    thought:'“Polsko, trwaj” follows “Przekazanie” at the end of the album. One way to read this sequence is as a question about what we choose to pass on.',
    prompt:'Which place near you tells a story from before you were born? What would you want someone younger to know about it?',
    questions:[
      ['When was the Grunwald Monument unveiled in Kraków?', ['In 1410','In 1910','In 1918'],1,'It was unveiled on 15 July 1910, five hundred years after the Battle of Grunwald.'],
      ['Where could you check the wording prepared by the benefactor?', ['In a photograph of the square','In a song written today','In the text of the speech'],2,'The archive preserves the text of Paderewski’s speech. It records the wording he prepared.'],
      ['How should we read the question about memory at the end of the album?', ['As a present-day interpretation','As a quotation from the speech','As a description of an archival photograph'],0,'It is one interpretation of the sequence of two songs. The historical wording can be checked in the archive.']
    ]
  }
} as const;
