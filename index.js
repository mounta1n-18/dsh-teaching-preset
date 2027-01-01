// dsh-teaching-preset: umbrella host entry. The teaching host and the vendored
// rich-ui host share one bundle; rich-ui is composed here because the host
// module router only reliably resolves the bundle's root entry for link installs.
import { apply as applyTeaching } from './packages/teaching/index.js';
import { apply as applyRichUi } from './packages/rich-ui-next/lib/host/index.js';

export * from './packages/teaching/index.js';

export const inject = ['systemPrompt'];

export function apply(ctx) {
  applyTeaching(ctx);
  try {
    applyRichUi(ctx, {});
  } catch (err) {
    console.warn('[teaching-preset] rich-ui host unavailable:', err && err.message ? err.message : err);
  }
}
