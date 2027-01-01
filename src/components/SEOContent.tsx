import React from 'react';

const Key: React.FC<{ children: React.ReactNode }> = ({ children }) => <span className="kbd">{children}</span>;

/** What the test measures, under the test itself. */
export const SEOContent: React.FC = () => (
  <section aria-labelledby="about-test" className="wrap border-t-2 border-[var(--text-color)] py-12">
    <h2 id="about-test" className="section-title">
      About the test
    </h2>
    <div className="mt-7 grid gap-x-12 gap-y-8 leading-relaxed text-[var(--sub-color)] md:grid-cols-3">
      <div>
        <h3 className="mb-1.5 text-lg font-bold text-[var(--text-color)]">How speed is worked out</h3>
        <p>
          A word counts as five characters, spaces included. Words a minute is the correct characters divided by five, for
          each minute of typing. Raw speed counts the wrong ones too.
        </p>
      </div>
      <div>
        <h3 className="mb-1.5 text-lg font-bold text-[var(--text-color)]">Useful keys</h3>
        <ul className="flex flex-col gap-2">
          <li>
            <Key>tab</Key> starts a new test
          </li>
          <li>
            <Key>esc</Key> resets this one
          </li>
          <li>
            <Key>ctrl</Key> <Key>⌫</Key> deletes a word
          </li>
        </ul>
      </div>
      <div>
        <h3 className="mb-1.5 text-lg font-bold text-[var(--text-color)]">Where results are kept</h3>
        <p>Your results, best scores and settings stay in this browser. There is no account and nothing is uploaded.</p>
      </div>
    </div>
  </section>
);
