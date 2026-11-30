"""Optional authoring tool: pip install edge-tts==7.4.1 imageio-ffmpeg==0.8.2.
Production playback uses only the MP3 files; no online TTS service is used by the app.
"""
import asyncio,hashlib,json,os,subprocess,tempfile
from pathlib import Path
import edge_tts,imageio_ffmpeg
ROOT=Path(__file__).resolve().parents[1]
MANIFEST=ROOT/'content/toeic/audio-manifest.json'
CACHE=ROOT/'content/toeic/audio-assets.json'
FFMPEG=imageio_ffmpeg.get_ffmpeg_exe()
async def main():
 items=json.loads(MANIFEST.read_text());assets=json.loads(CACHE.read_text()) if CACHE.exists() else {}
 semaphore=asyncio.Semaphore(4)
 async def build(item):
  async with semaphore:
   rate='-8%' if item['stageId']=='foundation' else '-3%' if item['stageId']=='building' else '+0%'
   signature=hashlib.sha256(json.dumps([item['turns'],rate],sort_keys=True).encode()).hexdigest()
   output=ROOT/'public'/item['src'].lstrip('/')
   if assets.get(item['id'],{}).get('signature')==signature and output.exists():
    assets[item['id']]['turns']=item['turns'];assets[item['id']]['rate']=rate
    return
   output.parent.mkdir(parents=True,exist_ok=True)
   with tempfile.TemporaryDirectory(prefix='toeic-voice-') as folder:
    chunks=[]
    for i,turn in enumerate(item['turns']):
     file=Path(folder)/f'{i}.mp3'
     for attempt in range(3):
      try:
       await edge_tts.Communicate(turn['text'],turn['voice'],rate=rate).save(str(file));break
      except Exception:
       if attempt==2:raise
       await asyncio.sleep(1+attempt)
     chunks.append(file.read_bytes())
    raw=Path(folder)/'joined.mp3';raw.write_bytes(b''.join(chunks))
    result=subprocess.run([FFMPEG,'-hide_banner','-loglevel','error','-y','-i',str(raw),'-ar','24000','-ac','1','-af','loudnorm=I=-18:TP=-1.5:LRA=11','-b:a','48k',str(output)],capture_output=True,text=True)
    if result.returncode:raise RuntimeError(result.stderr)
    audio_hash=hashlib.sha256(output.read_bytes()).hexdigest()
    assets[item['id']]={'src':item['src'],'signature':signature,'sha256':audio_hash,'bytes':output.stat().st_size,'synthetic':True,'turns':item['turns'],'rate':rate}
    CACHE.write_text(json.dumps(assets,ensure_ascii=False,indent=2)+'\n')
    print('Audio ready:',item['id'],flush=True)
 await asyncio.gather(*(build(i) for i in items))
 CACHE.write_text(json.dumps(assets,ensure_ascii=False,indent=2)+'\n')
 print('Audio complete:',len(items),flush=True)
asyncio.run(main())
