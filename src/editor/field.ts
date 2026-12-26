// The box where a text is edited. Highlights are shown in colour, never as code, and
// what comes out is checked before it reaches the page.
import { checkText, missingStyles, pieces, type Problem } from './markup.ts';

const looks = ['accent', 'green', 'strong', 'dark'];

/** A highlighted or linked part of the text */
function part(name: string) {
  const element = document.createElement('span');
  element.className = `ed-part ed-part--${looks.includes(name) ? name : 'link'}`;
  element.dataset.part = name;
  return element;
}

function fillField(field: HTMLElement, raw: string, valueText: (name: string) => string, noteText: (id: string) => string) {
  field.replaceChildren();
  let here: Node = field;
  const chip = (token: string, text: string) => {
    const element = document.createElement('span');
    element.className = 'ed-chip';
    element.contentEditable = 'false';
    element.dataset.token = token;
    element.textContent = text;
    here.appendChild(element);
  };
  for (const { type, value } of pieces(raw)) {
    if (type === 'text') here.appendChild(document.createTextNode(value));
    else if (type === 'break') here.appendChild(document.createElement('br'));
    else if (type === 'value') chip(`{${value}}`, valueText(value));
    else if (type === 'note') chip(`<note id="${value}"/>`, noteText(value));
    else if (type === 'close') here = here === field ? here : here.parentNode!;
    else {
      here = here.appendChild(part(value));
    }
  }
}

function readField(node: Node): string {
  return [...node.childNodes]
    .map((child) => {
      if (child.nodeType === Node.TEXT_NODE) return child.nodeValue!.replace(/[\u00a0\s]+/g, ' ');
      if (!(child instanceof HTMLElement)) return '';
      if (child.dataset.token) return child.dataset.token;
      if (child.tagName === 'BR') return '<br/>';
      const inside = readField(child);
      return child.dataset.part ? `<${child.dataset.part}>${inside}</${child.dataset.part}>` : inside;
    })
    .join('');
}

export function createField(options: {
  raw: string;
  original: string;
  label: string;
  valueText: (name: string) => string;
  noteText: (id: string) => string;
  onChange: (raw: string) => void;
  onProblem: (problem: Problem | 'select' | null) => void;
  highlightLabel: string;
}) {
  const field = document.createElement('div');
  field.className = 'ed-field';
  field.setAttribute('role', 'textbox');
  field.setAttribute('aria-multiline', 'true');
  field.setAttribute('aria-label', options.label);
  field.contentEditable = 'plaintext-only';
  if (field.contentEditable !== 'plaintext-only') field.contentEditable = 'true';

  let good = options.raw;
  const show = (raw: string) => fillField(field, raw, options.valueText, options.noteText);
  show(good);

  field.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') e.preventDefault();
  });
  field.addEventListener('paste', (e) => {
    e.preventDefault();
    const text = e.clipboardData?.getData('text/plain').replace(/\s+/g, ' ') ?? '';
    document.execCommand('insertText', false, text);
  });
  field.addEventListener('drop', (e) => e.preventDefault());
  const read = () => {
    let raw = readField(field).trim();
    const breaks = (text: string) => text.split('<br/>').length;
    // browsers add a line break of their own when a box is emptied or ends in a space
    if (breaks(raw) > breaks(options.original)) raw = raw.replace(/<br\/>$/, '');
    if (raw === '<br/>') raw = '';
    const problem = checkText(options.original, raw);
    if (problem === 'structure') {
      show(good);
      const end = document.createRange();
      end.selectNodeContents(field);
      end.collapse(false);
      getSelection()?.removeAllRanges();
      getSelection()?.addRange(end);
    }
    if (!problem) {
      good = raw;
      options.onChange(raw);
    }
    options.onProblem(problem);
    highlight.hidden = !!problem || !missingStyles(options.original, raw).length;
  };
  field.addEventListener('input', read);

  // brings back colour or bold after the whole text was retyped
  const highlight = document.createElement('button');
  highlight.type = 'button';
  highlight.className = 'ed-link';
  highlight.textContent = options.highlightLabel;
  highlight.addEventListener('mousedown', (e) => e.preventDefault()); // keep the selection
  highlight.addEventListener('click', () => {
    const range = getSelection()?.rangeCount ? getSelection()!.getRangeAt(0) : null;
    const inside = range?.startContainer === range?.endContainer && range?.startContainer.parentNode === field;
    if (!range || !inside || !range.toString().trim()) return options.onProblem('select');
    const [name] = missingStyles(options.original, readField(field).trim());
    if (name) range.surroundContents(part(name));
    read();
  });
  highlight.hidden = !missingStyles(options.original, good).length;
  return { field, highlight };
}
