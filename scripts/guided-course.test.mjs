import {describe,it,expect} from 'vitest';
import fs from 'node:fs';
import {validateGuidedCourse} from './guided-course.mjs';
const read=p=>JSON.parse(fs.readFileSync(new URL('../content/'+p,import.meta.url),'utf8'));
const source=read('toeic/source/guided-course.json');
const stages=read('toeic/stages.json');
const banks=fs.readdirSync(new URL('../content/toeic/units/',import.meta.url)).filter(f=>f.endsWith('.json')).map(f=>read('toeic/units/'+f));
const grammarIds=new Set(read('grammar/manifest.json').map(l=>l.id));
const validate=s=>validateGuidedCourse(s,banks,stages,grammarIds);
describe('guided authoring checks',()=>{
 it('validates the complete authored course and its held-out review contexts',()=>{const c=validate(source);expect(c.lessons).toHaveLength(42);expect(c.units).toHaveLength(16);});
 it('rejects a reference to a locked source',()=>{const bad=structuredClone(source);bad.lessons[0].practice[0]={id:'locked-ref',type:'reference',title:'Locked',groupId:banks.find(b=>b.unit.stageId==='precision').groups[0].id,instructionVi:'Read',hintVi:'Read'};expect(()=>validate(bad)).toThrow('Unavailable reference');});
 it('rejects untraceable word examples, false evidence and wrong answer IDs',()=>{
  const word=structuredClone(source);word.lessons[0].vocabulary[0].sourceIds=['missing'];expect(()=>validate(word)).toThrow('Missing vocabulary context');
  const evidence=structuredClone(source);evidence.lessons[0].practice[0].questions[0].evidence='invented quotation';expect(()=>validate(evidence)).toThrow('Evidence missing');
  const answer=structuredClone(source);answer.lessons[0].practice[0].questions[0].correctOptionId='missing';expect(()=>validate(answer)).toThrow('Invalid answer');
 });
 it('rejects the same context in guided practice and self practice or review',()=>{
  const overlap=structuredClone(source);overlap.lessons[0].practice[0].contextFamilyId=overlap.lessons[0].guided[0].contextFamilyId;expect(()=>validate(overlap)).toThrow('Guided/practice overlap');
  const review=structuredClone(source);review.units[0].review[0].contextFamilyId=review.lessons[0].practice[0].contextFamilyId;expect(()=>validate(review)).toThrow('Review repeats taught context');
 });
});
