// When several Settings files exist, the most recently modified one is used; on a tie, the first one listed.
export const settingsFileInUse = <File extends { readonly modifiedAt: Date }>(
    files: readonly File[],
): File | undefined =>
    files.reduce<File | undefined>(
        (newest, file) => (newest === undefined || file.modifiedAt > newest.modifiedAt ? file : newest),
        undefined,
    );
