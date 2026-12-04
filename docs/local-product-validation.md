# Local product validation

Baseline is bba54a8b23c43cc80ec203b762c6c887f86c77ed, the Phase 19 merge.

## Live browser and API

Edge used existing demo sign-ins and checked four pages for each role at 390 and 1440 pixels. Grower pages included dashboard, owned listings, listing detail and order detail. Factory pages included dashboard, offers, procurement and order detail. Admin pages included overview, verification lookup, settlement detail and listing lookup. The sample recorded zero failed HTTP responses, uncaught page errors or horizontal overflow. The full browser suite exercises public authentication, onboarding, lifecycle and admin mutations with fixtures.

The Admin order lookup initially required clicking a second link after submitting the ID. It now opens order details on submit and has a browser regression assertion.

On a new fictional demo listing, live HTTP verified factory discovery and request submission, grower acceptance, pickup, collection at 121.25 kg, server settlement of BDT 4,183.13, payment submission, rejection, resubmission, confirmation and explicit completion. Independent reads confirmed the order was COMPLETED, the listing was SOLD, and both receipt decisions remained present. Same-key replay returned the original attempt. Wrong-role listing editing and admin payment confirmation returned 403. Early collection and early completion returned 409.

Demo records retained are listing 9 (PHASE20_SMOKE_1796405028009), request 6, order 6, settlement 6 and attempts 10 and 11. The test records fictional payment details. It did not move funds. Existing records were preserved. The live mutation journey used HTTP, and it did not repeat every mutation in the browser or create concurrent competing requests. No migrations were run.

## Automated checks and release gaps

Passed: 61 Playwright tests, 6 frontend unit tests and both scheduler tests. Frontend and backend builds and TypeScript checks passed, as did frontend ESLint and changed-file Prettier. Vite emitted two non-blocking Zod annotation warnings. Backend PostgreSQL integration was excluded because the existing suites execute migrations. Backend ESLint requires legacy mode and reported 5 existing errors and 150 warnings across 124 files.

Moved the Nodemailer type declarations to development dependencies without changing any resolved version. The backend production audit moved from 3 critical, 53 high, 61 moderate and 7 low findings to 2 critical, 50 high, 58 moderate and 5 low. Remaining critical paths are Express proxy-addr through NestJS and cross-spawn through TypeORM and Argon2 dependency chains. These remain release blockers pending compatibility verification across their parent packages. The production JWT guard and disabled TypeORM synchronization remain in place.
