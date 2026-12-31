// Saves what the client edits on staging, as commits on the staging branch. See docs/editor.md.
// Every request needs the passcode in the x-editor-passcode header.
import { handle } from '../../src/editor/api.ts';
import { serve } from '../../src/editor/serve.ts';

export default serve(handle);

export const config = {
  path: '/api/editor',
  rateLimit: { windowLimit: 30, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};
