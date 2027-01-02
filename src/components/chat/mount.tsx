import matthew from '../../assets/about/matthew.webp';
import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Check, ExternalLink, ChevronDown, Copy, Mail, MapPin, MessageCircleMore, Phone, X } from 'lucide-react';
import { useSessionField } from './useSessionField';
import { createRoot } from 'react-dom/client';
import { contact } from '../../data/site';
import { malaysiaTime, untilNextMinute } from '../../scripts/malaysiaTime';
import { OmnichannelChatProvider, sales, useOmnichannelChat } from './OmnichannelChatContext';

import { getItems } from '../../scripts/basket';

let copy: Record<string, string>;
const label = (key: string) => copy[key];

export function mount(host: HTMLElement) {
  copy = JSON.parse(host.dataset.copy!);
  createRoot(host).render(<OmnichannelChatProvider><OmnichannelChat /></OmnichannelChatProvider>);
}

const secondary = 'sales-secondary';
const channelAction = 'sales-channel';
const circle = 'sales-circle';
const greetingKey = 'gotaj-contact-seen';
const handoffNames = { wechat: 'WeChat', line: 'LINE', viber: 'Viber', zalo: 'Zalo' };
// LINE only accepts a prefilled message in its phone app.
const onPhone = /Android|iPhone|iPad/i.test(navigator.userAgent);

function Brand({ name }: { name: 'whatsapp' | 'wechat' | 'telegram' | 'line' | 'viber' | 'zalo' }) {
  return <svg aria-hidden="true" width={31} viewBox="0 0 24 24">
    {name === 'whatsapp' ? <>
      <path d="M3 21l1.4-5A9.4 9.4 0 1 1 8 19.8Z" fill="none" stroke="currentColor" strokeWidth="1.8"/>
      <path fill="currentColor" d="M8 6.8q-2 1.5-.6 4.4 2.4 4.6 7.2 5.6 2.8.4 3-2.4l-3.2-1.6-1.4 1.5q-2.7-1.4-3.5-3.6l1-1.2-1.2-2.7Z"/>
    </> : name === 'line' ? <>
      <path fill="currentColor" d="M12 2C6 2 1 5.8 1 10.6c0 4.3 3.8 7.8 9 8.5 1 .2 1 .5.7 2.2-.2 1.1.3 1.1 1.2.7C17.6 19 23 15 23 10.6 23 5.8 18 2 12 2Z"/>
      <path stroke="white" strokeWidth="1.25" fill="none" strokeLinecap="round" strokeLinejoin="round" d="M5 8.5v4h2.2M9 8.5v4m2 0v-4l3 4v-4m4.8 0H16v4h2.8M16 10.5h2.4"/>
    </> : name === 'viber' ? <>
      <path fill="currentColor" d="M12 1C3 1 1.5 4 1.5 11c0 5 1.3 7.6 4.8 8.8V23l4-2.7C20 21 22.5 18 22.5 11S21 1 12 1Z"/>
      <path fill="white" d="M7 5.7q-2.8 1.6-.7 5.3 3 5.3 8 6 2.3.2 3.3-2.4l-3.3-2.4-1.8 1.4q-3-1.3-3.5-3.7l1.1-1.4-2-2.8Z"/>
      <path fill="none" stroke="white" strokeLinecap="round" d="M12 5q6 0 6 6m-6-4q4 0 4 4m-4-2q2 0 2 2"/>
    </> : name === 'zalo' ? <>
      <rect x="1" y="1" width="22" height="22" rx="6" fill="currentColor"/>
      <path stroke="white" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" d="M4 8.5h4L4 15h4M13 11v4M15.5 8v7"/>
      <circle cx="11.2" cy="13" r="1.9" fill="none" stroke="white" strokeWidth="1.4"/>
      <circle cx="19" cy="13" r="1.9" fill="none" stroke="white" strokeWidth="1.4"/>
    </> : name === 'telegram'  ? <>
      <circle cx="12" cy="12" r="11" fill="currentColor"/>
      <path fill="white" d="M5 11.5 18 6q1-.3.8 1l-2 10q-.2 1-1.4.4L11 14q-.5-.4.1-1l5-4.5-7 4.3q-.6.4-1.3.2L5 12.2q-.7-.3 0-.7"/>
    </> : <g fill="currentColor">
      <path d="M4 15Q-3 9 3 4Q10-1 17 5Q21 11 15 15Q12 18 7 16L3 18Z"/>
      <path stroke="#faf8f5" d="M20 19Q26 15 22 10Q17 5 11 10Q6 15 11 19Q14 22 18 20L21 22Z"/>
      {[6,12,14,19].map(x => <circle key={x} cx={x} cy={x>12?13:7} r="1" fill="#faf8f5"/>)}
    </g>}
  </svg>;
}

function AppIcon({ app }: { app: 'whatsapp' | 'wechat' | 'telegram' | 'line' | 'viber' | 'zalo' | 'email' }) {
  return (
    <span aria-hidden="true" className="sales-icon">
      {app === 'email' ? <Mail size={26}/> : <Brand name={app}/>}
    </span>
  );
}

export function MalaysiaClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setTimeout(() => setNow(new Date()), untilNextMinute());
    return () => window.clearTimeout(timer);
  }, [now]);
  return (
    <div className="sales-clock">
      <span className="sales-location">
        <MapPin size={14} className="sales-accent" aria-hidden="true"/>
        {label('malaysia')}
      </span>
      <span aria-hidden="true" className="sales-dot"/>
      <time dateTime={now.toISOString()} className="sales-time">
        {malaysiaTime(now)}
      </time>
    </div>
  );
}

function TopicPicker({ topics, value, onChange }: {
  topics: string[];
  value: string;
  onChange: (topic: string) => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<number | null>(null);
  const open = active !== null;
  const selected = topics.indexOf(value);

  useEffect(() => {
    if (!open) return;
    function outside(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setActive(null);
    }
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);

  function choose(index: number) {
    onChange(topics[index]);
    setActive(null);
  }

  return (
    <div ref={root} className="sales-picker">
      <button type="button" role="combobox" aria-expanded={open} aria-controls="sales-topics"
        aria-labelledby="sales-topic-label" aria-activedescendant={open ? 'sales-option-' + active : undefined}
        className="sales-topic"
        onClick={() => setActive(open ? null : selected)}
        onBlur={() => setActive(null)}
        onKeyDown={event => {
          const key = event.key;
          if (key === 'Escape' && open) setActive(null);
          else if (key === 'ArrowDown' || key === 'ArrowUp') {
            setActive(active === null ? selected : (active + (key === 'ArrowDown' ? 1 : -1) + topics.length) % topics.length);
          } else if (key === 'Home') setActive(0);
          else if (key === 'End') setActive(topics.length - 1);
          else if ((key === 'Enter' || key === ' ') && active !== null) choose(active);
          else return;
          event.preventDefault();
          event.stopPropagation();
        }}>
        <span id="sales-topic-label" className="sales-caption">{label('topic')}</span>
        {label(value)}
        <ChevronDown aria-hidden="true" size={17} className="sales-arrow"/>
      </button>
      <div aria-hidden={!open} inert={!open}
        className="sales-menu">
        <div className="sales-clip">
          <div id="sales-topics" role="listbox" aria-labelledby="sales-topic-label"
            className="sales-options">
            {topics.map((topic, index) => (
              <div key={topic} role="option" id={'sales-option-' + index} aria-selected={value === topic}
                onMouseDown={event => event.preventDefault()} onClick={() => choose(index)}
                onMouseMove={() => open && setActive(index)}
                className={index === active ? 'sales-active' : undefined}>
                {label(topic)}
                {topic === value && <Check size={17} aria-hidden="true"/>}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

type Draft = { topic: string; edits?: Record<string, string> };

function OmnichannelChat() {
  const { inquiry, openInquiry, close } = useOmnichannelChat();
  const dialog = useRef<HTMLDialogElement>(null);
  const nameInput = useRef<HTMLInputElement>(null);
  const [name, setName] = useSessionField('gotaj-sales-name');
  const [company, setCompany] = useSessionField('gotaj-sales-company');
  const messageInput = useRef<HTMLTextAreaElement>(null);
  const [attempted, setAttempted] = useState(false);
  const startY = useRef(0);
  const [greeting, setGreeting] = useState(false);
  const [handoff, setHandoff] = useState<keyof typeof handoffNames | null>(null);
  const wechat = handoff === 'wechat';
  const [feedback, setFeedback] = useState('');
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  useEffect(() => {
    function launch(event: MouseEvent) {
      const source = (event.target as Element).closest<HTMLElement>('[data-chat]')?.dataset.chat;
      if (source === 'selection' || source === 'rework' || source === 'other') openInquiry(source);
    }
    document.addEventListener('click', launch);
    return () => document.removeEventListener('click', launch);
  }, [openInquiry]);

  const selected = inquiry?.type === 'selection' ? getItems().map(i => label('former-' + i.id)).filter(Boolean) : [];
  const product = inquiry?.type === 'product' ? inquiry.product : undefined;
  const service = inquiry?.type === 'service' ? inquiry.service : undefined;
  const item = product?.title || service?.serviceName || (inquiry?.type === 'comparison' ? label('comparison') : '');
  const photo = product?.coverImage || service?.heroImage;
  const key = selected.length ? JSON.stringify(selected) : product || service ? inquiry?.type + ':' + (product?.id ?? service?.id) : inquiry?.type ?? 'general';
  const topics = selected.length ? ['selection','spec','sample','quote']
    : inquiry?.type === 'rework' || inquiry?.type === 'other' ? [inquiry.type,'quote','engineer']
    : service ? ['custom','quote','engineer'] : item ? ['sample','quote','spec'] : ['general','quote','spec'];
  const draft = drafts[key] ?? { topic: topics[0] };
  const update = (change: Partial<Draft>) => setDrafts(prev => ({ ...prev, [key]: { ...draft, ...change } }));
  const intro = label(draft.topic + 'Text');
  const initial = selected.length ? [intro, ...selected.map(name => '• ' + name)].join('\n')
    : (inquiry?.type === 'rework' || inquiry?.type === 'other') && draft.topic !== inquiry.type ? label(inquiry.type) + ' — ' + intro : intro;
  const message = draft.edits?.[draft.topic] ?? initial;
  const nameError = attempted && !name.trim();
  const messageError = attempted && !message.trim();
  const details = [item, product?.finish, product?.dimensions].filter(Boolean).join(' · ');
  const link = product && !import.meta.env.DEV ? location.origin + location.pathname + '#product-' + encodeURIComponent(product.slug) : '';
  const signature = [
    name.trim() && label('signatureName') + ': ' + name.trim(),
    company.trim() && label('signatureCompany') + ': ' + company.trim(),
  ].filter(Boolean).join('\n');
  const content = [message.trim(), details, link].filter(Boolean).join('\n');
  const body = [content, signature].filter(Boolean).join('\n\n');
  const query = body ? '?text=' + encodeURIComponent(body) : '';
  const encoded = encodeURIComponent(body);
  const lineId = encodeURIComponent(sales.line);
  const lineMessage = 'https://line.me/R/oaMessage/' + lineId + '/?' + encoded;
  const launchLinks = {
    line: 'https://line.me/R/ti/p/' + lineId,
    viber: 'viber://chat?number=%2B' + sales.viber + '&draft=' + encoded,
    zalo: 'https://zalo.me/' + sales.zalo,
  };
  const subject = ['Gotaj', label(draft.topic), item].filter(Boolean).join(' — ');

  useEffect(() => {
    if (inquiry) {
      setAttempted(false);
      setGreeting(false);
      try { sessionStorage.setItem(greetingKey, '1'); } catch {}
      return;
    }
    try { if (sessionStorage.getItem(greetingKey)) return; } catch { return; }
    const show = setTimeout(() => {
      setGreeting(true);
      try { sessionStorage.setItem(greetingKey, '1'); } catch {}
    }, 4500);
    const hide = setTimeout(() => setGreeting(false), 12000);
    return () => { clearTimeout(show); clearTimeout(hide); };
  }, [inquiry]);

  useEffect(() => {
    if (!inquiry) return;
    window.dispatchEvent(new CustomEvent('sales:open', { detail: { source: inquiry.type } }));
    const el = dialog.current!;
    el.showModal();
    const root = document.documentElement;
    const overflow = root.style.overflow;
    root.style.overflow = 'hidden';
    const resize = () => {
      const viewport = window.visualViewport;
      el.style.setProperty('--available', (viewport?.height ?? innerHeight) + 'px');
      el.style.bottom = Math.max(0, innerHeight - (viewport?.height ?? innerHeight) - (viewport?.offsetTop ?? 0)) + 'px';
    };
    resize();
    window.visualViewport?.addEventListener('resize', resize);
    return () => {
      el.close();
      root.style.overflow = overflow;
      window.visualViewport?.removeEventListener('resize', resize);
    };
  }, [inquiry]);

  // Buttons elsewhere on the page open the chat with data-open-chat.
  useEffect(() => {
    const open = (event: MouseEvent) => {
      if ((event.target as Element).closest('[data-open-chat]')) openInquiry();
    };
    document.addEventListener('click', open);
    return () => document.removeEventListener('click', open);
  }, []);

  function removeProduct() {
    setDrafts(prev => ({ ...prev, general: { ...prev.general, topic: 'general' } }));
    openInquiry();
    requestAnimationFrame(() => dialog.current?.querySelector<HTMLButtonElement>('[role="combobox"]')?.focus());
  }

  function dismiss() {
    setFeedback('');
    if (handoff) setHandoff(null);
    else close();
  }

  async function copy(text: string, target: string) {
    try {
      await navigator.clipboard.writeText(text);
      setFeedback(target);
    } catch { setFeedback('manual'); }
  }

  // These apps can't be relied on to prefill the message, so it goes on the clipboard.
  function startHandoff(app: keyof typeof handoffNames) {
    setHandoff(app);
    copy(body, 'body');
    dialog.current?.querySelector<HTMLButtonElement>('header button')?.focus();
  }

  return <>
    <div className="sales-launcher">
      {greeting && <div className="sales-greeting">
        <button onClick={() => openInquiry()}>{label('hello')}</button>
        <button className={circle} onClick={() => setGreeting(false)} aria-label={label('close')}><X size={15}/></button>
      </div>}
      <button aria-label={label('contact')} aria-haspopup="dialog" aria-expanded={!!inquiry}
        onClick={() => openInquiry()}
        className="sales-trigger">
        <MessageCircleMore size={27}/>
      </button>
    </div>
    <dialog ref={dialog} aria-labelledby="sales-title" className="sales-panel"
      onCancel={e => { e.preventDefault(); dismiss(); }}
      onClick={e => { if (e.target === e.currentTarget) dismiss(); }}>
      {inquiry && <div className="sales-column">
        <header className="sales-head"
          onTouchStart={e => startY.current = e.touches[0].clientY}
          onTouchEnd={e => { if (e.changedTouches[0].clientY - startY.current > 70) dismiss(); }}>
          <div className="sales-grip"/>
          <div className="sales-row">
            <div className="sales-person">
              <img src={matthew.src} alt="" width={44} height={44} className="sales-photo"/>
              <div>
                <h2 id="sales-title" className="sales-title">{contact.name}</h2>
                <p className="sales-role">
                  {handoff ? handoffNames[handoff] : label('salesRole')}
                </p>
              </div>
            </div>
            <button className={circle} aria-label={label(handoff ? 'back' : 'close')} onClick={dismiss}>
              {handoff ? <ArrowLeft size={19}/> : <X size={19}/>}
            </button>
          </div>
        </header>
        <div className="sales-body" key={String(handoff)}>
          {handoff ? <>
            <p role="status" className="sales-status">
              {label(({ body: 'messageCopied', id: 'idCopied', manual: 'manual' } as Record<string, string>)[feedback] ?? 'paste')}
            </p>
            {wechat && <>
            <p className="sales-instructions">{label('search')}</p>
            <div className="sales-id">{sales.wechat}</div>
            <button className={secondary} onClick={() => copy(sales.wechat,'id')}><Copy size={16}/>{label(feedback === 'id' ? 'copiedOk' : 'copyId')}</button>
            </>}
            {body && <>
              <p className="sales-draft">{body}</p>
              <button className={secondary} onClick={() => copy(body,'body')}><Copy size={16}/>{label(feedback === 'body' ? 'copiedOk' : 'copy')}</button>
            </>}
            {handoff !== 'wechat' && <a className={secondary} href={launchLinks[handoff]} target="_blank" rel="noopener noreferrer">{label('launch')}</a>}
          </> : <>
            {item && (
              <section className="sales-item">
                {photo && <img src={photo} alt="" className="sales-thumb"/>}
                <div className="sales-details">
                  <h3 className="sales-kind">
                    {label(service ? 'service' : 'product')}
                  </h3>
                  <p className="sales-product">{item}</p>
                </div>
                {!service && (
                  <button type="button" onClick={removeProduct} aria-label={label('removeProduct')}
                    className="sales-remove">
                    <X size={15}/>
                  </button>
                )}
              </section>
            )}
            <div className="sales-composer">
              <TopicPicker topics={topics} value={draft.topic} onChange={topic => update({ topic })}/>
              <div className="sales-identity">
                {(['name', 'company'] as const).map(field => {
                  const personal = field === 'name';
                  return (
                    <label key={field} className="sales-field">
                      <input ref={personal ? nameInput : undefined} name={field} required={personal}
                        autoComplete={personal ? 'name' : 'organization'} placeholder=" "
                        aria-invalid={personal && nameError}
                        aria-describedby={personal && nameError ? 'sales-name-error' : undefined}
                        className="sales-input"
                        value={personal ? name : company}
                        onChange={event => {
                          const value = event.target.value;
                          if (personal) {
                            setName(value);
                          } else setCompany(value);
                        }}/>
                      <span className="sales-floating">
                        {label(field)}{personal && <span aria-hidden="true" className="sales-required"> *</span>}
                      </span>
                    </label>
                  );
                })}
              </div>
              <textarea ref={messageInput} required aria-invalid={messageError}
                aria-describedby={messageError ? 'sales-message-error' : undefined}
                id="sales-message" aria-label={label('compose')} placeholder={label('inputPlaceholder')} rows={Math.min(7, 3 + selected.length)} className="sales-message"
                value={message} onChange={e => update({ edits: { ...draft.edits, [draft.topic]: e.target.value } })}/>
            </div>
            {(nameError || messageError) && (
              <div className="sales-errors">
                {nameError && <p role="alert" id="sales-name-error">{label('nameError')}</p>}
                {messageError && <p role="alert" id="sales-message-error">{label('messageError')}</p>}
              </div>
            )}
            <div className="sales-channels" onClickCapture={event => {
              const channel = (event.target as Element).closest('[data-channel]')?.getAttribute('data-channel');
              if (channel && channel !== 'phone' && (!name.trim() || !message.trim())) {
                event.preventDefault();
                event.stopPropagation();
                setAttempted(true);
                const invalid = !name.trim() ? nameInput : messageInput;
                invalid.current?.focus();
                return;
              }
              if (channel) window.dispatchEvent(new CustomEvent('sales:channel', { detail: { source: inquiry.type, channel } }));
            }}>
              <h3 className="sales-choose">
                {label('choose')}
                <ExternalLink size={13} className="sales-external" aria-hidden="true"/>
              </h3>
              <div className="sales-apps">
                <a data-channel="whatsapp" className={channelAction} href={'https://wa.me/' + sales.whatsapp + query} target="_blank" rel="noopener noreferrer"><AppIcon app="whatsapp"/>WhatsApp</a>
                <button data-channel="wechat" className={channelAction} onClick={() => startHandoff('wechat')}><AppIcon app="wechat"/>WeChat</button>
                <a data-channel="telegram" className={channelAction} href={'https://t.me/' + sales.telegram + query} target="_blank" rel="noopener noreferrer"><AppIcon app="telegram"/>Telegram</a>
                {onPhone
                  ? <a data-channel="line" className={channelAction} href={lineMessage} target="_blank" rel="noopener noreferrer"><AppIcon app="line"/>LINE</a>
                  : <button data-channel="line" type="button" className={channelAction} onClick={() => startHandoff('line')}><AppIcon app="line"/>LINE</button>}
                {(['viber', 'zalo'] as const).map(app => (
                  <button key={app} data-channel={app} type="button" className={channelAction}
                    onClick={() => startHandoff(app)}><AppIcon app={app}/>{handoffNames[app]}</button>
                ))}
                <a data-channel="email" className={channelAction} href={'mailto:' + sales.email + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body)}><AppIcon app="email"/>{label('email')}</a>
              </div>
              <div className="sales-footer">
                <MalaysiaClock/>
                <a data-channel="phone" className="sales-call" href={sales.phoneHref}><Phone size={16} className="sales-phone"/>{label('call')}</a>
              </div>
            </div>
          </>}
        </div>
      </div>}
    </dialog>
  </>;
}
