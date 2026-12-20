/* GitHub Pages serves the same static document for every query string. */
(function () {
  'use strict';
  var current = '3.3';
  // Also allow the source package to be previewed directly from disk.
  if (location.protocol !== 'https:' && location.protocol !== 'http:') return;
  var url = new URL(location.href);
  var versions = url.searchParams.getAll('v');
  if (versions.length === 1 && versions[0] === current) return;
  if (versions.some(function (version) { return version !== current; })) {
    document.documentElement.hidden = true;
    location.replace(new URL('./expired.html', url).href);
    return;
  }
  // Keep lite/open switches and the #letter fragment on unversioned links.
  url.searchParams.set('v', current);
  location.replace(url.href);
}());