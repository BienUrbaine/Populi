/** Mode explicite dans l'URL : un rechargement complet sépare toujours les sessions. */
export function atelierEnabled(search:string):boolean{
  return new URLSearchParams(search).get('atelier')==='1';
}
export function modeUrl(href:string,enabled:boolean):string{
  const url=new URL(href);
  if(enabled)url.searchParams.set('atelier','1');
  else url.searchParams.delete('atelier');
  return url.href;
}
