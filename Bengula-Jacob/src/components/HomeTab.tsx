/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  ArrowUpRight,
  BadgeCheck,
  Building2,
  ChevronRight,
  Compass,
  Landmark,
  Layers,
  LineChart,
  MessageCircle,
  ShieldCheck,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import InsightDeck from './InsightDeck';
import Seo from '../seo';
import { siteConfig, whatsappHref } from '../data/siteConfig';
import { keyRates } from '../data/cbkRates';
import { openMailto } from '../utils/mailto';
import { trackConversion } from '../utils/conversion';
import { useSiteForm } from '../utils/forms';
import Typewriter from './Typewriter';

export default function HomeTab() {
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const newsletterForm = useSiteForm();

  // Fallback only, if the Worker can't be reached.
  const openNewsletterEmail = () =>
    openMailto(siteConfig.contact.wealthEmail, 'Newsletter sign-up: The Sovereign Ledger', [
      'Please add me to The Sovereign Ledger newsletter.',
      '',
      `Email: ${newsletterEmail}`,
    ]);

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newsletterForm.status === 'sending') return;
    const ok = await newsletterForm.send('newsletter', { email: newsletterEmail });
    if (ok) setNewsletterEmail('');
  };

  const metrics = [
    { label: 'Who We Serve', value: 'You', desc: 'SMEs, owners, professionals, and diaspora clients in East Africa' },
    { label: 'Two Pillars', value: 'Growth + Finance', desc: 'Data & digital growth and finance & banking advisory' },
    { label: 'Banking Edge', value: 'Inside Track', desc: 'Advice from a practising bank Relationship Manager' },
    { label: 'How We Work', value: 'Plain & Practical', desc: 'Clear analysis before any product or decision' },
  ];

  const portals = [
    {
      path: '/services',
      title: 'Finance & Banking Advisory',
      desc: 'Match your business to the right bank products, accounts, lending, trade finance, treasury, and protection, with a banker structuring the deal.',
      icon: Landmark,
      btn: 'Book Session',
    },
    {
      path: '/services',
      title: 'Data & Digital Growth',
      desc: 'Turn your data and online presence into customers with analytics, SEO, and digital systems built for your business.',
      icon: LineChart,
      btn: 'Grow Online',
    },
    {
      path: '/blog',
      title: 'Research Library',
      desc: 'Read practical notes on money markets, debt instruments, business finance, and getting found online.',
      icon: Compass,
      btn: 'Read Insights',
    },
    {
      path: '/about',
      title: 'About Bengula Inc',
      desc: 'Meet the firm behind "Adding meaning to life", the founder, the philosophy, and how the two pillars work together.',
      icon: Building2,
      btn: 'View Profile',
    },
  ];

  const priorities = [
    {
      title: 'Right Banking, Properly Structured',
      text: 'Map your cash cycle and growth plan, then connect you to the accounts, lending, trade finance, and treasury tools that actually fit, and help you qualify for them.',
      icon: Landmark,
    },
    {
      title: 'Decisions Backed by Data',
      text: 'Collect the numbers that matter, turn them into clear insight, and put your services online so growth comes from evidence, not guesswork.',
      icon: Layers,
    },
    {
      title: 'A Partner on Your Side',
      text: 'You get an advisor who speaks both finance and banking and sits on your side of the table, not a form to fill in alone.',
      icon: BadgeCheck,
    },
  ];

  const quoteCards = [
    {
      quote: 'A cheaper loan is not always the better loan; the right structure must match the cash flow it is supposed to serve.',
      label: 'Credit Discipline',
    },
    {
      quote: 'Digital growth starts when a business stops guessing what customers want and starts measuring what customers actually do.',
      label: 'Data-Led Growth',
    },
    {
      quote: 'Wealth is built twice: first in behaviour, then in instruments. The product only works when the habit can carry it.',
      label: 'Personal Finance',
    },
  ];

  return (
    <div id="home-view" className="home-view space-y-16 md:space-y-24">
      <Seo
        title="Bengula Inc | Business Growth, Data & Banking Advisory"
        description={siteConfig.brand.tagline}
        path="/"
      />
      <section className="home-hero grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center rounded-3xl glass-strong p-6 md:p-10 lg:p-12 animate-popIn">
        <div className="lg:col-span-7 space-y-7 text-left">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-violet-50 border border-violet-100 rounded-full text-[10px] font-bold text-violet-800 uppercase tracking-widest leading-none shadow-sm">
            <ShieldCheck className="w-3.5 h-3.5 text-violet-700" />
            <span>Bengula Inc Advisory Platform</span>
          </div>

          <div className="space-y-4">
            <h1 className="editorial-heading text-4xl md:text-6xl font-bold text-slate-950 tracking-tight leading-[1.04]">
              Better business decisions start with <span className="text-gradient"><Typewriter words={['clarity, not guesswork.', 'right-fit banking & capital.', 'data-driven growth.', 'financial confidence.']} /></span>
            </h1>
            <p className="text-base md:text-lg text-slate-600 leading-relaxed max-w-2xl">
              Bengula helps East African businesses, professionals, and investors connect their numbers, banking options, digital visibility, and growth strategy into one practical decision desk.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-2xl">
            {[
              'Banking & capital advisory',
              'Data & SEO growth',
              'Finance education',
            ].map((label) => (
              <div
                key={label}
                className="glass rounded-lg px-3 py-2 text-[11px] font-bold text-slate-700 flex items-center gap-2 text-left"
              >
                <BadgeCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>{label}</span>
              </div>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row flex-wrap gap-3">
            <a
              href={whatsappHref(
                siteConfig.contact.whatsapp,
                'Hi Bengula, I would like a quick fit check for my business growth or finance challenge.'
              )}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackConversion('whatsapp_click', 'home_hero_fit_check')}
              className="sheen bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-5 py-3.5 rounded-lg flex items-center justify-center gap-2 transition shadow-lg shadow-emerald-700/20 transform hover:-translate-y-0.5"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Get a Free Fit Check</span>
            </a>
            <Link
              to="/services"
              className="sheen glass text-slate-700 hover:text-violet-800 font-bold text-xs px-5 py-3.5 rounded-lg flex items-center justify-center gap-2 transition"
            >
              <span>Explore Advisory</span>
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="decision-card glass-dark rounded-2xl p-6 md:p-8 space-y-6 text-white hover-lift">
            <div className="bg-white rounded-xl p-6 flex items-center justify-center">
              <img
                src="/images/logo-colored-640.webp"
                alt="Bengula Inc logo"
                width={640}
                height={692}
                className="w-full max-w-xs object-contain animate-float"
              />
            </div>

            <div className="space-y-2 text-center">
              <p className="text-[10px] font-bold text-violet-200 uppercase tracking-widest">Adding Meaning To Life</p>
              <h2 className="editorial-heading text-2xl font-bold text-white">From uncertainty to a clear next step.</h2>
              <p className="text-sm text-violet-100 leading-relaxed">
                Evidence-led analysis, plain-language guidance, and practical help putting the right solution in motion.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              {[
                ['Base', siteConfig.contact.location],
                ['Founder', 'Bengula Jacob'],
                ['Focus', 'Growth + Banking'],
                ['Audience', 'Kenya + Diaspora'],
              ].map(([label, value]) => (
                <div key={label} className="border border-white/10 bg-white/5 rounded-lg p-3">
                  <span className="text-[10px] text-violet-200 uppercase tracking-wider block font-bold">{label}</span>
                  <span className="text-xs font-bold text-white block mt-1">{value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="quick-statistics-dashboard" className="glass-strong rounded-2xl p-6 md:p-8 reveal section-frame">
        <div className="text-center max-w-xl mx-auto space-y-1 pb-6">
          <span className="text-[10px] font-bold text-violet-700 uppercase tracking-widest font-mono">Firm Snapshot</span>
          <h2 className="editorial-heading text-2xl font-bold text-slate-900">Bengula Inc at a Glance</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-center">
          {metrics.map((stat) => (
            <div key={stat.label} className="glass-card space-y-1.5 p-5 rounded-lg">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block font-mono">{stat.label}</span>
              <span className="text-xl font-black text-violet-800 block font-sans tracking-tight">{stat.value}</span>
              <span className="text-xs text-slate-600 block leading-relaxed font-medium">{stat.desc}</span>
            </div>
          ))}
        </div>
      </section>

      <section id="cbk-key-rates" className="glass-strong rounded-2xl p-6 md:p-8 reveal section-frame">
        <div className="flex flex-wrap items-end justify-between gap-2 pb-5">
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-violet-700 uppercase tracking-widest font-mono">Central Bank of Kenya</span>
            <h3 className="text-xl font-bold text-slate-900">Key Market Rates</h3>
          </div>
          <span className="text-[10px] text-slate-400 font-mono">Official CBK figures · updated periodically</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="text-[10px] uppercase tracking-wider text-slate-400 border-b border-slate-200">
                <th className="py-2 pr-4 font-bold">Rate</th>
                <th className="py-2 pr-4 font-bold text-right">Current</th>
                <th className="py-2 font-bold text-right">As of</th>
              </tr>
            </thead>
            <tbody>
              {keyRates.map((r) => (
                <tr key={r.name} className="border-b border-slate-100 last:border-0">
                  <td className="py-2.5 pr-4 text-xs font-semibold text-slate-700">{r.name}</td>
                  <td className="py-2.5 pr-4 text-xs font-bold text-violet-800 font-mono text-right">{r.value}</td>
                  <td className="py-2.5 text-[11px] text-slate-500 font-mono text-right">{r.date}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-6">
        <div className="text-center max-w-xl mx-auto space-y-1.5">
          <span className="text-xs font-semibold text-violet-700 uppercase tracking-widest">Two Pillars, One Desk</span>
          <h2 className="text-2xl font-bold text-slate-900">How We Help Your Business</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {portals.map((portal) => (
            <div
              key={portal.title}
              className="card-link-surface glass-card rounded-xl p-6 flex flex-col justify-between group"
            >
              <div className="space-y-4">
                <div className="bg-violet-50 text-violet-800 border border-violet-100 p-2.5 rounded-lg w-fit group-hover:bg-violet-700 group-hover:text-white transition duration-300">
                  <portal.icon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-violet-800">{portal.title}</h3>
                  <p className="text-xs text-slate-500 mt-1.5 leading-normal font-normal">{portal.desc}</p>
                </div>
              </div>
              <Link
                to={portal.path}
                className="stretched-link text-xs font-bold text-violet-800 hover:text-violet-900 flex items-center gap-1 pt-6 transition duration-300"
              >
                <span>{portal.btn}</span>
                <ChevronRight className="w-4 h-4 transform group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>
          ))}
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {priorities.map((item) => (
          <div key={item.title} className="glass-card rounded-xl p-6 space-y-4">
            <div className="bg-amber-50 text-amber-700 border border-amber-100 p-2.5 rounded-lg w-fit">
              <item.icon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-950">{item.title}</h3>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">{item.text}</p>
            </div>
          </div>
        ))}
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-5 reveal">
        {quoteCards.map((item) => (
          <figure key={item.label} className="glass-card rounded-xl p-6 flex flex-col gap-5 border-t-4 border-t-violet-700">
            <div className="flex items-center justify-between gap-3">
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-violet-700">
                {item.label}
              </span>
              <MessageCircle className="h-4 w-4 text-violet-700" aria-hidden="true" />
            </div>
            <blockquote className="text-sm font-semibold leading-relaxed text-slate-800">
              "{item.quote}"
            </blockquote>
          </figure>
        ))}
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-5 gap-8 lg:gap-12 items-center glass-strong rounded-2xl p-6 md:p-10 reveal">
        <div className="space-y-4 text-center lg:text-left lg:col-span-2">
          <span className="text-xs font-extrabold text-violet-700 uppercase tracking-widest">Insights You Can Act On</span>
          <h2 className="text-2xl font-bold text-slate-900">A quick deck of money truths</h2>
          <p className="text-sm text-slate-600 leading-relaxed max-w-md mx-auto lg:mx-0">
            Twelve practical takes on saving, borrowing, business cash flow, and sovereign debt in Kenya. Tap the top card to flip it, then tap again to shuffle to the next one.
          </p>
        </div>
        <div className="flex justify-center lg:col-span-3">
          <InsightDeck />
        </div>
      </section>

      <section className="glass-strong rounded-2xl p-7 md:p-10 text-center space-y-4 reveal">
        <span className="text-xs font-semibold text-violet-700 uppercase tracking-widest">Practical tools</span>
        <h2 className="text-2xl font-bold text-slate-900">Check the numbers before the conversation</h2>
        <p className="text-sm text-slate-600 max-w-xl mx-auto">Explore loan affordability, bond and savings scenarios, and card grace periods. These educational calculators do not replace advice from a licensed provider.</p>
        <Link to="/tools" className="btn-primary mx-auto w-fit">Explore tools <ChevronRight className="w-4 h-4" /></Link>
      </section>

      <section className="space-y-4 glass rounded-2xl p-6 md:p-8 reveal">
        <div className="text-center space-y-1 mb-4">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">Professional Ecosystem</span>
          <p className="text-xs font-bold text-slate-800">Markets, Desks, and Reference Institutions</p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 items-center justify-items-center">
          {siteConfig.partners.map((partner) =>
            partner.href ? (
              <a
                key={partner.label}
                href={partner.href}
                target="_blank"
                rel="noopener noreferrer"
                title={`Visit ${partner.label}`}
                className="text-sm font-extrabold text-slate-600 tracking-wider font-mono uppercase text-center opacity-70 hover:opacity-100 hover:text-violet-800 transition-all duration-300 cursor-pointer"
              >
                {partner.label}
              </a>
            ) : (
              <span
                key={partner.label}
                className="text-sm font-extrabold text-slate-600 tracking-wider font-mono uppercase text-center opacity-70"
              >
                {partner.label}
              </span>
            )
          )}
        </div>
      </section>

      <section className="glass rounded-2xl p-7 md:p-10 text-center space-y-4 reveal">
        <span className="text-xs font-semibold text-violet-700 uppercase tracking-widest">Need a quick answer?</span>
        <h2 className="text-2xl font-bold text-slate-900">Frequently asked questions</h2>
        <p className="text-sm text-slate-600 max-w-xl mx-auto">Understand how Bengula works, what we do, and how enquiries are handled.</p>
        <Link to="/faq" className="btn-secondary mx-auto w-fit">Read the FAQ <ChevronRight className="w-4 h-4" /></Link>
      </section>

      <section id="newsletter-signup-section" className="bg-slate-900 border border-slate-800 rounded-2xl p-6 md:p-10 text-white relative overflow-hidden shadow-md reveal">
        <div className="pointer-events-none absolute -top-16 -left-10 w-72 h-72 rounded-full bg-violet-600/30 blur-3xl animate-float" aria-hidden="true"></div>
        <div className="pointer-events-none absolute -bottom-20 -right-10 w-72 h-72 rounded-full bg-fuchsia-500/20 blur-3xl" aria-hidden="true"></div>
        <div className="relative max-w-2xl mx-auto text-center space-y-6">
          <div className="space-y-2">
            <span className="text-xs font-bold text-violet-300 tracking-widest uppercase font-mono">Weekly Business Notes</span>
            <h2 className="text-xl md:text-2xl font-extrabold">Subscribe to The Sovereign Ledger</h2>
            <p className="text-xs text-slate-300 leading-relaxed max-w-md mx-auto">
              Concise, practical notes on business finance, banking products, market rates, and using data to grow, written for owners and professionals.
            </p>
          </div>

          {newsletterForm.status === 'sent' ? (
            <div className="bg-emerald-950/65 border border-emerald-900 p-6 rounded-xl text-center space-y-2 max-w-sm mx-auto" role="status">
              <ShieldCheck className="w-10 h-10 text-emerald-400 mx-auto" />
              <h3 className="text-xs font-bold text-emerald-300 uppercase tracking-widest block">You Are on the List</h3>
              <p className="text-[11px] text-slate-200">
                Thank you. Your sign-up for The Sovereign Ledger has reached us.
              </p>
            </div>
          ) : (
            <>
            <form onSubmit={handleNewsletterSubmit} className="flex flex-col sm:flex-row gap-3 max-w-md mx-auto text-xs">
              {/* Honeypot: hidden from people, filled by spam bots. */}
              <input {...newsletterForm.honeypotProps} />
              <label htmlFor="newsletter-email-input" className="sr-only">Email address for The Sovereign Ledger</label>
              <input
                id="newsletter-email-input"
                type="email"
                required
                placeholder="Your email address"
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                className="bg-slate-800 text-white border border-slate-700 rounded-lg px-4 py-3 flex-1 focus:outline-none focus:border-violet-400 font-mono font-bold"
              />
              <button
                type="submit"
                disabled={newsletterForm.status === 'sending'}
                className="sheen bg-violet-600 hover:bg-violet-500 disabled:opacity-60 disabled:cursor-wait text-white font-bold px-6 py-3 rounded-lg transition cursor-pointer text-xs uppercase tracking-wider shadow-lg shadow-violet-600/30"
              >
                {newsletterForm.status === 'sending' ? 'Sending…' : 'Subscribe'}
              </button>
            </form>
            {newsletterForm.status === 'failed' && (
              <p className="text-[11px] text-amber-300 text-center mt-3" role="alert">
                That did not go through.{' '}
                <button type="button" onClick={openNewsletterEmail} className="font-bold underline cursor-pointer">
                  Sign up from my email app instead
                </button>
              </p>
            )}
            </>
          )}
        </div>
      </section>
    </div>
  );
}
