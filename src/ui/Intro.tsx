import { FACTS, LEAD } from '../content/data';
import { nb } from '../lib/typo';
import { Reveal } from '../lib/motion';

// The first paragraph fills with ink word by word as it moves up the screen (styles.css).
export const Intro = () => {
  const words = nb(LEAD).split(' ');
  return (
    <section className="section intro">
      <div className="wrap">
        <p className="lead" style={{ '--n': words.length } as React.CSSProperties}>
          {words.map((word, i) => (
            <span key={i} style={{ '--i': i } as React.CSSProperties}>
              {word}{' '}
            </span>
          ))}
        </p>
        <ul className="facts">
          {FACTS.map((fact, i) => (
            <Reveal as="li" key={fact.value} delay={i * 70}>
              <strong>{nb(fact.value)}</strong>
              <span>{nb(fact.label)}</span>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
};
