/** The current time, injected so time-dependent rules can be tested without waiting. */
export type Clock = () => Date;

export const systemClock: Clock = () => new Date();
