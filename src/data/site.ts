// Contact details and links shared by every page.
export const contact = {
  name: 'Matthew Tee',
  email: 'matthew.tee@gotajceramics.com',
  phone: '+6019-2220018',
  phoneHref: 'tel:+60192220018',
};

// Pages with a request form of their own. Everywhere else, "Request a quote"
// goes to the form on the Contact page.
const pagesWithForm = ['/', '/formers', '/contact'];

/** Takes `page` and `path` from useI18n, so the link stays in the current language. */
export const quoteHref = ({ page, path }: { page: string; path: (href: string) => string }) =>
  pagesWithForm.includes(page) ? '#request' : path('/contact#request');
