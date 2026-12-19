import {collection} from './gallery';
import {contents,quod} from './music';
import {routes,type Lang} from './site';

// An album can point only to reviewed media routes. The final two panels are editorial prologues.
const copy=[
  {
    pl:['Pamięć ma imiona','Od pierwszego rozbioru do odzyskanej wolności. Cztery akty i siedemnaście utworów o tym, co jedno pokolenie przekazuje następnemu.'],
    en:['Memory has names','From the first partition of Poland to independence. Four acts and seventeen songs trace what one generation passes on to the next.'],
    pick:17
  },{
    pl:['Prawda sumienia','Witold Pilecki i Józef Cyrankiewicz. Za dwoma numerami obozowymi kryją się dwie biografie, które po wojnie rozchodzą się na zawsze.'],
    en:['Truth of conscience','Witold Pilecki and Józef Cyrankiewicz. Two prisoner numbers lead to two lives that take very different paths after the war.'],
    pick:4
  },{
    pl:['Raport z pamięci','Na mapie widzisz Wiznę. W utworze poznajesz Władysława Raginisa. Każde kolejne nazwisko otwiera inną historię wojny.'],
    en:['A report from memory','The map shows Wizna. The song introduces Władysław Raginis. Each name opens a different story of the war.'],
    pick:3
  },{
    pl:['Zanim wojna była datą','Ostatnia noc pokoju, świt nad Wieluniem, pierwsze strzały na Westerplatte. Posłuchaj, jak zmienia się rytm tamtego września.'],
    en:['Before war was a date','The last night of peace, dawn over Wieluń, the first shots at Westerplatte. Listen to the changing rhythm of September 1939.'],
    pick:2
  },{
    pl:['Cztery języki pamięci','Polski, angielski, czeski i węgierski. Posłuchaj, jak opowieść zmienia się wraz z językiem i granicą, którą przekracza.'],
    en:['Four languages of memory','Polish, English, Czech and Hungarian. Listen for the changes in a story as it crosses a border and finds another language.'],
    pick:1
  }
];
export function worldsFor(lang:Lang){
  const pl=lang==='pl';
  const groups=collection.map(({album:a,name},i)=>{
    const text=copy[i],recordings=contents(a),song=recordings[text.pick-1];
    if(!song)throw Error('Missing gallery pick');
    return {key:a.key,name,cover:a.cover,thumb:a.thumb,subtitle:text[lang][0],story:text[lang][1],
      to:a.path[lang],action:pl?'Otwórz album':'Explore album',
      sample:song.path[lang],listen:song.title,
      label:a.date.slice(0,4)+' · '+a.count+(pl?' utworów':' tracks'),recordings,after:''};
  });
  return [...groups,{
    key:'quod-manet',name:'Quod Manet',cover:'/vh/c-quod-manet.webp',thumb:'/vh/t-quod-manet.webp',
    subtitle:pl?'Co po nas zostaje?':'What stays with us?',
    story:pl?'Linie papilarne układają się w przejście. W jego świetle stoi dziecko. Od tego obrazu zaczyna się opowieść o śladach, jakie ludzie zostawiają w sobie.':
      'A fingerprint becomes a doorway. A child stands in the light. The image opens a story about the marks we leave on one another.',
    label:pl?'Wydanie · 22.12.2026':'Release · 22 Dec 2026',to:quod[lang],action:pl?'O albumie':'About the album',
    sample:'',listen:'',recordings:[],after:pl?'Zacznij od środka okładki. Zasłoń postać w przejściu, a potem odsłoń ją ponownie. Kiedy linie przestają być odciskiem palca i stają się drogą?':
    'Start at the centre. Cover the figure, then let it back into view. At what point do the lines stop looking like a fingerprint and begin to look like a path?'
  },{
    key:'miedzy-wierszami',name:pl?'Między Wierszami':'Between the Lines',cover:'',thumb:'/vh/mini-miedzy-wierszami.webp',
    subtitle:pl?'Lektury w czasie teraźniejszym':'Literature in the present tense',
    story:pl?'Co napisałby dziś bohater lektury w wiadomości, której nigdy nie wyśle? Polskie i światowe książki wracają w piosenkach.':
    'What would a character from a classic novel type into a message they will never send? Polish and world literature find a voice in contemporary songs.',
    label:pl?'Prolog · Literatura':'Prologue · Literature',to:routes.between[lang][1],action:pl?'Poznaj projekt':'Explore the project',
    sample:'',listen:'',recordings:[],after:pl?'Wybierz ostatnie zdanie książki, którą pamiętasz ze szkoły. Spróbuj przeczytać je jako początek rozmowy z kimś, kogo znasz. Kto z was powinien wypowiedzieć je pierwszy?':
    'Choose the last sentence of a book you remember from school. Read it as the first line of a conversation with someone you know. Which of you would say it first?'
  },{
    key:'assylum',name:'ASSYLUM',cover:'',thumb:'/vh/mini-assylum.webp',
    subtitle:pl?'Po drugiej stronie ciszy':'On the other side of silence',
    story:pl?'Za każdymi drzwiami słychać inny głos. W tym muzycznym świecie fikcyjne postacie opowiadają o samotności, pamięci i granicach własnej wolności.':
      'A different voice behind every door. In this musical world, fictional characters tell their stories of solitude, memory and the limits of their freedom.',
    label:pl?'Prolog · Psychika':'Prologue · Inner lives',to:'',action:'',sample:'',listen:'',recordings:[],
    after:pl?'Z drugiej strony szyby widzę twoje usta. Poruszają się dokładnie wtedy, kiedy moje. Przykładam dłoń do szkła. Ty podnosisz swoją dopiero po chwili.':
    'Across the glass, I can see your lips. They move at the exact moment mine do. I rest my hand on the pane. A moment passes before you raise yours.'
  }];
}
