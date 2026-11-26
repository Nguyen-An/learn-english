import { describe, it, expect } from 'vitest';
import { lessonSchema, type Item } from './content-schema';
import { createMatchingRounds, matchingConflict, matchingMeaning, initialMatchingState, matchingReducer } from './matching';
const banks = Object.values(import.meta.glob('../content/vocabulary/*.json', { eager: true, import: 'default' })).map(l => lessonSchema.parse(l));
const daily = banks.filter(l => l.topicId === 'daily-life');
describe('matching rounds', () => {
  it('retains every word and avoids duplicate or conflicting meanings across all 18 topics', () => {
    for (const topicId of new Set(banks.map(l => l.topicId))) {
      const selected = banks.filter(l => l.topicId === topicId);
      const rounds = createMatchingRounds(selected, 50, new Map());
      const entries = rounds.flatMap(r => r.entries);
      expect(entries).toHaveLength(50);
      expect(new Set(entries.map(e => e.item.id)).size).toBe(50);
      for (const round of rounds) {
        expect(round.entries.length).toBeGreaterThan(0);
        expect(round.entries.length).toBeLessThanOrEqual(5);
        expect(round.terms.map(e => e.item.id).sort()).toEqual(round.meanings.map(e => e.item.id).sort());
        if (round.entries.length > 1) expect(round.terms.map(e => e.item.id)).not.toEqual(round.meanings.map(e => e.item.id));
        for (let i=0;i<round.entries.length;i++) for(let j=i+1;j<round.entries.length;j++) {
          expect(matchingConflict(round.entries[i].item,round.entries[j].item)).toBe(false);
        }
      }
    }
  });
  it('balances topic sessions and covers unseen words before repeating', () => {
    const history = new Map<string,number>();
    const all = [];
    for (let i=0;i<5;i++) {
      const entries = createMatchingRounds(daily,10,history).flatMap(r=>r.entries);
      for (const bank of daily) expect(entries.filter(e=>e.lessonId===bank.id)).toHaveLength(2);
      all.push(...entries);
    }
    expect(new Set(all.map(e=>e.item.id)).size).toBe(50);
  });
  it('retries only requested words without mutating source content', () => {
    const snapshot = JSON.stringify(daily);
    const ids = daily[0].items.slice(0,2).map(item=>item.id);
    const entries = createMatchingRounds(daily,2,new Map(),ids).flatMap(r=>r.entries);
    expect(entries.map(e=>e.item.id).sort()).toEqual([...ids].sort());
    expect(JSON.stringify(daily)).toBe(snapshot);
    expect(()=>createMatchingRounds(daily,0)).toThrow();
    expect(createMatchingRounds(daily,10,new Map(),[])).toEqual([]);
  });
  it('detects normalized duplicate, overlapping and editorially flagged meanings', () => {
    const a: Item = {...daily[0].items[0],id:'a',term:'a',meaningVi:'hài lòng'};
    const b: Item = {...a,id:'b',term:'b',meaningVi:' HÀI LÒNG! '};
    expect(matchingConflict(a,b)).toBe(true);
    expect(matchingConflict(a,{...b,meaningVi:'thỏa mãn; hài lòng'})).toBe(true);
    expect(matchingConflict({...a,matchingConflictGroups:['similar']},{...b,meaningVi:'thỏa mãn',matchingConflictGroups:['similar']})).toBe(true);
    expect(matchingConflict(a,{...b,meaningVi:'buồn'})).toBe(false);
    expect(matchingMeaning({...a,matchingMeaningVi:'vui với kết quả'})).toBe('vui với kết quả');
    const fixture={...daily[0],items:[a,b]};
    const rounds=createMatchingRounds([fixture],2,new Map());
    expect(rounds).toHaveLength(2);
    expect(rounds.flatMap(r=>r.entries)).toHaveLength(2);
  });
});
describe('matching interactions',()=>{
  it('allows either column first and changing or clearing a selection',()=>{
    let s=initialMatchingState(['a','b']);
    s=matchingReducer(s,{side:'term',id:'a'});
    s=matchingReducer(s,{side:'term',id:'b'});
    expect(s.selected).toEqual({side:'term',id:'b'});
    s=matchingReducer(s,{side:'term',id:'b'});
    expect(s.selected).toBeNull();
    s=matchingReducer(s,{side:'meaning',id:'a'});
    s=matchingReducer(s,{side:'term',id:'a'});
    expect(s.matched).toEqual(['a']);
    expect(s.mistakes).toBe(0);
    expect(matchingReducer(s,{side:'term',id:'a'})).toBe(s);
    expect(matchingReducer(s,{side:'meaning',id:'missing'})).toBe(s);
  });
  it('counts each mistaken attempt once and tracks both words without revealing unselected cells',()=>{
    let s=initialMatchingState(['a','b','c']);
    s=matchingReducer(s,{side:'term',id:'a'});
    s=matchingReducer(s,{side:'meaning',id:'b'});
    expect(s.mistakes).toBe(1);
    expect(s.mistakenIds.sort()).toEqual(['a','b']);
    expect(s.incorrectSelections).toEqual([{side:'term',id:'a'},{side:'meaning',id:'b'}]);
    expect(s.selected).toBeNull();
    s=matchingReducer(s,{side:'meaning',id:'a'});
    s=matchingReducer(s,{side:'term',id:'a'});
    expect(s.matched).toEqual(['a']);
    expect(s.mistakenIds).toEqual(['a','b']);
    expect(s.incorrectSelections).toEqual([]);
  });
});
