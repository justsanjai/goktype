import React from 'react';
import { Footer } from './Footer';
import { Header } from './Header';

/** Header, page and footer, the same on every page outside a lesson. */
export const Shell: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="flex min-h-screen flex-col">
    <Header />
    <main className="flex flex-1 flex-col">{children}</main>
    <Footer />
  </div>
);

/** A page's opening: its name, one line about it, and sometimes something beside them. */
export const PageTitle: React.FC<{ title: string; lead?: React.ReactNode; children?: React.ReactNode }> = ({ title, lead, children }) => (
  <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6 pb-10 pt-10 sm:pt-14">
    <div className="max-w-2xl">
      <h1 className="title-lg">{title}</h1>
      {lead && <p className="lead mt-3">{lead}</p>}
    </div>
    {children}
  </div>
);
