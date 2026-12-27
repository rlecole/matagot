// Opens Google's window and gives the access token once the Owner agrees. A window that is closed, blocked
// or refused rejects with an 'upstream' DomainError whose message the Owner can act on.
// Google opens the window only from a tap: call it from the tap's handler, before any await.
export interface GoogleAccount {
    requestAccess(): Promise<string>;
}
