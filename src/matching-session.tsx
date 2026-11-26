import { useEffect, useReducer, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, ChevronLeft, Shuffle, RotateCcw, X, GitCompareArrows } from 'lucide-react';
import type { Lesson } from './content-schema';
import { createMatchingRounds, initialMatchingState, matchingReducer, matchingMeaning, type MatchingRound, type MatchingSide } from './matching';

type RoundResult = { mistakes: number; mistakenIds: string[] };
type Props = { banks: Lesson[]; title: string; backTo: string; topicId: string };
export function MatchingSession({ banks, title, backTo, topicId }: Props) {
  const items = banks.flatMap(bank => bank.items);
  const [count, setCount] = useState(Math.min(10, items.length));
  const [rounds, setRounds] = useState<MatchingRound[] | null>(null);
  const [roundIndex, setRoundIndex] = useState(0);
  const [epoch, setEpoch] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [mistakenIds, setMistakenIds] = useState<string[]>([]);
  const [done, setDone] = useState(false);
  const resultTitle = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (done) resultTitle.current?.focus(); }, [done]);
  function start(onlyIds?: string[]) {
    const next = createMatchingRounds(banks, onlyIds ? onlyIds.length : count, undefined, onlyIds);
    setRounds(next); setEpoch(e => e + 1); setRoundIndex(0); setMistakes(0); setMistakenIds([]); setDone(false);
  }
  function finishRound(result: RoundResult) {
    setMistakes(n => n + result.mistakes);
    setMistakenIds(ids => [...new Set([...ids, ...result.mistakenIds])]);
    if (rounds && roundIndex === rounds.length - 1) setDone(true);
    else setRoundIndex(i => i + 1);
  }
  const total = rounds?.reduce((n, round) => n + round.entries.length, 0) ?? 0;
  const completed = rounds?.slice(0, roundIndex).reduce((n, round) => n + round.entries.length, 0) ?? 0;
  const wrong = items.filter(item => mistakenIds.includes(item.id));
  return <div className="wrap session matching-session">
    <div className="session-bar"><Link className="back" to={backTo}><ChevronLeft size={17}/>{banks.length > 1 ? 'Về chủ đề' : 'Về bài học'}</Link><span>{title}</span><span>Ghép từ & nghĩa</span></div>
    {!rounds ? <section className="exercise setup matching-setup">
      <span className="setup-icon"><GitCompareArrows size={28}/></span><span className="eyebrow muted">CHẠM ĐỂ GHÉP · KHÔNG CẦN GÕ</span>
      <h1>Ghép từ & nghĩa</h1><p className="muted">{items.length} từ và cụm từ trong {banks.length > 1 ? 'chủ đề' : 'bài học'} này.</p>
      <fieldset className="count-options"><legend>Số cặp trong phiên học</legend>{[...new Set([Math.min(10, items.length), ...(banks.length > 1 && items.length >= 20 ? [20] : [])])].map(n => <label className={count === n ? 'selected' : ''} key={n}><input type="radio" name="matching-count" checked={count === n} onChange={() => setCount(n)}/>{n} cặp</label>)}</fieldset>
      <div className="matching-instructions"><p><strong>Mỗi lượt tối đa 5 cặp.</strong> Chạm một từ tiếng Anh và nghĩa tương ứng. Bạn có thể chọn bên nào trước cũng được.</p><p>Ghép sai có thể thử lại ngay. Không giới hạn thời gian.</p></div>
      <button className="button primary" onClick={() => start()}><Shuffle size={18}/>Bắt đầu ghép từ</button>
    </section> : done ? <section className="result matching-result">
      <span className="result-icon"><Check size={34}/></span><span className="eyebrow muted">THÊM MỘT CHÚT TIẾNG ANH</span><h1 ref={resultTitle} tabIndex={-1}>Hoàn thành {total} cặp!</h1>
      <div className="matching-stats"><div><strong>{total - mistakenIds.length}/{total}</strong><span>Cặp đúng ngay lần đầu</span></div><div><strong>{mistakes}</strong><span>Lần ghép nhầm</span></div></div>
      {wrong.length > 0 ? <><h3>Những từ cần luyện thêm</h3><div className="wrong-list">{wrong.map(item => <div key={item.id}><strong>{item.term}</strong><span>{matchingMeaning(item)}</span></div>)}</div><p className="retry-note">Cả hai từ trong mỗi lần ghép nhầm được đưa vào lượt ôn lại.</p></> : <p>Bạn đã ghép đúng tất cả ngay lần đầu. Thử thêm một lượt mới nhé!</p>}
      <div className="actions">{wrong.length > 0 && <button className="button primary" onClick={() => start(mistakenIds)}><RotateCcw size={17}/>Luyện lại từ đã nhầm</button>}<button className="button secondary" onClick={() => start()}><Shuffle size={17}/>Chơi lượt mới</button><Link className="button secondary" to={'/topics/' + topicId}>Chọn bài khác</Link></div>
    </section> : <MatchingBoard key={`${epoch}-${roundIndex}`} round={rounds[roundIndex]} roundIndex={roundIndex} roundCount={rounds.length} completed={completed} total={total} onComplete={finishRound}/>}
    <p className="session-hint">Không lưu kết quả. Tải lại trang sẽ bắt đầu phiên mới.</p>
  </div>;
}

export function MatchingBoard({ round, roundIndex, roundCount, completed, total, onComplete }: {
  round: MatchingRound; roundIndex: number; roundCount: number; completed: number; total: number; onComplete: (result: RoundResult) => void;
}) {
  const [state, dispatch] = useReducer(matchingReducer, round.entries.map(e => e.item.id), initialMatchingState);
  const board = useRef<HTMLDivElement>(null);
  const nextButton = useRef<HTMLButtonElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const completeLock = useRef(false);
  const done = state.matched.length === round.entries.length;
  useEffect(() => { heading.current?.focus({ preventScroll: true }); }, []);
  useEffect(() => {
    if (done) nextButton.current?.focus({ preventScroll: true });
    else if (state.matched.length > 0) board.current?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus({ preventScroll: true });
  }, [state.matched.length, done]);
  const selectedEntry = round.entries.find(e => e.item.id === state.selected?.id);
  let status = 'Chọn một từ và nghĩa tương ứng.';
  if (done) status = `Đã ghép xong ${round.entries.length} cặp trong lượt này.`;
  else if (state.feedback === 'selected' && selectedEntry) status = `Đã chọn “${state.selected?.side === 'term' ? selectedEntry.item.term : matchingMeaning(selectedEntry.item)}”. Chọn ô ở cột còn lại.`;
  else if (state.feedback === 'correct') status = `Ghép đúng! ${state.matched.length}/${round.entries.length} cặp trong lượt này.`;
  else if (state.feedback === 'incorrect') status = `Chưa đúng. Chọn lại nhé! Lần ghép nhầm trong lượt: ${state.mistakes}.`;
  function cell(entry: MatchingRound['entries'][number], side: MatchingSide) {
    const id = entry.item.id;
    const matched = state.matched.includes(id);
    const selected = state.selected?.id === id && state.selected.side === side;
    const incorrect = state.incorrectSelections.some(selection => selection.id === id && selection.side === side);
    const text = side === 'term' ? entry.item.term : matchingMeaning(entry.item);
    return <button key={`${side}-${id}`} type="button" lang={side === 'term' ? 'en' : 'vi'} className={'matching-cell' + (matched ? ' is-matched' : selected ? ' is-selected' : incorrect ? ' is-incorrect' : '')}
      disabled={matched} aria-pressed={selected} aria-label={`${side === 'term' ? 'Tiếng Anh' : 'Nghĩa tiếng Việt'}: ${text}${matched ? ' — đã ghép' : ''}`} onClick={() => dispatch({ side, id })}>
      <span>{text}</span>{matched ? <Check size={17} aria-hidden="true"/> : incorrect ? <X size={17} aria-hidden="true"/> : null}
    </button>;
  }
  return <section className="matching-play">
    <div className="session-progress"><span>Đã ghép {completed + state.matched.length} / {total} cặp</span><strong>Lượt {roundIndex + 1} / {roundCount}</strong></div><progress value={completed + state.matched.length} max={total} aria-label="Tiến độ ghép từ"/>
    <div className="matching-panel"><div className="matching-heading"><h2 ref={heading} tabIndex={-1}>Ghép từ với nghĩa</h2><span>{state.matched.length} / {round.entries.length} cặp</span></div>
      <p className="matching-helper">Chạm một ô, rồi chạm ô tương ứng ở cột còn lại.</p>
      <div className="matching-column-labels" aria-hidden="true"><span>TIẾNG ANH</span><span>NGHĨA TIẾNG VIỆT</span></div>
      <div className="matching-board" ref={board}>{round.terms.map((entry, i) => <div className="matching-row" key={i}>{cell(entry, 'term')}{cell(round.meanings[i], 'meaning')}</div>)}</div>
      <p className={'matching-feedback ' + state.feedback} role="status" aria-live="polite" aria-atomic="true">{state.feedback === 'correct' || done ? <Check size={17} aria-hidden="true"/> : state.feedback === 'incorrect' ? <X size={17} aria-hidden="true"/> : null}{status}</p>
      {round.entries.length < 5 && <p className="matching-small-round">Các từ có nghĩa dễ nhầm được tách sang lượt riêng.</p>}
      {done && <button ref={nextButton} className="button primary matching-next" onClick={() => { if (!completeLock.current) { completeLock.current = true; onComplete({ mistakes: state.mistakes, mistakenIds: state.mistakenIds }); } }}>{roundIndex === roundCount - 1 ? 'Xem kết quả' : 'Lượt tiếp theo'}</button>}
    </div>
  </section>;
}
