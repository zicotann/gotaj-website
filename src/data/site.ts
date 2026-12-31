// Contact details and links shared by every page.
export const contact = {
  name: 'Matthew Tee',
  email: 'matthew.tee@gotajceramics.com',
  phone: '+6019-2220018',
  phoneHref: 'tel:+60192220018',
};

export const quoteHref = ({ page, path }: { page: string; path: (href: string) => string }) =>
  page === '/rfq' ? '#request' : path('/rfq');
