import {screenings} from './exhibition';
import {moments} from './chronicles';
import {dossier} from './learning';
import {routes,type Lang} from './site';

export const room={pl:routes.studio.pl[1],en:routes.studio.en[1]};
export const planPath=(key:string)=>({pl:room.pl+key+'/',en:room.en+key+'/'});
export const lengths=[15,45] as const;
export const minutes={15:[2,3,4,4,2],45:[5,10,12,12,6]};
export const steps={
 pl:['Pierwszy kadr','Muzyka','Trzy wydarzenia','Praca ze źródłami','Na zakończenie'],
 en:['First look','Music','Three events','Reading sources','Closing question']
};
export const method={
 pl:['Przyjrzyjcie się materiałowi w ciszy. Każda osoba wskazuje szczegół i mówi, co z niego wynika.',
 'Przeczytajcie tytuł lub posłuchajcie wybranego fragmentu. W parach porównajcie skojarzenia.',
 'Ułóżcie zdarzenia od najwcześniejszego. Porównajcie kolejność z datami i sprawdźcie jedno źródło.',
 'Wskażcie w materiale zdanie, które uzasadnia odpowiedź. Nazwijcie jedną rzecz, której wciąż nie wiadomo.',
 'Każda osoba zapisuje własny wniosek i wskazuje materiał, który pozwolił go sformułować.'],
 en:['Look in silence. Ask each person to pick one detail and describe what it suggests.',
 'Read the title or listen to a passage. Compare first impressions in pairs.',
 'Put the events in order, earliest first. Compare your order with the dates and check one source.',
 'Find a sentence that supports your answer. Identify one thing you still cannot establish.',
 'Ask each person to write a conclusion and name the evidence that helped them reach it.']
};
export const extended={
 pl:['Zacznij bez podpisu. Zbierz dwie obserwacje. Odsłoń metrykę i wróć do pierwszych wniosków.',
 'Po pierwszych odpowiedziach odtwórz wybrany fragment ponownie lub przeczytaj tytuł w innym tonie. Co się zmienia?',
 'Przydziel każdej grupie jedno wydarzenie. Grupa odszukuje źródło i proponuje podpis do osi czasu.',
 'Zamieńcie się odpowiedziami. Druga grupa dopisuje odsyłacz do źródła lub zaznacza, czego brakuje.',
 'Przeczytajcie dwa różne wnioski. Który szczegół każda osoba uznała za najważniejszy?'],
 en:['Hide the caption. Collect two observations. Reveal the record and revisit the first conclusions.',
 'Replay the chosen passage or read the title in a different tone. What changes?',
 'Give each group one event. Ask them to locate a reference and draft a timeline caption.',
 'Swap responses. Ask the other group to add a source or flag a missing piece of evidence.',
 'Read two different conclusions. What detail mattered most to each person?']
};

// Each pair contains an interpretation prompt and an individual exit task.
// No lyric or claim about a recording is needed for the silent route.
const prompts:Record<string,[string,string,string,string]>={
 'witold-pilecki':[
 'Tytuł wymienia jednego człowieka. Czyje imię dodasz, jeśli tematem stanie się droga raportu?',
 'Które dwie daty dowodzą, że raport opuścił obóz wcześniej niż jego autor?',
 'The title names one man. Whose name would you add to tell the story of the report’s journey?',
 'Which two dates show that the report left the camp before its author did?'],
 'elzbieta-zawacka':[
 'Jak rozumiesz zestawienie słów „cisza” i „walczy”? Podaj przykład działania, o którym trzeba było milczeć.',
 'Dokończ zdanie „Zo pojechała do Londynu, aby…”. Zaznacz w źródle podstawę odpowiedzi.',
 'The title pairs silence with fighting. What kind of work might have required silence?',
 'Complete the sentence “Zo went to London to…” and mark the passage that supports it.'],
 'wladyslaw-raginis':[
 'Tytuł skupia uwagę na końcu walki. Jak zabrzmi tytuł, który kieruje uwagę na rozległość terenu?',
 'Dlaczego koniec walki o jeden schron i koniec obrony całego odcinka wymagają osobnych podpisów?',
 'The title draws attention to the end of the fighting. Suggest a title about the scale of the terrain.',
 'Why do the fall of one bunker and the end of the defence of the sector need separate captions?'],
 'jan-karski':[
 'Wyobraź sobie dwa tytuły, „Kurier” i „Adresat”. Kto znalazłby się w centrum każdej opowieści?',
 'Zapisz dwa nazwiska rozmówców Karskiego. Obok każdego dopisz, z jakiego materiału je znasz.',
 'Compare two possible titles, “Courier” and “Recipient”. Whose perspective would each bring forward?',
 'Name two people Karski spoke to. For each one, identify the material that records the meeting.'],
 'wladyslaw-anders':[
 'Co sugeruje ruch od piwnicy ku szczytowi? Ułóż drugi tytuł z perspektywy rodziny w drodze.',
 'Podpisz na osi czasu Iran i Irak. Jakie różne wydarzenia łączą się z tymi krajami?',
 'What does a journey from a cellar to a summit suggest? Give the story a second title from the perspective of a family on the move.',
 'Add Iran and Iraq to the timeline. What different events belong with these places?'],
 'danuta-siedzikowna':[
 'Tytuł jest w pierwszej osobie. Jak można sprawdzić, komu wolno przypisać konkretne słowa?',
 'Przedstaw „Inkę” w dwóch czasownikach. Każdy uzasadnij fragmentem biogramu.',
 'The title is in the first person. How could you check who actually used those words?',
 'Choose two verbs to introduce Inka. Find a passage in her biography to support each one.'],
 'zygmunt-szendzielarz':[
 'Jak słowo „wilk” wpływa na ocenę postaci? Kogo trudniej dostrzec, jeśli całą uwagę skupimy na dowódcy?',
 'Napisz jedno udokumentowane zdanie o cywilach w Dubinkach. Jakie pytanie wymaga dalszych badań?',
 'How does the word “wolf” shape a first impression? Whose story might be lost by focusing on a commander?',
 'Write one documented statement about civilians in Dubinki. Which question needs more research?'],
 'krystyna-skarbek':[
 'Wybierz jedno słowo z tytułu, „cień” lub „ogień”. Z którym zadaniem Skarbek je kojarzysz i dlaczego?',
 'Jak połączysz dwa nazwiska w jednym wpisie katalogowym? Dodaj szczegół z biografii.',
 'Choose one word from the title, “shadow” or “fire”. Which assignment does it bring to mind, and why?',
 'How would you connect two names in a single catalogue entry? Add one biographical detail.'],
 'maksymilian-kolbe':[
 'Słowo „brat” pozostawia miejsce na imię. Jak zmienia się tytuł, kiedy poznajemy drugiego człowieka?',
 'Zapisz nazwiska obu mężczyzn. Przy którym wydarzeniu potrafisz podać dokładną datę dzienną?',
 'The word “brother” leaves room for a name. How does the title change when you learn about the other man?',
 'Write down both men’s names. For which event can you give an exact calendar date?'],
 'stanislaw-maczek':[
 'Tytuł przywołuje jednostkę wojskową. Jak zmieni się pytanie o Bredę, jeśli punktem wyjścia będzie miasto?',
 'Przygotuj dwa krótkie podpisy z datami. Jeden do opisu wyzwolenia, drugi do opisu defilady.',
 'The title evokes a military formation. What question would you ask if the story began with the city of Breda?',
 'Write two dated captions, one for the account of the liberation and one for the parade.'],
 'witold-urbanowicz':[
 'Które zadania jednej osoby mogą umknąć, gdy w tytule słyszymy jedynie numer dywizjonu?',
 'Podaj funkcję Urbanowicza 5 września. Jaką informację stracisz, podając tylko miesiąc?',
 'Which tasks of one individual might disappear when the title gives only a squadron number?',
 'What post did Urbanowicz hold on 5 September? What would you lose by giving only the month?'],
 'rodzina-ulmow':[
 'Jaką konkretną czynność lub relację między ludźmi można opisać zamiast metafory światła?',
 'Zapisz imiona dwóch osób wymienionych w źródle i więź, jaka je łączyła. Zaznacz przyjętą pisownię.',
 'Which specific action or relationship could you describe in place of the metaphor of light?',
 'Name two people mentioned in the source and describe their relationship. Record the spelling used.'],
 'kazimierz-leski':[
 'Jak rozumiesz słowa „ukryty w świetle” po zestawieniu nazwiska, pseudonimu i danych w dokumentach?',
 'Którego hasła użyjesz, szukając biogramu, a którego, sprawdzając tożsamość przybraną w drodze?',
 'How do you read “hidden in the light” after comparing a surname, a code name and the name on a document?',
 'Which name would you search for a biography and which for an identity used while travelling?'],
 'jozef-franczak':[
 'Tytuł oddaje głos jednej osobie. Jakie pytanie zadasz, zanim potraktujesz wypowiedź jako cytat?',
 'Jak sprawdzisz dwa warianty pseudonimu? Podaj dwa zgodne szczegóły i ich źródła.',
 'The title speaks in one person’s voice. What would you ask before treating it as a quotation?',
 'How would you check two variants of an alias? Cite two matching details and their sources.'],
 'emil-slatynski':[
 'Co może oznaczać „koniec świata” dla nadawcy, a co dla adresata? Wskaż, co jest twoją interpretacją.',
 'Zapisz jedno pytanie do katalogu biblioteki i jedno pytanie, które wymaga lektury listu.',
 'What might “the end of the world” mean to the sender and the recipient? Mark what is your interpretation.',
 'Write one question for a library catalogue and one that requires reading a letter.'],
 'ignacy-jan-paderewski':[
 'Do kogo zwraca się osoba mówiąca „Polsko, trwaj”? Jak zmienia się sens tych słów, gdy wypowiada je cała klasa?',
 'Wybierz materiał, który pozwala sprawdzić słowa przemówienia w Krakowie. Co potwierdza paryska przepustka?',
 'Who is being addressed in “Poland, endure”? How might the words change when a whole class speaks them?',
 'Which material would let you check the wording of the Kraków speech? What can the Paris pass establish?'],
 'jozef-cyrankiewicz':[
 'Co z biografii pozostaje poza tytułem, kiedy jedynym szczegółem jest numer obozowy?',
 'Przypisz obu wypowiedziom odbiorcę i rolę autora. Który szczegół pozwala ją określić?',
 'What part of the life story lies outside a title centred on a camp number?',
 'Match each message with an audience and the speaker’s role. Which detail helped you identify that role?']
};
export function workshops(lang:Lang){
 return screenings(lang).map(s=>{
  const pair=prompts[s.person.key];
  const {code}=dossier(s.person);
  if(!pair?.every(x=>x.length>10)||!s.doc||!s.list[0])throw Error('Missing workshop '+s.person.key);
  const i=lang==='pl'?0:2;
  const shuffled=[[2,0,1],[1,2,0],[1,0,2],[2,1,0]][s.lesson.no%4];
  return {...s,shuffled,code,path:planPath(s.person.key),sound:pair[i],exit:pair[i+1],track:s.list[0],study:moments(s.person,lang)};
 });
}
export type Session=ReturnType<typeof workshops>[number];
for(const k of lengths)if(minutes[k].length!==5||minutes[k].reduce((s,n)=>s+n,0)!==k)throw Error('Class timing mismatch');
