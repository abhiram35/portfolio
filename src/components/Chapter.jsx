import { motion } from 'framer-motion';

// One scroll "level": a full-height section with its panel on the right (bottom on phones).
// The particle shape behind it is chosen in App from the chapter list.
export default function Chapter({ id, label, active, wide, children }) {
  return (
    <section id={id} aria-label={label} className={`chapter${active ? ' is-active' : ''}`}>
      <motion.div
        className={`card${wide ? ' card-wide' : ''}`}
        initial={{ opacity: 0, y: 28 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      >
        {children}
      </motion.div>
    </section>
  );
}
