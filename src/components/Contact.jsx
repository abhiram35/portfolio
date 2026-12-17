import { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { contact, CONTACT_ENDPOINT } from '../data/site.js';

// The "party invite": contact links plus a form that posts to the API in /server.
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

  return (
    <>
      <span className="tag tag-pink">Party invite</span>
      <h2 className="title-lg">Hiring for an ML role? Join the party.</h2>
      <p>Email is the quickest way to reach me, or use the form and it'll land in my inbox.</p>
      <ul className="links">
        {contact.links.map(({ type, label, handle, href }) => {
          const external = href.startsWith('http');
          return (
            <li key={type}>
              <a href={href} {...(external && { target: '_blank', rel: 'noopener noreferrer' })}>
                <span className="links-label">{label}</span>
                <span className="links-handle">
                  {handle}
                  <ArrowUpRight size={16} aria-hidden="true" />
                </span>
              </a>
            </li>
          );
        })}
      </ul>

      <form onSubmit={onSubmit} className="form">
        <div className="form-row">
          <label>
            <span>Name</span>
            <input name="name" required autoComplete="name" value={form.name} onChange={update} />
          </label>
          <label>
            <span>Email</span>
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
          <span>Message</span>
          <textarea name="message" required rows={4} value={form.message} onChange={update} />
        </label>
        <button type="submit" disabled={sending} className="btn solid">
          {sending ? 'Sending…' : 'Send invite'}
        </button>
      </form>
    </>
  );
}
