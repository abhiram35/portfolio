import { useCallback, useState } from 'react';
import { site } from './data/site.js';
import Nav from './components/Nav.jsx';
import Hero from './components/Hero.jsx';
import Lab from './components/Lab.jsx';
import Skills from './components/Skills.jsx';
import Contact from './components/Contact.jsx';
import Toast from './components/Toast.jsx';

export default function App() {
  const [toast, setToast] = useState(null);
  const dismiss = useCallback(() => setToast(null), []);

  return (
    <>
      <a href="#main" className="skip">Skip to content</a>
      <Nav />
      <main id="main">
        <Hero />
        <Lab />
        <Skills />
        <Contact notify={setToast} />
      </main>
      <footer className="wrap foot mono">
        <span>© {new Date().getFullYear()} {site.name} · {site.location}</span>
        <span>updated {site.updated} · built with React, Vite and a lot of matrix maths</span>
      </footer>
      <Toast toast={toast} onDismiss={dismiss} />
    </>
  );
}
