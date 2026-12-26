// Draft notes ("sample", "gap: ...") for the team. Temporary, and the same in every
// language. Delete a note from notes.json and it disappears from the site.
import notes from './notes.json';

/** Looks up a note by its path in notes.json, e.g. 'contact.replyTime' */
export const findNote = (id: string): string | undefined => {
  const found = id.split('.').reduce<unknown>((node, key) => (node as Record<string, unknown> | undefined)?.[key], notes);
  return typeof found === 'string' ? found : undefined;
};
