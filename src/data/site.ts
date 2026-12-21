// Contact details and links shared by every page.
export const contact = {
  email: 'matthew.tee@gotajceramics.com',
  phone: '+6019-2220018',
  phoneHref: 'tel:+60192220018',
};

// Pages with a request form of their own. Everywhere else, "Request a quote"
// goes to the form on the Contact page.
const pagesWithForm = ['/', '/formers', '/contact'];

export const quoteHref = (pathname: string) =>
  pagesWithForm.includes(pathname.replace(/\/$/, '') || '/') ? '#request' : '/contact#request';
