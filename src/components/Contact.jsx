import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { contact, CONTACT_ENDPOINT } from '../data/site.js';

// Contact, styled as the API request the form makes. The preview updates as you type.
// Posts to the API in /server when VITE_API_URL is set; otherwise opens the visitor's email app.
export default function Contact({ notify }) {
  // `website` is a honeypot: hidden from people, but bots fill it in and the server drops those.
  const [form, setForm] = useState({ name: '', email: '', message: '', website: '' });
  const [sending, setSending] = useState(false);

  const update = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();

    if (!CONTACT_ENDPOINT) {
      const subject = encodeURIComponent(`Hello from ${form.name}`);
      const body = encodeURIComponent(`${form.message}\n\n${form.name} (${form.email})`);
      window.location.href = `mailto:${contact.email}?subject=${subject}&body=${body}`;
      notify({ type: 'success', message: 'Opening your email app…' });
      return;
    }

    setSending(true);
    try {
      const res = await fetch(CONTACT_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        // 400/429 carry a message meant for the visitor; anything else gets the generic fallback.
        const data = await res.json().catch(() => ({}));
        const err = new Error(`Request failed: ${res.status}`);
        if (res.status === 400 || res.status === 429) err.userMessage = data.error;
        throw err;
      }
      setForm({ name: '', email: '', message: '', website: '' });
      notify({ type: 'success', message: "Thanks, got it. I'll reply soon." });
    } catch (err) {
      notify({
        type: 'error',
        message: err.userMessage || `That didn't go through. Please email me at ${contact.email}.`,
      });
    } finally {
      setSending(false);
    }
  };

  const payload = JSON.stringify(
    { name: form.name || '…', email: form.email || '…', message: form.message ? truncate(form.message) : '…' },
    null,
    2
  );

  return (
    <section id="contact" aria-labelledby="contact-title" className="wrap section">
      <header className="section-head">
        <p className="eyebrow mono">/contact</p>
        <h2 id="contact-title" className="section-title">Hiring for an ML role? Send a request.</h2>
        <p className="section-intro">Email is the quickest way to reach me, or fill in the form and it lands in my inbox.</p>
      </header>

      <motion.div
        className="console"
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.5 }}
      >
        <form onSubmit={onSubmit} className="form">
          <div className="form-row">
            <label>
              <span className="mono">name</span>
              <input name="name" required autoComplete="name" value={form.name} onChange={update} />
            </label>
            <label>
              <span className="mono">email</span>
              <input name="email" type="email" required autoComplete="email" value={form.email} onChange={update} />
            </label>
          </div>
          <div aria-hidden="true" className="honeypot">
            <label>
              Website
              <input name="website" tabIndex={-1} autoComplete="off" value={form.website} onChange={update} />
            </label>
          </div>
          <label>
            <span className="mono">message</span>
            <textarea name="message" required rows={5} value={form.message} onChange={update} />
          </label>
          <button type="submit" disabled={sending} className="btn btn-solid">
            {sending ? 'Sending…' : 'Send request'}
          </button>
        </form>

        <div className="request" aria-hidden="true">
          <pre className="mono">
            <span className="c-method">POST</span> /hire/abhi-ram{'\n'}
            <span className="c-comment">Content-Type: application/json</span>{'\n\n'}
            {payload}
          </pre>
        </div>
      </motion.div>

      <ul className="links">
        {contact.links.map(({ type, label, handle, href }) => {
          const external = href.startsWith('http');
          return (
            <li key={type}>
              <a href={href} {...(external && { target: '_blank', rel: 'noopener noreferrer' })}>
                <span className="mono">{label.toLowerCase()}</span>
                <span>{handle}</span>
                <ArrowUpRight size={15} aria-hidden="true" />
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

const truncate = (s) => (s.length > 90 ? `${s.slice(0, 90)}…` : s);
