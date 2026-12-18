import {index,lyricIndex} from '../../data/music';
export function GET() {return Response.json({rows:index,lyrics:lyricIndex.length>0})}
