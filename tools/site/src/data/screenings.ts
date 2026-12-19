export const screenings={
  oswiecim20260525:{
    code:'MUP',short:'Oświęcim',stamp:'Oswiecim-2026-05-25',archive:'osw20260525',
    day:'2026-05-25',pl:'25 maja 2026',en:'25 May 2026',
    place:{
      pl:'Małopolska Uczelnia Państwowa im. rtm. Witolda Pileckiego w Oświęcimiu',
      en:'Małopolska State University named after Cavalry Captain Witold Pilecki in Oświęcim'
    },route:'oswiecim-2026-05-25'
  },
  syd2026:{
    code:'SYD',short:'Sydney',stamp:'Sydney-2026',archive:'syd2026',
    day:'2026-06-21',pl:'21 czerwca 2026',en:'21 June 2026',
    place:{pl:'Polish Club Ashfield · Sydney',en:'Polish Club Ashfield · Sydney'},route:'sydney-2026'
  }
} as const;
export type Edition=keyof typeof screenings;
export function eventKey(params:URLSearchParams):Edition|null{
  const values=params.getAll('event');
  if(values.length!==1)return null;
  const key=values[0];
  return key==='oswiecim20260525'||key==='syd2026'?key:null;
}
export const documentRoutes={
  record:{pl:'/rap-ort/uczestnictwo/',en:'/rap-ort/participation/'},
  report:{pl:'/rap-ort/raport-swiadka/generator/',en:'/rap-ort/witness-report/generator/'}
};
export const prompts={
 pl:['Co zapamiętasz z tej historii?','Jaką decyzję najtrudniej Ci zrozumieć?','Jakie pytanie zabierasz ze sobą?'],
 en:['What will you remember about this story?','Which decision is the hardest to understand?','What question will stay with you?']
};
