// Replaces Next's old-browser polyfills (see next.config.mjs). Every browser Next 16 supports (Chrome and
// Edge 111+, Firefox 111+, Safari 16.4+) already has the rest; only URL.canParse is newer than that.
if (!("canParse" in URL)) {
  URL.canParse = function (url, base) {
    try {
      return !!new URL(url, base);
    } catch {
      return false;
    }
  };
}
