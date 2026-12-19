import {z} from 'zod';

const slug=z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const language=z.enum(['pl','en','cs','hu','fr','it','es','la']);
const text=z.string().trim().min(1).max(500).regex(/^[^<>\u0000-\u001f]+$/);
const cue=z.strictObject({
  text,voice:z.enum(['male','female','choir','ensemble','narrator']).optional(),
  language:language.optional(),startMs:z.int().nonnegative().optional(),endMs:z.int().positive().optional()
});
const part=z.strictObject({
  anchor:slug,label:z.strictObject({pl:text,en:text}),searchable:z.boolean(),
  lines:z.array(cue).nonempty(),endMs:z.int().positive().optional()
});
const reserved=new Set(['find','more','external-mark','songs','page-links','usage','query','status','alternative','main','top','name','lyrics','film','listen-guide','about','story','tracks','search','quiet',
  'motion-note','reader-controls','reader-position','reader-note','reader-resume','reader-follow','reader-store']);
export const edition=z.strictObject({
  approved:z.literal(true),version:slug,language,
  audio:z.strictObject({src:z.string().regex(/^\/vh\/audio\/[a-z0-9-]+\.mp3$/),durationMs:z.int().positive(),sync:z.boolean()}).optional(),
  sections:z.array(part).nonempty()
}).superRefine(({sections,audio},ctx)=>{
  const ids=new Set(reserved);
  let last=0;
  const issue=(message:string)=>ctx.addIssue({code:'custom',message});
  for(const s of sections){
    if(ids.has(s.anchor))issue('Reserved or duplicate section ID');
    ids.add(s.anchor);
    if(!audio?.sync){
      if(s.endMs!==undefined||s.lines.some(l=>l.startMs!==undefined||l.endMs!==undefined))issue('Unexpected timestamps');
      continue;
    }
    if(!s.endMs||s.endMs>audio.durationMs)issue('Section outside recording');
    for(const [i,l] of s.lines.entries()){
      const next=s.lines[i+1]?.startMs??s.endMs;
      const end=l.endMs??next;
      if(l.startMs===undefined||l.startMs<last||!next||!end||end>next||end<=l.startMs)issue('Missing, reversed or overlapping cue');
      last=end??last;
    }
    last=s.endMs??last;
  }
});
export type Edition=z.infer<typeof edition>;
