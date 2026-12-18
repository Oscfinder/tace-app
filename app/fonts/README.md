# Fonts

`general-sans-*.woff2` is **General Sans** from Fontshare (Indian Type Foundry), downloaded from
`cdn.fontshare.com` and served from this site, so pages do not wait for another website and no
visitor details are sent to it. Fontshare fonts are free for personal and commercial use under the
ITF Free Font License (https://www.fontshare.com/licenses/itf-ffl): self-hosting is allowed; keep this
note with the files. Loaded in `app/layout.tsx` with `next/font/local`.

`quicksand-latin-variable.woff2` is **Quicksand** (Google Fonts, SIL Open Font License 1.1), the latin
subset as one variable font covering weights 300 to 700. It is served from this site rather than via
`next/font/google`, so builds do not depend on Google being reachable (a Vercel build failed on that
fetch) and no visitor details are sent to Google.
