import { event } from '@pantho075/trackima';
import { answer } from './progress.js';

// A lesson's quiz: every question under "Check yourself", or only question `only` (the dojo shows one per card).
export default function Quiz({ lesson, picked, only }) {
  if (!lesson.quiz.length) return null;
  const qs = lesson.quiz.map((q, qi) => [q, qi]).filter(([, qi]) => only == null || qi === only);
  const list = qs.map(([q, qi]) => {
    const got = picked?.[qi]; const right = got === q.answer;
    return (
      <div key={qi} className={'ac-q' + (right ? ' ok' : '')}>
        <div className="ac-qt" dangerouslySetInnerHTML={{ __html: q.q }} />{/* a div, not a p: questions may hold <pre>, which a <p> cannot contain (the HTML parser splits it and hydration fails) */}
        <div className="ac-opts" role="group" aria-label={`Question ${qi + 1}`}>
          {q.options.map((o, oi) => (
            <button key={oi} type="button" className={got === oi ? (oi === q.answer ? 'right' : 'wrong') : ''} aria-pressed={got === oi} onClick={() => { event('quiz_answer', { lesson: lesson.id, q: qi + 1, correct: oi === q.answer }); answer(lesson.id, qi, oi); }} dangerouslySetInnerHTML={{ __html: o }} />
          ))}
        </div>
        <p className="ac-why" aria-live="polite">{got == null ? '' : right ? <><b>Right.</b> <span dangerouslySetInnerHTML={{ __html: q.why }} /></> : q.whyNot?.[got] ? <><b>Not quite.</b> <span dangerouslySetInnerHTML={{ __html: q.whyNot[got] }} /></> : 'Not quite. Try another answer.'}</p>
      </div>
    );
  });
  if (only != null) return list;
  return (
    <section className="ac-quiz" id="quiz" aria-labelledby="quiz-h">
      <h2 id="quiz-h">Check yourself</h2>
      {list}
    </section>
  );
}
