import type { Item, Lesson } from './content-schema';
import { shuffle } from './learning';

export type MatchingEntry = { item: Item; lessonId: string; lessonTitle: string };
export type MatchingRound = { entries: MatchingEntry[]; terms: MatchingEntry[]; meanings: MatchingEntry[] };
export type MatchingHistory = Map<string, number>;
export const matchingHistory: MatchingHistory = new Map();
export function matchingMeaning(item: Item) { return item.matchingMeaningVi ?? item.meaningVi; }
const normalizeMeaning = (text: string) => text.normalize('NFKC').toLocaleLowerCase('vi').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
export function matchingConflict(a: Item, b: Item) {
  const meanings = (item: Item) => [item.meaningVi, matchingMeaning(item)].flatMap(s => [s, ...s.split(/[,;\/]/)]).map(normalizeMeaning).filter(Boolean);
  return a.id === b.id || a.term.toLowerCase() === b.term.toLowerCase()
    || meanings(a).some(value => meanings(b).includes(value))
    || (a.matchingConflictGroups ?? []).some(group => b.matchingConflictGroups?.includes(group));
}
export function createMatchingRounds(banks: Lesson[], requestedCount: number, history: MatchingHistory = matchingHistory, onlyIds?: string[]): MatchingRound[] {
  if (!Number.isInteger(requestedCount) || requestedCount < 1) throw new Error('Invalid matching count');
  const allowed = onlyIds ? new Set(onlyIds) : undefined;
  const groups = shuffle(banks.map(bank => ({ bank, items: shuffle(bank.items.filter(item => !allowed || allowed.has(item.id)))
    .sort((a, b) => (history.get(a.id) ?? 0) - (history.get(b.id) ?? 0)) })));
  const chosen: MatchingEntry[] = [];
  const ids = new Set<string>();
  while (chosen.length < requestedCount && groups.some(g => g.items.length)) {
    for (const { bank, items } of groups) {
      const item = items.shift();
      if (item && !ids.has(item.id)) { chosen.push({ item, lessonId: bank.id, lessonTitle: bank.title }); ids.add(item.id); }
      if (chosen.length === requestedCount) break;
    }
  }
  const rounds: MatchingEntry[][] = [];
  for (const entry of shuffle(chosen)) {
    const round = rounds.find(r => r.length < 5 && r.every(other => !matchingConflict(entry.item, other.item)));
    if (round) round.push(entry); else rounds.push([entry]);
  }
  for (const { item } of chosen) history.set(item.id, (history.get(item.id) ?? 0) + 1);
  return rounds.map(entries => {
    const terms = shuffle(entries);
    let meanings = shuffle(entries);
    if (entries.length > 1 && terms.every((entry, i) => entry.item.id === meanings[i].item.id)) {
      meanings = [...meanings.slice(1), meanings[0]];
    }
    return { entries, terms, meanings };
  });
}

export type MatchingSide = 'term' | 'meaning';
export type MatchingState = {
  ids: string[]; selected: { side: MatchingSide; id: string } | null;
  matched: string[]; mistakenIds: string[]; mistakes: number;
  feedback: 'idle' | 'selected' | 'correct' | 'incorrect'; incorrectSelections: { side: MatchingSide; id: string }[];
};
export function initialMatchingState(ids: string[]): MatchingState {
  return { ids, selected: null, matched: [], mistakenIds: [], mistakes: 0, feedback: 'idle', incorrectSelections: [] };
}
export function matchingReducer(state: MatchingState, action: { side: MatchingSide; id: string }): MatchingState {
  if (!state.ids.includes(action.id) || state.matched.includes(action.id)) return state;
  if (!state.selected || state.selected.side === action.side) {
    const deselect = state.selected?.id === action.id && state.selected.side === action.side;
    return { ...state, selected: deselect ? null : action, feedback: deselect ? 'idle' : 'selected', incorrectSelections: [] };
  }
  if (state.selected.id === action.id) return { ...state, selected: null, matched: [...state.matched, action.id], feedback: 'correct', incorrectSelections: [] };
  const incorrectIds = [state.selected.id, action.id];
  return { ...state, selected: null, incorrectSelections: [state.selected, action], feedback: 'incorrect', mistakes: state.mistakes + 1,
    mistakenIds: [...new Set([...state.mistakenIds, ...incorrectIds])] };
}
