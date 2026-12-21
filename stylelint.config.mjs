export default {
  rules: {
    'at-rule-no-unknown': [true, {
      ignoreAtRules: ['custom-variant', 'theme', 'utility', 'source', 'plugin', 'variant'],
    }],
    'declaration-block-single-line-max-declarations': null,
  },
}
