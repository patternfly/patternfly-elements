import type { Context } from '@lit/context';
import type { PfV6Checkbox } from './pf-v6-checkbox.js';

import { createContextWithRoot } from '@patternfly/pfe-core/functions/context.js';

/**
 * Provided by a controlling (parent) checkbox. Nested checkboxes call
 * `childStateChanged` when their effective disabled state changes, so the
 * parent can recompute its aggregate state.
 */
export interface PfV6CheckboxParentController {
  childStateChanged(child: PfV6Checkbox): void;
}

export const context: Context<unknown, PfV6CheckboxParentController> =
  createContextWithRoot<PfV6CheckboxParentController>(Symbol('pf-v6-checkbox-context'));
