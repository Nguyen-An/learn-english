import {useEffect,useState,type ReactNode} from 'react';
import {loadGrammarBank} from './content';
import type {GrammarBank} from './schema';
export function GrammarLoader({ids,children}:{ids:string[];children:(banks:GrammarBank[])=>ReactNode}){
 const signature=JSON.stringify(ids);
 const [attempt,setAttempt]=useState(0);
 const [state,setState]=useState<{key:string;data?:GrammarBank[];error?:boolean}>({key:''});
 useEffect(()=>{let active=true;setState({key:signature});Promise.all((JSON.parse(signature) as string[]).map(loadGrammarBank)).then(data=>{if(active)setState({key:signature,data});}).catch(()=>{if(active)setState({key:signature,error:true});});return()=>{active=false;};},[signature,attempt]);
 if(state.key!==signature||(!state.data&&!state.error))return <div className="wrap empty" role="status">Đang tải bài ngữ pháp…</div>;
 if(state.error)return <div className="wrap empty" role="alert"><p>Chưa tải được bài. Kiểm tra kết nối rồi thử lại nhé.</p><button className="button primary" onClick={()=>setAttempt(a=>a+1)}>Thử lại</button></div>;
 return children(state.data!);
}
