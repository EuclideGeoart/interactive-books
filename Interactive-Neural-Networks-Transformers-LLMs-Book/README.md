# Book IV — Interactive Neural Networks, Transformers & LLMs

**Public beta:** 66 interactive chapters across 15 parts. Exhaustive final browser acceptance remains incomplete. Earlier validation and the remaining limitations are described in [PUBLIC_BETA_VALIDATION.md](documentation/PUBLIC_BETA_VALIDATION.md).

Copyright © 2026 Mario Balit. Original educational content is licensed under CC BY-NC-SA 4.0; original software and code remain all rights reserved. See the [copyright and licensing notice](public/COPYRIGHT_AND_LICENSING.txt) for scope and third-party terms.

## Build

Use Node 24.18.0 and the independent lockfile in this directory:

```sh
npm ci
npm run build
```

The root-mounted static site is generated in `dist/`. `BOOK_BASE` defaults to `/`; `npm run build:subpath` builds a separate subpath edition. The historical local launcher and validation handoffs describe earlier development conditions, not the public beta authorization.
