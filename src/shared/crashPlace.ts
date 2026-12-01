const FRAME = /^ {4}at (?:async )?(?:[\w$.<>[\] ]{1,80} )?\(?(?:file:\/\/|node:|\/)[^\s()]{0,200}?([\w.-]{1,60}):(\d{1,7}):(\d{1,7})\)?$/;

/** An error's kind and where it happened. Never its message: it can quote what Dan wrote, and agents read the log. */
export function crashPlace(error: unknown): string {
  if (!(error instanceof Error)) return 'unknown kind';
  const kind = /^\w{1,40}$/.test(error.name) ? error.name : 'Error';
  const stack = error.stack ?? '';
  // The stack starts with the message. If it isn't where it should be, nothing in the stack can be trusted.
  const head = error.message ? `${error.name}: ${error.message}` : error.name;
  if (!stack.startsWith(`${head}\n`)) return kind;
  const frame = FRAME.exec(stack.slice(head.length + 1).split('\n')[0] ?? '');
  return frame ? `${kind} at ${frame[1]}:${frame[2]}:${frame[3]}` : kind;
}

/** Lets each place through a few times, so one crash in a loop can't bury the others or fill the disk. */
export function createCrashLimit(perPlace = 5, places = 200): (place: string) => boolean {
  const seen = new Map<string, number>();
  return (place) => {
    const count = seen.get(place) ?? 0;
    if (count >= perPlace || (count === 0 && seen.size >= places)) return false;
    seen.set(place, count + 1);
    return true;
  };
}
