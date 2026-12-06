import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

// Landing-page illustration: how ordering over WhatsApp works. Pure SVG + CSS (no images, no libraries).
// A phone "types" a real conversation step by step while the stage list on the side follows along.
// The numbers are an example. Nothing here calls the server. Respects "reduce motion" (shows the finished conversation instead).

const MSGS = [
  { step: 0, from: 'me', lines: ['Hi 👋'] },
  { step: 1, from: 'bot', lines: ['Welcome to Mama Put Kitchen!', 'What would you like to do?'], chips: ['View menu', 'My cart'] },
  { step: 2, from: 'me', lines: ['2 jollof rice and 1 water'] },
  { step: 3, from: 'bot', lines: ['Added to your cart ✅', '2 x Jollof rice', '1 x Water'] },
  { step: 4, from: 'bot', lines: ['Delivery or pickup?'], chips: ['Delivery', 'Pickup'] },
  { step: 5, from: 'me', lines: ['Delivery'] },
  { step: 6, from: 'bot', lines: ['Please type your full name.', 'Then I will confirm your', 'phone and delivery address.'] },
  { step: 7, from: 'me', lines: ['Ada Obi'] },
  { step: 8, from: 'bot', lines: ['Please check your order', 'Ada Obi · 2 x Jollof, 1 x Water', 'Delivery ₦1,000 · Total ₦8,300'], chips: ['Yes, confirm', 'Change details'] },
  { step: 9, from: 'bot', lines: ['Order created. Tap to pay', 'securely with Paystack.'], cta: 'Pay now' },
  { step: 10, from: 'bot', lines: ['Payment confirmed 🎉', 'Order ORD-4821 received', '📍 Track your order:', '…/track/9fKq2x'] },
];
const LAST = 11; // step 11 = the order appears on the restaurant's dashboard
const STAGES = [
  { t: 'A customer messages your number', d: 'They tap your WhatsApp link or QR code and say hi. No app, no account.', from: 0 },
  { t: 'The assistant builds the order', d: 'It shows your real menu and prices and understands plain messages like “2 jollof and a water”. Optional AI help only steps in for unclear messages.', from: 2 },
  { t: 'Details are confirmed', d: 'Name, phone, and delivery address are collected one by one, then summarised for a clear yes.', from: 4 },
  { t: 'Paid securely with Paystack', d: 'The order is confirmed only after the payment is verified by the server.', from: 9 },
  { t: 'Confirmation + live tracking link', d: 'The customer gets the receipt and a tracking link on WhatsApp. You see the order in your dashboard and update its status; the customer is told automatically.', from: 10 },
];
const stageOf = (step) => STAGES.reduce((a, s, i) => (step >= s.from ? i : a), 0);

const LH = 16, GAP = 8, VIEW_H = 392, TOP = 70;
function layout() {
  let y = 6;
  return MSGS.map((m) => {
    const w = Math.min(232, Math.max(64, Math.max(...m.lines.map((l) => l.length)) * 6.3 + 26));
    const textH = m.lines.length * LH + 14, extra = m.chips || m.cta ? 34 : 0;
    const item = { ...m, y, w, h: textH + extra, textH };
    y += textH + extra + GAP;
    return item;
  });
}

function Bubble({ m, shown }) {
  const mine = m.from === 'me';
  const x = mine ? 310 - m.w : 50;
  let cx = x + 8;
  return (
    <g style={{ opacity: shown ? 1 : 0, transform: shown ? 'translateY(0)' : 'translateY(14px)', transition: 'opacity .45s ease, transform .45s ease' }}>
      <rect x={x} y={m.y} width={m.w} height={m.textH} rx="12" fill={mine ? '#d9f7d0' : '#ffffff'} stroke="#0000000f" />
      {m.lines.map((l, i) => <text key={i} x={x + 12} y={m.y + 20 + i * LH} fontSize="12" fill="#1c2b24">{l}</text>)}
      {m.chips && m.chips.map((c) => { const w = c.length * 6.4 + 20; const r = <g key={c}><rect x={cx} y={m.y + m.textH + 4} width={w} height="24" rx="12" fill="#eef7f1" stroke="#14804a55" /><text x={cx + w / 2} y={m.y + m.textH + 20} fontSize="11" fontWeight="600" textAnchor="middle" fill="#0f6b3e">{c}</text></g>; cx += w + 6; return r; })}
      {m.cta && <g><rect x={x + 8} y={m.y + m.textH + 3} width={m.w - 16} height="26" rx="13" fill="#0f6b3e" /><text x={x + m.w / 2} y={m.y + m.textH + 20} fontSize="12" fontWeight="700" textAnchor="middle" fill="#fff">{m.cta}</text></g>}
    </g>
  );
}

function Phone({ step }) {
  const items = useMemo(layout, []);
  const visible = items.filter((m) => m.step <= step);
  const bottom = visible.length ? visible[visible.length - 1].y + visible[visible.length - 1].h : 0;
  const room = step >= LAST ? VIEW_H - 76 : VIEW_H; // leave space for the dashboard card at the end
  const offset = Math.max(0, bottom - room + 10);
  return (
    <svg viewBox="0 0 360 560" className="mx-auto w-full max-w-[340px]" role="img" aria-label="Animated example of a customer ordering food on WhatsApp, paying, and receiving a tracking link">
      <defs><clipPath id="wa-screen"><rect x="40" y={TOP} width="280" height={VIEW_H} /></clipPath></defs>
      <rect x="30" y="10" width="300" height="540" rx="38" fill="#14231c" />
      <rect x="40" y="22" width="280" height="516" rx="30" fill="#efeae2" />
      <rect x="40" y="22" width="280" height="48" rx="30" fill="#0f6b3e" />
      <rect x="40" y="48" width="280" height="22" fill="#0f6b3e" />
      <circle cx="68" cy="46" r="13" fill="#ffffff" opacity=".95" />
      <path d="M62 49a6 6 0 1 1 3 3l-4 1z" fill="none" stroke="#0f6b3e" strokeWidth="1.8" strokeLinejoin="round" />
      <text x="90" y="44" fontSize="13" fontWeight="700" fill="#fff">Mama Put Kitchen</text>
      <text x="90" y="58" fontSize="10" fill="#d7f0e0">Ordering assistant</text>
      <g clipPath="url(#wa-screen)">
        <g style={{ transform: `translateY(${TOP - offset}px)`, transition: 'transform .6s ease' }}>
          {items.map((m) => <Bubble key={m.step} m={m} shown={m.step <= step} />)}
        </g>
      </g>
      <rect x="52" y="498" width="256" height="28" rx="14" fill="#ffffff" />
      <text x="68" y="516" fontSize="11" fill="#8a948f">Type a message</text>
      {/* restaurant dashboard card pops up at the end */}
      <g style={{ opacity: step >= LAST ? 1 : 0, transform: step >= LAST ? 'translateY(0)' : 'translateY(24px)', transition: 'opacity .5s ease, transform .5s ease' }}>
        <rect x="58" y="430" width="244" height="64" rx="16" fill="#14231c" />
        <text x="74" y="452" fontSize="10" fill="#9fd9b8">YOUR DASHBOARD</text>
        <text x="74" y="472" fontSize="13" fontWeight="700" fill="#fff">ORD-4821 · Ada Obi</text>
        <text x="74" y="487" fontSize="10.5" fill="#d7f0e0">₦8,300 · Delivery</text>
        <rect x="226" y="460" width="64" height="22" rx="11" fill="#14804a" />
        <text x="258" y="475" fontSize="11" fontWeight="700" textAnchor="middle" fill="#fff">Paid</text>
      </g>
    </svg>
  );
}

export default function WhatsAppShowcase() {
  const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const [step, setStep] = useState(reduce ? LAST : 0);
  const [seen, setSeen] = useState(false);
  const box = useRef(null);
  useEffect(() => { // only animate while the section is on screen
    if (reduce || !box.current || !('IntersectionObserver' in window)) { setSeen(true); return undefined; }
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.25 });
    io.observe(box.current); return () => io.disconnect();
  }, [reduce]);
  useEffect(() => {
    if (reduce || !seen) return undefined;
    const t = setTimeout(() => setStep((s) => (s >= LAST ? 0 : s + 1)), step >= LAST ? 4200 : step === 0 ? 1200 : 1700);
    return () => clearTimeout(t);
  }, [step, seen, reduce]);
  const active = stageOf(step);
  return (
    <section ref={box} className="mx-auto mt-20 max-w-6xl px-5" aria-labelledby="wa-title">
      <style>{`@keyframes waFlow{to{stroke-dashoffset:-16}}@keyframes waPulse{0%,100%{transform:scale(1);opacity:.9}50%{transform:scale(1.25);opacity:.45}}.wa-flow{animation:waFlow 1s linear infinite}.wa-pulse{transform-box:fill-box;transform-origin:center;animation:waPulse 1.6s ease-in-out infinite}@media (prefers-reduced-motion:reduce){.wa-flow,.wa-pulse{animation:none}}`}</style>
      <div className="overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-mint-50 via-white to-brand-50 p-6 md:p-10">
        <div className="grid items-center gap-8 md:grid-cols-[minmax(0,340px)_1fr] md:gap-12">
          <Phone step={step} />
          <div>
            <span className="eyebrow">Order on WhatsApp</span>
            <h2 id="wa-title" className="mt-2 font-display text-3xl font-bold md:text-4xl">Let customers order in the chat they <span className="text-brand-500">already use.</span></h2>
            <p className="mt-3 max-w-xl text-ink-500">Connect your own WhatsApp Business number. Ordarly's assistant takes the order, collects the details, sends the payment link, then confirms and tracks it, all inside WhatsApp. You can switch it off or take over any chat at any time.</p>
            <ol className="mt-6">
              {STAGES.map((s, i) => {
                const on = i === active, done = i < active;
                return (
                  <li key={s.t} className="flex gap-3">
                    <div className="flex flex-col items-center">
                      <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
                        <circle cx="12" cy="12" r="10" fill={on || done ? '#14804a' : '#ffffff'} stroke={on || done ? '#14804a' : '#c9d3cd'} strokeWidth="1.5" />
                        {on && <circle className="wa-pulse" cx="12" cy="12" r="10" fill="#14804a" opacity=".35" />}
                        {done ? <path d="M7.5 12.5l3 3 6-6.5" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /> : <text x="12" y="16" fontSize="11" fontWeight="700" textAnchor="middle" fill={on ? '#fff' : '#66736c'}>{i + 1}</text>}
                      </svg>
                      {i < STAGES.length - 1 && <svg width="4" height="100%" className="min-h-[26px] flex-1" aria-hidden="true"><line x1="2" y1="0" x2="2" y2="100%" stroke={done ? '#14804a' : '#c9d3cd'} strokeWidth="2" strokeDasharray="4 4" className={on ? 'wa-flow' : ''} /></svg>}
                    </div>
                    <button type="button" onClick={() => setStep(s.from)} className={`pb-4 text-left transition-opacity ${on ? 'opacity-100' : 'opacity-60 hover:opacity-90'}`}>
                      <div className="text-sm font-bold">{s.t}</div>
                      <div className={`text-xs text-ink-500 ${on ? 'block' : 'hidden sm:block'}`}>{s.d}</div>
                    </button>
                  </li>
                );
              })}
            </ol>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <Link to="/register" className="btn-primary px-6 py-3">Get Started Free</Link>
              <span className="max-w-sm text-[11px] text-ink-500">Example conversation. WhatsApp messages use your Ordarly message credits; Meta may bill conversation charges to your own WhatsApp Business account.</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
