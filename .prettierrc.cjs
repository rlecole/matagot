module.exports = {
    singleQuote: true,
    semi: true,
    printWidth: 120,
    trailingComma: 'all',
    // A quoted key is exempt from the naming rule, so the quotes a person wrote stay.
    quoteProps: 'preserve',
    overrides: [
        { files: '*.js', options: { trailingComma: 'es5' } },
        { files: '*.{js,ts,jsx,tsx,cjs,mjs,mts,scss,json,html,mdx}', options: { tabWidth: 4 } },
    ],
};
