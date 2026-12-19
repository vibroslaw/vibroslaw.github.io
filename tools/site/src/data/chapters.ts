import {contents,discs,pad} from './music';
import {routes} from './site';

// Listening prompts are commentary. They must stay outside the searchable lyric corpus.
const pairs = [
 ['Zanim padnie nazwisko','Before the first name',
  'Lacrimosa to łzy. Zacznij od chwili, w której muzyka po raz pierwszy robi miejsce dla głosu. Zanim poznasz losy dwóch ludzi, spróbuj nazwać to, co już czujesz.',
  'Lacrimosa evokes tears. Listen for the moment the music first makes room for a voice. Before you know either man’s story, try to name what you already feel.'],
 ['Trzy słowa','Three words',
  'Wiara, ziemia, honor. Które z tych słów kojarzy ci się z domem, a które z obowiązkiem? Wróć do swojej odpowiedzi po rozdziale o procesie. Zobacz, czy słyszysz w niej jeszcze to samo.',
  'Faith, land, honour. Which word sounds like home to you, and which sounds like a duty? Return to your answer after the chapter about the trial. Listen for what has changed.'],
 ['Pierwsze przekonania','Early convictions',
  'Znasz już jedno możliwe źródło odwagi. Teraz posłuchaj, skąd młody człowiek może czerpać pewność, że wie, jak powinien wyglądać świat. Zaznacz moment, w którym przekonanie staje się obietnicą.',
  'You have heard one possible source of courage. Now listen for what gives a young man the certainty that he knows how the world should be. At what point does a conviction become a promise?'],
 ['Próg decyzji','The choice',
  'Witold Pilecki trafił do KL Auschwitz, gdzie otrzymał numer 4859. Zatrzymaj się przy słowie „operacja”. Co da się ująć w planie, a czego o życiu za drutami nie da się przewidzieć?',
  'Witold Pilecki was registered as prisoner 4859 at Auschwitz. Pause on the word “operation”. What can a plan account for, and what could no one anticipate about life behind the wire?'],
 ['Komu zaufać','Whom to trust',
  'Pilecki współtworzył w obozie ruch oporu. Spróbuj wyobrazić sobie tę pracę w najmniejszej skali. Żeby przekazać jedną wiadomość, trzeba najpierw zdecydować, komu ją powierzyć.',
  'Pilecki helped organise resistance in the camp. Think of that work at its smallest scale. Before passing on even one message, someone has to decide whom to trust with it.'],
 ['Imię i numer','A name and a number',
  'Przeczytaj tytuł dosłownie, a potem jeszcze raz, jako metaforę. Pilecki i Cyrankiewicz mieli różne numery więźniarskie. Co może łączyć ich losy, a gdzie kończy się podobieństwo?',
  'Read the title literally, then again as a metaphor. Pilecki and Cyrankiewicz had different prisoner numbers. What might connect their experiences, and where does the resemblance end?'],
 ['Druga perspektywa','A second perspective',
  'Pod numerem 62933 w opowieści pojawia się Józef Cyrankiewicz. Posłuchaj tego rozdziału dwa razy. Za pierwszym razem zanotuj, co robi bohater. Za drugim sprawdź, jakie motywy sam mu przypisujesz.',
  'The number 62933 brings Józef Cyrankiewicz into focus. Listen twice. First note what the character does. Then consider which motives you supplied yourself.'],
 ['Adresat','The recipient',
  'Raport potrzebuje czytelnika. Kiedy słuchasz, pomyśl o człowieku, który ma odebrać wiadomość z obozu. Jakiego szczegółu potrzebowałby, żeby uwierzyć? Co mógłby zrobić z tą wiedzą?',
  'A report needs a reader. Think of the person about to receive a message from the camp. What detail would make them believe it? What could they do with that knowledge?'],
 ['Oddech','Breath',
  'Spróbuj przez chwilę słuchać samych przerw między zdaniami. Gdzie spodziewasz się kolejnego oddechu? Kiedy ucieczka dobiega końca, sprawdź, czy napięcie rzeczywiście ustępuje.',
  'For a moment, listen only to the gaps between phrases. When do you expect the next breath? As the escape ends, notice whether the tension really lifts.'],
 ['Poza drutami','Beyond the wire',
  'Ktoś wychodzi z obozu, a w środku zostają ludzie, o których trzeba opowiedzieć. Wróć myślą do adresata raportu. Teraz spróbuj postawić się po stronie osoby, która musi dobierać słowa.',
  'Someone gets out, leaving behind people whose story still needs to be told. Recall the recipient of the report. Now imagine being the person who has to find the words.'],
 ['Co znaczy „nowa”','The word “new”',
  'Wyobraź sobie, że tytuł wypowiadają po kolei obaj bohaterowie. Czy „nowa” oznacza dla nich tę samą przyszłość? Zwróć uwagę, ile w tym słowie może być nadziei, a ile niepokoju.',
  'Imagine each of the two men saying the title in turn. Does “new” promise them the same future? Listen for how much hope and how much unease one word can hold.'],
 ['Kto osądza','Who judges',
  'Wróć do trzech słów z drugiego rozdziału. Które z nich najtrudniej wypowiedzieć na sali sądowej? Po odsłuchu sięgnij do biografii Pileckiego i porównaj zapis wydarzeń z własnym odczytaniem sceny.',
  'Return to the three words in the second chapter. Which would be hardest to say in a courtroom? Afterwards, compare the events in Pilecki’s biography with your reading of the scene.'],
 ['Cena decyzji','The cost of a choice',
  'W tytule pada nazwisko Cyrankiewicza. Pomyśl o tym, jak zmienia się sens słowa „przetrwanie” między obozem a powojennym życiem politycznym. Które pytanie o jego wybory pozostaje dla ciebie otwarte?',
  'Cyrankiewicz is named in the title. Consider how the word “survival” changes between the camp and post-war political life. Which question about his choices remains open for you?'],
 ['Dwa raporty','Two reports',
  'Zestaw ten tytuł z ósmym rozdziałem. Ten sam rzeczownik, dwa skrajnie różne obrazy. Zastanów się, czy wraz z obrazem zmienia się osoba, do której kierowana jest opowieść.',
  'Set this title beside chapter eight. The same noun, two sharply different images. As the image changes, does the story seem to address a different listener?'],
 ['Po ostatnim dźwięku','After the last note',
  'Zostaw po ostatnim dźwięku chwilę ciszy. Wybierz jedno zdanie, które chcesz sprawdzić w źródłach, i jedno pytanie, które chcesz zadać drugiemu człowiekowi. Od którego zaczniesz?',
  'Leave a little silence after the last note. Choose one statement to check against a source and one question to ask another person. Which will you start with?']
] as const;

export const guidePaths={pl:routes.listening.pl[1],en:routes.listening.en[1]};
export const volume=discs.find(a=>a.key==='rap-ort-prawda-sumienia')!;
const recordings=contents(volume);
if(recordings.length!==pairs.length)throw Error('Review the listening sequence');
export const chapters=pairs.map(([pl,en,body,translation],i)=>{
 const nr=pad(i+1);
 const track=recordings[i];
 if(track.id!=='trk-ro-0'+nr)throw Error('Unexpected guide chapter');
 return {nr,track,anchor:'rap-ort-'+nr,heading:{pl,en},text:{pl:body,en:translation}};
});
export const duration=recordings.reduce((sum,v)=>sum+v.durationMs,0);
