// An expected failure, with the kind a caller branches on. Add a kind when the app meets a new one.
type DomainErrorKind = 'not-found' | 'conflict' | 'invalid' | 'unauthenticated' | 'upstream';

export class DomainError extends Error {
    readonly kind: DomainErrorKind;

    constructor(kind: DomainErrorKind, message: string, options?: ErrorOptions) {
        super(message, options);
        this.name = 'DomainError';
        this.kind = kind;
    }
}
