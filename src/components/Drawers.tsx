import { useState, type FormEvent } from 'react';
import { X, ArrowRight, Check, Search } from 'lucide-react';
import { NAV_CHAPTERS, QUICK_SPECS } from '../solarData';

export type DrawerMode = 'none' | 'quote' | 'menu' | 'search' | 'account';

interface DrawersProps {
  mode: DrawerMode;
  onClose: () => void;
  onJumpTo: (t: number) => void;
  onOpenQuote: () => void;
}

export function Drawers({ mode, onClose, onJumpTo, onOpenQuote }: DrawersProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [suburb, setSuburb] = useState('');
  const [bill, setBill] = useState('$600 – $900 / quarter');
  const [battery, setBattery] = useState(true);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginSent, setLoginSent] = useState(false);

  if (mode === 'none') return null;

  const handleQuoteSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.includes('@') || !suburb.trim()) {
      setError('Please enter your name, suburb, and a valid email address.');
      return;
    }
    setError('');
    setSubmitted(true);
  };

  const resetQuoteAndClose = () => {
    setSubmitted(false);
    setError('');
    onClose();
  };

  const handleLoginSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!loginEmail.includes('@')) return;
    setLoginSent(true);
  };

  const filteredSpecs = QUICK_SPECS.filter(
    (s) =>
      s.title.toLowerCase().includes(query.toLowerCase()) ||
      s.detail.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={
        mode === 'quote'
          ? 'Get a Quote'
          : mode === 'menu'
            ? 'Navigation Menu'
            : mode === 'search'
              ? 'Search System Features'
              : 'Homeowner Portal'
      }
      onClick={(e) => {
        if (e.target === e.currentTarget) resetQuoteAndClose();
      }}
    >
      <div className="modal-drawer">
        <div>
          <div className="flex items-center justify-between pb-6 border-b border-[rgba(247,236,216,0.14)]">
            <span
              className="text-xl tracking-wide text-[#f7ecd8]"
              style={{ fontFamily: 'var(--font-fraunces), Georgia, serif' }}
            >
              {mode === 'quote' && 'Free Roof Assessment'}
              {mode === 'menu' && 'REA Solar'}
              {mode === 'search' && 'Explore the Ride'}
              {mode === 'account' && 'Owner Portal'}
            </span>
            <button
              type="button"
              aria-label="Close panel"
              onClick={resetQuoteAndClose}
              className="w-9 h-9 flex items-center justify-center border border-[rgba(247,236,216,0.22)] text-[#f7ecd8] hover:border-[#f3b562] hover:text-[#f3b562] transition-colors"
            >
              <X size={16} />
            </button>
          </div>

          {mode === 'quote' && (
            <div className="mt-7">
              {submitted ? (
                <div className="py-10">
                  <div className="w-11 h-11 flex items-center justify-center bg-[#f3b562] text-[#14202b] mb-6">
                    <Check size={20} strokeWidth={2.5} />
                  </div>
                  <h3
                    className="text-3xl text-white leading-tight mb-3"
                    style={{ fontFamily: 'var(--font-fraunces), Georgia, serif' }}
                  >
                    Assessment requested.
                  </h3>
                  <p className="text-sm text-[rgba(247,236,216,0.82)] leading-relaxed mb-8">
                    Thank you, {name}. Our Queensland solar design team will prepare a custom roof
                    layout and battery sizing estimate for {suburb} and send it to {email}.
                  </p>
                  <button
                    type="button"
                    onClick={resetQuoteAndClose}
                    className="w-full h-12 bg-[#f3b562] text-[#14202b] text-xs font-semibold tracking-[0.22em] uppercase hover:bg-[#f7c37a] transition-colors"
                  >
                    Return to Ride
                  </button>
                </div>
              ) : (
                <form onSubmit={handleQuoteSubmit} className="space-y-5">
                  <p className="text-sm text-[rgba(247,236,216,0.78)] leading-relaxed">
                    Receive a tailored 6.6 kW solar array and Powerbank X storage quote modeled for
                    your Queensland roofline.
                  </p>

                  <div>
                    <label className="block text-[11px] tracking-[0.2em] uppercase text-[rgba(247,236,216,0.7)] mb-2">
                      Full Name
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Alex Mercer"
                      className="w-full h-11 px-3.5 bg-[rgba(255,255,255,0.05)] border border-[rgba(247,236,216,0.2)] text-sm text-white placeholder:text-[rgba(247,236,216,0.35)] focus:border-[#f3b562]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] tracking-[0.2em] uppercase text-[rgba(247,236,216,0.7)] mb-2">
                      Email Address
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="alex@example.com.au"
                      className="w-full h-11 px-3.5 bg-[rgba(255,255,255,0.05)] border border-[rgba(247,236,216,0.2)] text-sm text-white placeholder:text-[rgba(247,236,216,0.35)] focus:border-[#f3b562]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] tracking-[0.2em] uppercase text-[rgba(247,236,216,0.7)] mb-2">
                      Queensland Suburb or Postcode
                    </label>
                    <input
                      type="text"
                      value={suburb}
                      onChange={(e) => setSuburb(e.target.value)}
                      placeholder="Paddington, 4064"
                      className="w-full h-11 px-3.5 bg-[rgba(255,255,255,0.05)] border border-[rgba(247,236,216,0.2)] text-sm text-white placeholder:text-[rgba(247,236,216,0.35)] focus:border-[#f3b562]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] tracking-[0.2em] uppercase text-[rgba(247,236,216,0.7)] mb-2">
                      Typical Quarterly Bill
                    </label>
                    <select
                      value={bill}
                      onChange={(e) => setBill(e.target.value)}
                      className="w-full h-11 px-3.5 bg-[#192b22] border border-[rgba(247,236,216,0.2)] text-sm text-white focus:border-[#f3b562]"
                    >
                      <option>Under $600 / quarter</option>
                      <option>$600 – $900 / quarter</option>
                      <option>$900 – $1,400 / quarter</option>
                      <option>Over $1,400 / quarter</option>
                    </select>
                  </div>

                  <label className="flex items-center gap-3 cursor-pointer select-none pt-1">
                    <input
                      type="checkbox"
                      checked={battery}
                      onChange={(e) => setBattery(e.target.checked)}
                      className="w-4 h-4 accent-[#f3b562]"
                    />
                    <span className="text-sm text-[rgba(247,236,216,0.88)]">
                      Include Powerbank X home battery quote
                    </span>
                  </label>

                  {error && <p className="text-xs text-[#f3b562]">{error}</p>}

                  <button
                    type="submit"
                    className="w-full h-12 bg-[#f3b562] text-[#14202b] text-xs font-semibold tracking-[0.22em] uppercase hover:bg-[#f7c37a] transition-colors mt-2"
                  >
                    Request Assessment
                  </button>
                </form>
              )}
            </div>
          )}

          {mode === 'menu' && (
            <div className="mt-8 space-y-2">
              {NAV_CHAPTERS.map((ch, idx) => (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => {
                    onJumpTo(ch.targetT);
                    onClose();
                  }}
                  className="w-full py-4 border-b border-[rgba(247,236,216,0.1)] flex items-center justify-between text-left group"
                >
                  <div className="flex items-baseline gap-4">
                    <span className="text-xs text-[rgba(243,181,98,0.85)] tabular-nums">
                      0{idx + 1}
                    </span>
                    <span
                      className="text-2xl text-white group-hover:text-[#f3b562] transition-colors"
                      style={{ fontFamily: 'var(--font-fraunces), Georgia, serif' }}
                    >
                      {ch.label}
                    </span>
                  </div>
                  <ArrowRight
                    size={16}
                    className="text-[rgba(247,236,216,0.4)] group-hover:text-[#f3b562] group-hover:translate-x-1 transition-all"
                  />
                </button>
              ))}

              <div className="pt-8">
                <button
                  type="button"
                  onClick={onOpenQuote}
                  className="w-full h-12 bg-[#f3b562] text-[#14202b] text-xs font-semibold tracking-[0.22em] uppercase hover:bg-[#f7c37a] transition-colors"
                >
                  Get a Quote
                </button>
              </div>
            </div>
          )}

          {mode === 'search' && (
            <div className="mt-7">
              <div className="relative">
                <Search
                  size={15}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[rgba(247,236,216,0.5)]"
                />
                <input
                  type="text"
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search panels, battery, monitoring..."
                  className="w-full h-11 pl-10 pr-4 bg-[rgba(255,255,255,0.05)] border border-[rgba(247,236,216,0.2)] text-sm text-white placeholder:text-[rgba(247,236,216,0.38)] focus:border-[#f3b562]"
                />
              </div>

              <div className="mt-6 space-y-1">
                {filteredSpecs.map((item) => (
                  <button
                    key={item.title}
                    type="button"
                    onClick={() => {
                      onJumpTo(item.targetT);
                      onClose();
                    }}
                    className="w-full py-3.5 border-b border-[rgba(247,236,216,0.08)] flex items-center justify-between text-left hover:bg-[rgba(255,255,255,0.03)] transition-colors px-2 -mx-2"
                  >
                    <div>
                      <div className="text-sm font-medium text-white">{item.title}</div>
                      <div className="text-xs text-[rgba(247,236,216,0.62)] mt-0.5">
                        {item.detail}
                      </div>
                    </div>
                    <ArrowRight size={14} className="text-[#f3b562] shrink-0" />
                  </button>
                ))}
                {filteredSpecs.length === 0 && (
                  <p className="text-sm text-[rgba(247,236,216,0.6)] py-6">
                    No matching scenes found.
                  </p>
                )}
              </div>
            </div>
          )}

          {mode === 'account' && (
            <div className="mt-7">
              {loginSent ? (
                <div className="py-8">
                  <h3
                    className="text-2xl text-white mb-3"
                    style={{ fontFamily: 'var(--font-fraunces), Georgia, serif' }}
                  >
                    Check your inbox.
                  </h3>
                  <p className="text-sm text-[rgba(247,236,216,0.78)] leading-relaxed">
                    If an active monitoring system is registered to {loginEmail}, a one-time access
                    link has been sent.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleLoginSubmit} className="space-y-5">
                  <p className="text-sm text-[rgba(247,236,216,0.78)] leading-relaxed">
                    Sign in to view panel-level output, battery state of charge, and grid export
                    history.
                  </p>
                  <div>
                    <label className="block text-[11px] tracking-[0.2em] uppercase text-[rgba(247,236,216,0.7)] mb-2">
                      Registered Email
                    </label>
                    <input
                      type="email"
                      required
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder="owner@home.com.au"
                      className="w-full h-11 px-3.5 bg-[rgba(255,255,255,0.05)] border border-[rgba(247,236,216,0.2)] text-sm text-white placeholder:text-[rgba(247,236,216,0.35)] focus:border-[#f3b562]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full h-12 bg-[#f3b562] text-[#14202b] text-xs font-semibold tracking-[0.22em] uppercase hover:bg-[#f7c37a] transition-colors"
                  >
                    Send Sign-In Link
                  </button>
                </form>
              )}
            </div>
          )}
        </div>

        <div className="pt-8 border-t border-[rgba(247,236,216,0.1)] text-[11px] tracking-[0.18em] uppercase text-[rgba(247,236,216,0.52)] flex items-center justify-between">
          <span>Solar &amp; Battery · Queensland</span>
          <span>1300 360 047</span>
        </div>
      </div>
    </div>
  );
}
