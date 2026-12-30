// Both build consumers require a CommonJS export and accept an async result.
// Drop retired shortcuts without enabling broader attribute removal.
exports.minify = async function minify(html, options = {}) {
  const {
    removeScriptTypeAttributes,
    removeStyleLinkTypeAttributes,
    sortClassName,
    ...supportedOptions
  } = options;
  const {minify: minifyHtml} = await import('html-minifier');
  return minifyHtml(html, {sortClassNames: sortClassName, ...supportedOptions});
};
