/**
 * Base class for expected, business-level failures. Services throw these; the HTTP error
 * middleware maps each subclass to a status code, so services never know about HTTP.
 */
export abstract class DomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}

/** The requested resource does not exist (HTTP 404). */
export class NotFoundError extends DomainError {}

/** The request clashes with existing state, e.g. a unique email or event code (HTTP 409). */
export class ConflictError extends DomainError {}

/** Credentials or token are missing, wrong or expired (HTTP 401). */
export class AuthenticationError extends DomainError {}

/** The caller is known but not allowed to do this, e.g. a non-admin creating events (HTTP 403). */
export class ForbiddenError extends DomainError {}

/**
 * A well-formed request that the current state does not allow, e.g. booking a past event or
 * creating an event dated in the past (HTTP 422).
 */
export class BusinessRuleError extends DomainError {}

/** One problem with one input field; `path` is dot-separated, e.g. "email". */
export interface ValidationIssue {
  path: string;
  message: string;
}

/** The request itself is malformed, judged without looking at stored state (HTTP 400). */
export class ValidationError extends DomainError {
  constructor(
    message: string,
    readonly details: ValidationIssue[] = [],
  ) {
    super(message);
  }
}
