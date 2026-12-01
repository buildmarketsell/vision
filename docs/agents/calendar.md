# VISION notes: calendar

- **Role:** see events and plan the day
- **Get there:** menu, Calendar
- **Verify:** `npm run control -- look calendar`; `calendar-page.spec.ts`, `todo-calendar.spec.ts`, `autoSchedule.spec.ts`
- **Affects:** to-do (plan blocks), focus (through `src/main/calendarBridge.ts`), dashboard
- **Keep in mind:** everything below

## Calendar (`src/features/calendar/`)
- Google Calendar API with Google sign-in (Dan, 2026-11-19: "i want to be able to add events and also connect more calendars"; replaced the read-only iCal link). Dan's own Google Cloud project gives the Client ID/secret (Desktop app type), pasted once in the Calendar view.
- Sign-in: browser + loopback redirect on 127.0.0.1 with PKCE (`googleAuth.ts`), scopes `calendar.readonly` + `calendar.events`. Any number of accounts; all their calendars appear, each in Google's color, show/hide per calendar (default follows Google's `selected`; missing means hidden).
- Secrets: client secret and refresh tokens are encrypted with `safeStorage` (Keychain) in `userData/calendar.json` (mode 600), never sent to the page or logged (`calendarConfig.ts`).
- Main fetches 14 days (`singleEvents=true`, Google expands repeats), cached 3 minutes; the view refreshes every 5. New events: `toGoogleEvent` in `src/shared/calendar.ts` validates the form; timed events use the Mac's time zone, all-day ends the next day (Google's rule).
- If Google drops a sign-in (`invalid_grant`), that account shows "sign in again". Keep the Google Cloud app "In production": in Testing, Google expires sign-ins after 7 days.
- Calendar page (Dan, 2026-11-19: "que sea mi calendario tipo como notion calendar"): picking Calendar in the menu fills the window with Notion Calendar's week (Monday first, 48px per hour, all-day row, now line, today's date in an accent circle). Prev/next/Today; click an empty slot (snapped to 30 min) or New event to add one in a popover. Layout math in `weekLayout.ts` (unit tested). Weeks come from `calendar:range` (max 62 days, cached 3 min, cleared after adding an event or changing accounts).
- Short events are at least one line tall (20 px) and put title and time on one line (`eventBox` in `weekLayout.ts`); a 15-minute event was 10 px and cut its text in half (Dan, 2026-11-23).
- Drag on empty space to pick a stretch (quarter hours, either direction, like Google Calendar; Dan 2026-11-19); a plain click picks an hour from the half hour. The picked stretch stays shaded while the popover is open. Math in `weekLayout.ts` (`minutesAt`, `dragRange`, `clickRange`).
- Popovers on a page go through `createPortal(…, document.body)`: dock panes clip fixed-position children.
- While the browser sign-in is open, the view shows "Waiting for Google…" with Cancel (3-minute limit). Before this, a sign-in Google blocked left every button silently disabled and Dan thought Save was broken (2026-11-19). Disabled buttons now look disabled (styles.css).
- Tests: `VISION_GOOGLE_TEST_BASE` points sign-in and the API at `tests/e2e/fixtures/fake-google.ts`, which also stands in for the browser.

## Auto-schedule, like Motion (`src/features/calendar/main/planStore.ts`, Dan 2026-11-21)
- To-dos with a plan (duration, priority ASAP/High/Medium/Low, Work or Personal hours, optional deadline, hard or soft, smallest piece) get time on the calendar by themselves. The plan lives on the to-do (`TodoItem.plan`, `src/shared/plan.ts`); Dan chose his To-do list over a second list. Schedule… in a to-do's right-click menu, the clock on hover, or the chips under it.
- Hours (Dan: job 9–17, his own projects in the rest of his time "but obviously i need to live too"): Work Mon–Fri 9:00–17:00, Personal Mon–Fri 18:30–21:30 and Sat–Sun 10:00–13:00 by default; changed in the Calendar page's Plan settings (sliders icon).
- The scheduler is pure and unit tested: `autoSchedule.ts` + `planWindows.ts`, adapted from Tactus (github.com/kevin-y-yu/tactus, MIT; keep the credit lines). 15-minute grid; priority + deadline urgency; hard deadlines guaranteed first when they fit; splits around meetings without leaving pieces below the minimum. Same input, same plan, so re-planning without changes writes nothing to Google.
- Time already planned counts as worked (`planProgress.ts`, unit tested): a 3h task done in 1h pieces shrinks after each piece; a block under way stays put. Rollover (Dan, 2026-11-23): a to-do whose planned time has all passed and isn't ticked off gets one more piece (its smallest piece, or 30 min when never split) at the next free moment, again after each piece, until it's done.
- Re-plans 1.5 s after a to-do or calendar change in VISION, and every 10 minutes. Busy = timed events in visible calendars, except all-day, "free" and VISION's own blocks. If any calendar can't be read (error, expired sign-in) the last plan stays: planning without it would put tasks over meetings.
- Blocks are copied to the Google calendar picked in Plan settings (Dan chose this so he sees them on his phone). Only events tagged `extendedProperties.private.visionBlock=1` are ever changed (`planSync.ts`); past ones stay as a record, a block under way whose to-do was finished is cut to end now. `plan.json` remembers `mirroredTo` before writing, so switching calendars or turning planning off cleans the old one. The week page draws blocks from the plan (outlined, with a circle; click → Mark done) and hides their Google copies.
- Test: `autoSchedule.spec.ts` (fake Google now does PATCH, DELETE and the tag filter).
