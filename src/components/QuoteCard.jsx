'use client';
import React, { useState, useEffect } from 'react';
import { getRandomQuote } from '../quote';

// One-line "daily wisdom" strip shown in the footer. A new random quote is picked every
// `refreshInterval` ms.
const QuoteCard = ({ refreshInterval = 30000 }) => {
  const [currentQuote, setCurrentQuote] = useState(null);

  const refreshQuote = () => {
    setCurrentQuote(getRandomQuote());
  };

  // Initialize with random quote
  useEffect(() => {
    refreshQuote();
  }, []);

  // Auto-refresh quote at specified interval
  useEffect(() => {
    if (refreshInterval > 0) {
      const interval = setInterval(refreshQuote, refreshInterval);
      return () => clearInterval(interval);
    }
  }, [refreshInterval]);

  if (!currentQuote) return null;

  return (
    <figure
      className="m-0 line-clamp-2 text-left text-[0.8125rem]"
      title={`${currentQuote.text} — ${currentQuote.author}`}
    >
      <blockquote className="inline font-display text-[0.9375rem] italic text-ink">“{currentQuote.text}”</blockquote>
      <figcaption className="inline"> — {currentQuote.author}</figcaption>
    </figure>
  );
};

export default QuoteCard;
