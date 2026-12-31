// Saves comments made on staging to comments.json on the staging branch. See docs/editor.md.
// Every request needs the passcode in the x-editor-passcode header.
import { handleComments } from '../../src/editor/api.ts';
import { serve } from '../../src/editor/serve.ts';

export default serve(handleComments);

export const config = {
  path: '/api/comments',
  rateLimit: { windowLimit: 30, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};
