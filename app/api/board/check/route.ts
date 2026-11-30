import { json, err, body, wrap } from '@/lib/http';
import { guard } from '@/lib/teacher';
import { content } from '@/lib/game';
import { checkAnswer, validAnswerShape } from '@/lib/check';

export const dynamic = 'force-dynamic';

// Тақтадағы интерактивті тексеру (мұғалім немесе тақтаға шыққан оқушы). Оқушы жауабы ретінде сақталмайды.
export const POST = wrap(async (req) => {
  const g = await guard(); if (g) return g;
  const b = await body(req);
  const { questions } = await content();
  const qq = questions.find((x) => x.id === b.questionId);
  if (!qq || !['slot', 'choice', 'numeric'].includes(qq.kind)) return err('bad_question', 'Тапсырма табылмады');
  if (!validAnswerShape(qq.kind, b.answer)) return err('bad_answer', 'Жауап пішімі дұрыс емес');
  const correct = checkAnswer(qq.kind, qq.answer, b.answer);
  return json({ correct, ...(correct ? { full: qq.answer.full || null, solution: qq.solution } : {}) });
});
