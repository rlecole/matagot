// The line that a tool adds to name itself says nothing about the change.
const bodyNotOnlyGenerated = ({ body }) => {
    const lines = (body ?? '').split('\n').filter((line) => line.trim() !== '');
    const onlyGenerated = lines.length > 0 && lines.every((line) => /^(🤖 )?Generated with /.test(line));
    return [!onlyGenerated, 'body may not hold only a "Generated with" line'];
};

module.exports = {
    extends: ['@commitlint/config-conventional'],
    plugins: [{ rules: { 'body-not-only-generated': bodyNotOnlyGenerated } }],
    rules: {
        'header-max-length': [0, 'always', 100],
        // Footers are no body: a commit that holds only `Co-Authored-By:` or `BREAKING CHANGE:` is refused.
        'body-empty': [2, 'never'],
        'body-not-only-generated': [2, 'always'],
    },
};
