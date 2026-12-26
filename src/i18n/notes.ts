// Draft notes ("sample", "gap: ...") that mark what is not confirmed yet.
//   notes.json     every note, under its own id. Delete one and it disappears from the site.
//   answers.json   what the client filled in on staging: true for confirmed, or the answer
//                  by language. An answer is shown in place of the note.
import answers from './answers.json';
import { editing } from './config';
import { answerFor, find } from './lookup';
import notes from './notes.json';

const escape = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const isAnswered = (id: string) => answerFor(answers, id, 'en') !== null;

/** The note's tag, its answer, or nothing. */
export function noteHtml(id: string, language: string, tagClass = 'tag-sample', answerClass = '') {
  const note = find(notes, id);
  if (typeof note !== 'string') return '';
  const answer = answerFor(answers, id, language);
  if (answer === true) return '';
  const editable = editing ? ` data-note="${escape(id)}" data-tag-class="${tagClass}" data-answer-class="${answerClass}"` : '';
  if (answer === null) return `<span class="${tagClass}"${editable}>${escape(note)}</span>`;
  const css = answerClass && ` class="${answerClass}"`;
  return css || editable ? `<span${css}${editable}>${escape(answer)}</span>` : escape(answer);
}
