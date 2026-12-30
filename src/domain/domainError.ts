// An expected failure, with the kind a caller branches on. Add a kind when the app meets a new one.
type DomainErrorKind = 'not-found' | 'conflict' | 'invalid' | 'unauthenticated' | 'upstream';

// A function that promises only one kind of refusal says so: DomainError<'conflict'>.
export class DomainError<Kind extends DomainErrorKind = DomainErrorKind> extends Error {
    readonly kind: Kind;

    constructor(kind: Kind, message: string, options?: ErrorOptions) {
        super(message, options);
        this.name = 'DomainError';
        this.kind = kind;
    }
}
