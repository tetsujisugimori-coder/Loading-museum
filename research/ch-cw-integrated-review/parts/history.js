if (location.protocol === 'http:') {
  const portalLink = document.querySelector('[data-iphone-portal]');
  if (portalLink) {
    const address = new URL('/', location.href);
    address.port = '8765';
    portalLink.href = address.href;
    portalLink.closest('[data-iphone-lan-open]').hidden = false;
  }
}
