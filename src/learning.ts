export function normalize(value:string){return value.normalize('NFKC').replace(/[‘’]/g, "'").replace(/[‐‑–—]/g, '-').trim().toLocaleLowerCase('en').replace(/\s+/g,' ');}
export function isCorrect(value:string,answers:string[]){return answers.some(a=>normalize(a)===normalize(value));}
export function shuffle<T>(items:T[]):T[]{const result=[...items];for(let i=result.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[result[i],result[j]]=[result[j],result[i]];}return result;}
