import { standards } from 'eunomia-standards/eslint';

// The rules come from the package. A rule that is wrong for some files gets an override after them, here,
// where a reviewer sees it. The HTTP client the project uses goes in the `httpClients` option.
export default [...standards({ tsconfigRootDir: import.meta.dirname })];
