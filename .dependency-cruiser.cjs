const { standards } = require('eunomia-standards/dependency-cruiser');

// The rules come from the package. The frameworks the project uses go in the `frameworks` option, and the
// files nothing imports by design in `entryPoints`.
module.exports = standards();
