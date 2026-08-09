// find-and-replace dictionary for squanlib error text
export const ERROR_REPLACEMENTS = {

};

// fallback shown when no rule in ERROR_REPLACEMENTS matches.
const DEFAULT_MESSAGE = "That input isn't valid. Double-check the notation and try again.";

export function humanizeError(rawMessage) {
    const msg = String(rawMessage ?? '');
    for (const [find, replace] of Object.entries(ERROR_REPLACEMENTS)) {
        if (msg.includes(find)) return replace;
    }
    return DEFAULT_MESSAGE;
}
