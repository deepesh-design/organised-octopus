(() => {
  const links = document.querySelectorAll('a[href*="pieces/"]');
  links.forEach((link) => {
    if (!link.querySelector('img')) return;
    link.classList.add('oo-stock-link');
    const image = link.querySelector('img');
    const label = image.getAttribute('alt') || 'Product';
    link.setAttribute('aria-label', `${label} — out of stock`);
    if (!link.querySelector('.oo-stock-badge')) {
      const badge = document.createElement('span');
      badge.className = 'oo-stock-badge';
      badge.textContent = 'Out of stock';
      badge.setAttribute('aria-hidden', 'true');
      link.appendChild(badge);
    }
  });
})();
