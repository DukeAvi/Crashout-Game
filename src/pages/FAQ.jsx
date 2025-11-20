import React from 'react';
import './FAQ.css';

function FAQ() {
  const faqs = [
    {
      question: 'What is Crashout?',
      answer: 'Crashout is a multiplayer game where players place entrys and watch a multiplier increase from 1.00x. The goal is to cash out before the game "crashes". The longer you wait, the higher the multiplier, but if you wait too long and the game crashes, you lose your entry.'
    },
    {
      question: 'How do I play?',
      answer: 'Enter the amount of points you want to entry, optionally set an auto-cashout multiplier, and click "Use Points" to place your entry. Watch the multiplier grow and click "Cash Out" at any time to secure your winnings. If the game crashes before you cash out, you lose your entry.'
    },
    {
      question: 'What is auto-cashout?',
      answer: 'Auto-cashout allows you to automatically cash out when the multiplier reaches a specific value. For example, if you set auto-cashout at 2.00x, the system will automatically cash out your entry when the multiplier reaches 2.00x, even if you\'re not actively watching.'
    },
    {
      question: 'How is the crash point determined?',
      answer: 'The crash point is randomly generated using a provably fair algorithm. Each round is independent, and past results do not influence future outcomes. The game is designed to be fair and transparent.'
    },
    {
      question: 'Can I see other players\' entries?',
      answer: 'Yes! In the right panel, you can see all active players, their entry amounts, and their current multipliers. When players cash out, you\'ll see their final profit or loss.'
    },
    {
      question: 'How do points work?',
      answer: 'Points are the currency used in Crashout. You start with 1,000 points. You can entry points on each round, and if you cash out successfully, you receive your entry multiplied by the cashout multiplier. Your total points balance is displayed in the header.'
    },
    {
      question: 'What happens if I disconnect during a game?',
      answer: 'If you have auto-cashout enabled, your entry will be automatically cashed out at the specified multiplier. If you don\'t have auto-cashout enabled and you disconnect, you\'ll lose your entry if the game crashes before you reconnect.'
    },
    {
      question: 'Can I view my game history?',
      answer: 'Yes! Click on "History" in the navigation menu to see all your past games, including entry amounts, multipliers, profits/losses, and timestamps. You can also view statistics like total wins, total losses, and net profit.'
    },
    {
      question: 'How do I get on the leaderboard?',
      answer: 'The leaderboard ranks players based on three categories: Highest Points Won, Most Points Used, and Most Wins. Play more games, win big, and you might find yourself at the top!'
    },
    {
      question: 'Is this game fair?',
      answer: 'Yes! Crashout uses a provably fair algorithm to generate crash points. This means that the outcome of each round is determined before the round starts and cannot be manipulated. You can verify the fairness of each round independently.'
    }
  ];

  return (
    <div className="faq-page">
      <div className="faq-header">
        <div className="header-icon">
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <circle cx="12" cy="12" r="10" strokeWidth="2"/>
            <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" strokeWidth="2"/>
            <circle cx="12" cy="17" r="0.5" fill="currentColor" strokeWidth="2"/>
          </svg>
        </div>
        <h1>FAQ</h1>
      </div>

      <div className="faq-container">
        {faqs.map((faq, index) => (
          <div key={index} className="faq-item">
            <div className="faq-question">
              <span className="question-icon">Q</span>
              {faq.question}
            </div>
            <div className="faq-answer">
              <span className="answer-icon">A</span>
              {faq.answer}
            </div>
          </div>
        ))}
      </div>

      <div className="faq-footer">
        <h3>Still have questions?</h3>
        <p>Contact our support team at support@crashout.com</p>
      </div>
    </div>
  );
}

export default FAQ;
