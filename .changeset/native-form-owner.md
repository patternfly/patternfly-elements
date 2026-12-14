---
"@patternfly/pfe-core": patch
---

Forward `InternalsController.form` to the native `ElementInternals.form` getter.
The property was previously declared in TypeScript without a runtime
implementation, preventing form-associated elements from reading their form owner.
