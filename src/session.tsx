import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, X, ChevronLeft, RotateCcw, Layers, Shuffle, PencilLine } from 'lucide-react';
import type { Lesson } from './content';
import { isCorrect, shuffle } from './learning';
import { createQuiz, type QuizEntry } from './quiz';
type Props = { banks: Lesson[]; mode: 'cards' | 'practice'; title: string; backTo: string; topicId: string };
type Result = { entry: QuizEntry; correct: boolean; answer: string };
export function Session({ banks, mode, title, backTo, topicId }: Props) {
  const allItems = banks.flatMap(l => l.items);
  const [count, setCount] = useState(Math.min(10, allItems.length));
  const [deck, setDeck] = useState<QuizEntry[] | null>(() => mode === 'cards' ? shuffle(banks.flatMap(bank => bank.items.map(item => ({
    item, question: bank.questions.find(q => q.itemId === item.id)!, lessonId: bank.id, lessonTitle: bank.title,
  })))) : null);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [answer, setAnswer] = useState('');
  const [checked, setChecked] = useState(false);
  const [results, setResults] = useState<Result[]>([]);
  const [done, setDone] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const advanceLock = useRef(false);
  useEffect(() => { advanceLock.current = false; if (!checked) inputRef.current?.focus(); }, [index, checked, deck]);
  function reset(next: QuizEntry[]) {
    setDeck(next); setIndex(0); setRevealed(false); setAnswer(''); setChecked(false); setResults([]); setDone(false);
    advanceLock.current = false;
  }
  function start() { reset(createQuiz(banks, count)); }
  function retryWrong() {
    const ids = results.filter(r => !r.correct).map(r => r.entry.item.id);
    reset(createQuiz(banks, ids.length, undefined, ids));
  }
  const current = deck?.[index];
  const correct = !!current && isCorrect(answer, current.question.acceptedAnswers);
  function advance(ok: boolean) {
    if (!current || !deck || advanceLock.current) return;
    advanceLock.current = true;
    setResults(r => [...r, { entry: current, correct: ok, answer }]);
    if (index === deck.length - 1) setDone(true);
    else { setIndex(i => i + 1); setRevealed(false); setAnswer(''); setChecked(false); }
  }
  const wrong = results.filter(r => !r.correct);
  return <div className="wrap session">
    <div className="session-bar"><Link className="back" to={backTo}><ChevronLeft size={17}/> {banks.length > 1 ? 'Về chủ đề' : 'Về bài học'}</Link><span>{title}</span><span>{mode === 'cards' ? 'Thẻ ghi nhớ' : 'Luyện điền từ'}</span></div>
    {!deck ? <section className="exercise setup">
      <span className="setup-icon"><PencilLine size={28}/></span>
      <span className="eyebrow muted">MỘT BỘ ĐỀ MỚI CHO MỖI LƯỢT</span>
      <h1>{banks.length > 1 ? 'Luyện cả chủ đề' : 'Thử trí nhớ của bạn'}</h1>
      <p className="muted">{allItems.length} từ · {banks.reduce((sum, l) => sum + l.questions.length, 0)} câu hỏi trong ngân hàng</p>
      <fieldset className="count-options"><legend>Số câu trong lượt này</legend>{[10, 20, 30].filter(n => n <= allItems.length).map(n => <label className={count === n ? 'selected' : ''} key={n}><input type="radio" name="count" checked={count === n} onChange={() => setCount(n)}/>{n} câu</label>)}</fieldset>
      <p className="hint-option">Có gợi ý nghĩa tiếng Việt. Điền từ hoặc cụm từ đã học.</p>
      <p className="setup-note">Mỗi từ xuất hiện một lần trong đề. {banks.length > 1 && 'Câu hỏi được chia đều giữa các bài.'}<br/>Câu chưa xuất hiện trong tab này được ưu tiên.</p>
      <button className="button primary" onClick={start}><Shuffle size={18}/> Bắt đầu luyện tập</button>
    </section> : done ? <section className="result">
      <span className="result-icon"><Check size={34}/></span><span className="eyebrow muted">MỘT BƯỚC NHỎ NỮA RỒI</span><h1>Hoàn thành lượt luyện!</h1>
      <p>{mode === 'cards' ? 'Bạn tự đánh giá đã nhớ' : 'Bạn trả lời đúng'} <strong>{results.filter(r => r.correct).length}/{deck.length}</strong> {mode === 'cards' ? 'từ' : 'câu'}.</p>
      {wrong.length > 0 ? <><h3>{wrong.length} từ cần luyện thêm</h3><div className="wrong-list">{wrong.map(({ entry, answer: given }) => <div key={entry.item.id}><div><strong>{entry.item.term}</strong>{mode === 'practice' && <small>Bạn đã nhập: {given}</small>}</div><span>{entry.item.meaningVi}</span></div>)}</div><p className="retry-note">Luyện lại sẽ ưu tiên một câu hỏi khác cho cùng từ.</p></> : <p>Bạn đã làm tốt. Thử thêm một bài mới nhé!</p>}
      <div className="actions">{wrong.length > 0 && <button className="button primary" onClick={retryWrong}><RotateCcw size={17}/> Luyện lại câu chưa nhớ</button>}<button className="button secondary" onClick={() => reset(createQuiz(banks, mode === 'cards' ? allItems.length : count))}><Shuffle size={17}/> {mode === 'cards' ? 'Học lại với thứ tự mới' : 'Làm đề mới'}</button><Link className="button secondary" to={'/topics/' + topicId}>Chọn bài khác</Link></div>
    </section> : current && <>
      <div className="session-progress"><span>{mode === 'cards' ? 'Nhớ trước, lật thẻ sau.' : current.lessonTitle}</span><strong>{index + 1} / {deck.length}</strong></div><progress value={index + 1} max={deck.length} aria-label="Tiến độ phiên học"/>
      <div className="exercise">{mode === 'cards' ? <>
        <span className="eyebrow muted">{revealed ? 'ĐÁP ÁN' : 'BẠN CÓ NHỚ TỪ TIẾNG ANH?'}</span><h1>{revealed ? current.item.term : current.item.meaningVi}</h1>
        {revealed ? <><span className="ipa">{[current.item.ipa, current.item.partOfSpeech].filter(Boolean).join(' · ')}</span><p className="card-meaning">{current.item.meaningVi}</p>{current.item.examples.map((example, i) => <blockquote key={i}>{example.text}<small>{example.translation}</small></blockquote>)}</> : <p className="sentence">{current.question.prompt}</p>}
        <div className="card-controls">{!revealed ? <button className="button primary" onClick={() => setRevealed(true)}><Layers size={18}/> Hiện đáp án</button> : <><p className="muted">Bạn nhớ từ này thế nào?</p><div className="actions centered"><button className="button secondary" onClick={() => advance(false)}><RotateCcw size={17}/> Chưa nhớ</button><button className="button primary" onClick={() => advance(true)}><Check size={17}/> Nhớ rồi</button></div></>}</div>
      </> : <>
        <span className="eyebrow muted">ĐIỀN TỪ TIẾNG ANH</span><h2>{current.item.meaningVi}</h2>
        <p className="sentence">{current.question.prompt}</p>
        <form onSubmit={e => { e.preventDefault(); if (!checked) { if (answer.trim()) setChecked(true); } else advance(correct); }}>
          <label className="answer-label" htmlFor="answer">Câu trả lời của bạn</label><input ref={inputRef} id="answer" className="answer-input" autoComplete="off" autoCapitalize="none" spellCheck={false} placeholder="Nhập từ hoặc cụm từ…" value={answer} disabled={checked} onChange={e => setAnswer(e.target.value)}/>
          {checked && <div role="status" className={'feedback ' + (correct ? 'correct' : 'incorrect')}>{correct ? <Check size={21}/> : <X size={21}/>}<div><strong>{correct ? 'Chính xác!' : 'Cùng ghi nhớ lại nhé.'}</strong><p>{current.item.term} — {current.item.meaningVi}</p><small>{current.question.explanationVi}</small></div></div>}
          <button className="button primary" disabled={!answer.trim()} type="submit">{checked ? (index === deck.length - 1 ? 'Xem kết quả' : 'Câu tiếp theo') : 'Kiểm tra đáp án'}</button>
        </form>
      </>}</div>
      <div className="session-tools">{mode === 'cards' && <button className="text-btn" disabled={index === 0} onClick={() => { setIndex(i => i - 1); setResults(r => r.slice(0, -1)); setRevealed(false); }}><ChevronLeft size={16}/> Thẻ trước</button>}<button className="text-btn" onClick={() => reset(createQuiz(banks, mode === 'cards' ? allItems.length : count))}><Shuffle size={16}/> {mode === 'cards' ? 'Xáo trộn và bắt đầu lại' : 'Tạo đề khác và bắt đầu lại'}</button></div>
      <p className="session-hint">Chỉ giữ lịch sử chọn câu trong tab đang mở. Tải lại trang sẽ bắt đầu lại.</p>
    </>}
  </div>;
}
