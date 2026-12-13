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

/** The request clashes with existing state, e.g. a unique email or event code (HTTP 409). */
export class ConflictError extends DomainError {}
