import React, { createContext, useContext, useState } from 'react';
import { contact } from '../../data/site';

type ProductItem = {
  id: string;
  slug: string;
  title: string;
  coverImage?: string;
  finish?: string;
  dimensions?: string;
};
type ServiceItem = { id: string; serviceName: string; heroImage?: string };

// Digits only, with the country code.
const mobile = contact.phoneHref.replace(/\D/g, '');

export const sales = {
  whatsapp: '60123456789',
  wechat: 'GotajCeramicsMY',
  telegram: 'gotajceramics',
  // Placeholder LINE Official Account ID, until Gotaj confirms it.
  line: '@gotajceramics',
  // Assumes the sales number is also registered on Viber and Zalo.
  viber: mobile,
  zalo: mobile,
  email: contact.email,
  phoneHref: contact.phoneHref,
};

type Inquiry =
  | { type: 'general' | 'comparison' | 'selection' | 'rework' | 'other' }
  | { type: 'product'; product: ProductItem }
  | { type: 'service'; service: ServiceItem };

interface ChatContext {
  inquiry: Inquiry | null;
  close: () => void;
  openInquiry: (source?: 'general' | 'comparison' | 'selection' | 'rework' | 'other') => void;
  openProductInquiry: (product: ProductItem) => void;
  openServiceInquiry: (service: ServiceItem) => void;
}

const OmnichannelChatContext = createContext<ChatContext | null>(null);

export function OmnichannelChatProvider({ children }: React.PropsWithChildren) {
  const [inquiry, setInquiry] = useState<Inquiry | null>(null);
  return (
    <OmnichannelChatContext.Provider value={{
      inquiry,
      close: () => setInquiry(null),
      openInquiry: (type = 'general') => setInquiry({ type }),
      openProductInquiry: product => setInquiry({ type: 'product', product }),
      openServiceInquiry: service => setInquiry({ type: 'service', service }),
    }}>
      {children}
    </OmnichannelChatContext.Provider>
  );
}

export function useOmnichannelChat() {
  const context = useContext(OmnichannelChatContext);
  if (!context) throw new Error('Missing OmnichannelChatProvider');
  return context;
}
