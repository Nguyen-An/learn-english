import { useEffect, useState, type ReactNode } from 'react';
import { loadLesson, type Lesson } from './content';
export function LessonLoader({ ids, children }: { ids: string[]; children: (lessons: Lesson[]) => ReactNode }) {
  const signature = JSON.stringify(ids);
  const [state, setState] = useState<{ key: string; data?: Lesson[]; error?: string }>({ key: '' });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    setState({ key: signature });
    Promise.all((JSON.parse(signature) as string[]).map(loadLesson)).then(data => {
      if (active) setState({ key: signature, data });
    }).catch(() => {
      if (active) setState({ key: signature, error: 'Chưa tải được bài học. Kiểm tra kết nối rồi thử lại nhé.' });
    });
    return () => { active = false; };
  }, [signature, attempt]);
  if (state.key !== signature || (!state.data && !state.error)) return <div className="wrap empty" role="status">Đang mở bài học…</div>;
  if (state.error) return <div className="wrap empty" role="alert"><p>{state.error}</p><button className="button primary" onClick={() => setAttempt(a => a + 1)}>Thử lại</button></div>;
  return children(state.data!);
}
