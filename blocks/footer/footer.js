import { getConfig, getMetadata } from '../../scripts/ak.js';
import { loadFragment } from '../fragment/fragment.js';

const FOOTER_PATH = '/fragments/nav/footer';

/**
 * loads and decorates the footer
 * @param {Element} el The footer element
 */
export default async function init(el) {
  const { locale } = getConfig();
  const footerMeta = getMetadata('footer');
  const path = footerMeta || FOOTER_PATH;
  try {
    const fragment = await loadFragment(`${locale.prefix}${path}`);
    fragment.classList.add('footer-content');

    const sections = [...fragment.querySelectorAll('.section')];

    if (sections.length) {
      sections[0].classList.add('footer-brand');
      const last = sections[sections.length - 1];
      last.classList.add('footer-bottom');
      // Re-open cookie consent preferences (handled in scripts/utils/consent.js).
      // Authors can place their own link to #cookie-preferences instead.
      if (!fragment.querySelector('a[href$="#cookie-preferences"]')) {
        const prefs = document.createElement('p');
        prefs.innerHTML = '<button type="button" class="footer-cookie-prefs" data-cookie-preferences>Cookie preferences</button>';
        (last.querySelector('.default-content') || last).append(prefs);
      }
      for (let i = 1; i < sections.length - 1; i += 1) {
        sections[i].classList.add('footer-col');
      }
    }

    el.append(fragment);
  } catch (e) {
    throw Error(e);
  }
}
