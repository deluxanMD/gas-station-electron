import { z } from 'zod';

// Zod tries `new Function` once to see whether it may compile parsers. The page's CSP forbids that: the error is
// caught, but the browser still reports a violation.
z.config({ jitless: true });
