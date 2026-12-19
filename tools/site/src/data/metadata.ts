import {routes, type Lang} from './site';
import {catalogue,contents,tracks,pad,type Album,type Person,type Track} from './music';
import {targets,artist as artistURL} from './streams';

export function musicMetadata(lang:Lang, site:URL, name:string, path:string, song?:Track, album?:Album, person?:Person){
  const pl=lang==='pl';
  const abs=(s:string)=>new URL(s,site).href;
  const url=abs(path);
  const artist={'@type':'Person',name:'VIBROSŁAW',alternateName:'Piotr Lichwała',
    url:abs(routes.author[lang][1]),sameAs:artistURL};
  const indexLink=abs(catalogue[lang]);
  const folder={name:pl?'Katalog utworów':'Music catalogue',url:indexLink};
  const nav=[{name:pl?'Strona główna':'Home',url:abs(routes.home[lang][1])}];
  if(album||person)nav.push(folder);
  let title:string,description:string,entity:Record<string,unknown>;
  if(song&&album){
    const linked=song.profiles[0], single=album.kind==='single';
    const label=linked?(pl?'utwór i lekcja':'track and lesson'):single?(pl?'singiel':'single'):(pl?'posłuchaj':'listen');
    const cut=song.id==='trk-zo-001'?(pl?'Elżbieta Zawacka „Zo” – Cisza, która walczy':'Elżbieta Zawacka “Zo” – Cisza, która walczy'):name;
    title=cut+' – '+label+' | VIBROSŁAW';
    const edition=single?(pl?'singiel z '+album.date.slice(0,4)+' roku':album.date.slice(0,4)+' single'):
      (pl?'utwór '+pad(song.position)+' z albumu „'+album.title+'”':'track '+pad(song.position)+' on “'+album.title+'”');
    const {spotify,youtube,video}=targets(song);
    const services=youtube?(pl?'YouTube lub Spotify':'YouTube or Spotify'):'Spotify';
    const suffix=linked?(pl?' Poznaj historię i rozwiąż quiz.':' Explore the story and try the quiz.'):'';
    description=pl?'„'+name+'” – '+edition+'. Posłuchaj na '+services+'.'+suffix:
      '“'+name+'” – '+edition+'. Listen on '+services+'.'+suffix;
    if(song.id==='trk-np-017')description=pl?
      'Posłuchaj „Polsko, trwaj”, finału albumu „Niepodległa. Pamięć ma imiona”. Poznaj historię Ignacego Jana Paderewskiego, sprawdź źródła i rozwiąż quiz.':
      'Listen to “Polsko, trwaj”, the closing track of “Niepodległa”. Explore Ignacy Jan Paderewski’s story, check the sources and try the quiz.';
    const inAlbum={'@type':'MusicAlbum',name:album.title,url:album.path?abs(album.path[lang]):album.source};
    if(album.path)nav.push({name:album.title,url:inAlbum.url});
    entity={'@type':'MusicRecording',name,url,byArtist:artist,inAlbum,
      sameAs:youtube&&!video?[spotify,youtube]:spotify,
      duration:'PT'+song.durationMs/1000+'S',datePublished:album.date,image:abs(album.cover)};
  }else if(album){
    title=name+' – '+(pl?'lista utworów':'track list')+' | VIBROSŁAW';
    description=pl?'VIBROSŁAW – „'+name+'”. Wybierz utwór z listy lub posłuchaj całego albumu na YouTube albo Spotify.':
      'Explore “'+name+'” by VIBROSŁAW. Choose a track or listen to the full album on YouTube or Spotify.';
    const list=contents(album);
    entity={'@type':'MusicAlbum',name,url,byArtist:artist,numTracks:list.length,datePublished:album.date,
      sameAs:[album.listen,targets(list[0],true).youtube].filter(Boolean),image:abs(album.cover),
      track:list.map(t=>({'@type':'MusicRecording',name:t.title,url:abs(t.path[lang])}))};
  }else if(person){
    title=name+' – '+(pl?'historia i źródła':'history and sources')+' | Veritas Humanum';
    description=person[lang];
    entity={'@type':person.key==='rodzina-ulmow'?'Thing':'Person',name,url,description,
      subjectOf:{'@type':'CreativeWork',name:person.cite,url:person.source}};
  }else{
    title=name+' A–Z | VIBROSŁAW';
    description=pl?'Wyszukaj utwór po tytule, nazwisku lub pseudonimie. Poznaj albumy i historie bohaterów.':
      'Find a track by title, name or alias. Browse releases and the people behind the music.';
    entity={'@type':'ItemList',numberOfItems:tracks.length,itemListElement:tracks.map((t,i)=>({'@type':'ListItem',position:i+1,name:t.title,url:abs(t.path[lang])}))};
  }
  nav.push({name,url});
  const breadcrumb={'@type':'BreadcrumbList',itemListElement:nav.map((n,i)=>({'@type':'ListItem',position:i+1,name:n.name,item:n.url}))};
  return {title,description,entity,breadcrumb};
}
