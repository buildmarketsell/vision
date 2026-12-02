# Friction

What made work here harder than it should be: hard to test, hard to find, a tool that lied. The agent that hits it adds a line, or fixes it on the spot if that is small. The weekly review reads the open lines; the same friction twice gets fixed next. Delete a line when it is fixed.

- [ ] 2026-12-01 · `fileSearch.spec.ts` (⌘P focus) has failed in full e2e runs (passed in the one on 2026-12-02) · if it fails again, find what the earlier specs leave behind
- [ ] 2026-12-02 · `board.spec.ts` (FigJam tools) failed once in a full e2e run (text never saved after a sticky note, line 62), passed 3/3 alone · if it fails again, the save after Escape is too slow under load: wait on the save, not a 5 s poll
