# What a real client supplies

1. Company name, logo and contractor license number.
2. Their real models, floor plans and finishes, so the 3D model can be changed to match.
3. Their price list for `src/domain/home.js`, and what is in and out of the all-in price.
4. Photos and words from real customers, with permission.
5. A server or form service for enquiries. Today nothing leaves the browser.
6. The yard rules for the cities they serve, checked by the person who files their permits.
7. How many homes the factory can build at once (`SLOTS` in `src/domain/leads.js`).
8. The lenders they work with, and a lawyer's check of the consent line and the "ways to pay" section.

Before launch: remove `noindex` in `src/layout/head.html`, the concept labels, and set `IS_DEMO` to `false`.
