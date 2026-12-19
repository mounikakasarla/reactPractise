// Q47. OTP input
//
// Input:  <OtpInput length={6} onComplete={(code) => console.log(code)} />
//         type 1 2 3 4 5 6, or paste "123456"
// Output: focus moves to the next box after each digit -> onComplete('123456')
//         Backspace in an empty box goes back and clears the previous digit
//
// Key points:
// - An array of refs to move focus
// - One function fills the boxes for typing, paste and SMS autofill
// - inputMode="numeric" opens the number keypad on phones
import { useRef, useState } from 'react';

function OtpInput({ length = 6, onComplete }) {
  const [digits, setDigits] = useState(() => Array(length).fill(''));
  const inputs = useRef([]);

  const focus = (i) => inputs.current[Math.max(0, Math.min(i, length - 1))].focus();

  const fillFrom = (start, text) => {
    const chars = text.slice(0, length - start).split('');
    const next = [...digits];
    chars.forEach((ch, i) => {
      next[start + i] = ch;
    });
    setDigits(next);
    focus(start + chars.length);
    if (next.every(Boolean)) onComplete(next.join(''));
  };

  const handleChange = (i, value) => {
    let typed = value.replace(/\D/g, ''); // digits only
    // Typing in a filled box gives both digits: keep only the new one
    if (digits[i] && typed.length === 2) typed = typed.replace(digits[i], '');
    if (typed) fillFrom(i, typed);
    else if (value === '') setDigits(digits.map((d, j) => (j === i ? '' : d)));
  };

  const handleKeyDown = (i, e) => {
    if (e.key === 'Backspace' && !digits[i] && i > 0) {
      e.preventDefault();
      setDigits(digits.map((d, j) => (j === i - 1 ? '' : d)));
      focus(i - 1);
    }
    if (e.key === 'ArrowLeft') focus(i - 1);
    if (e.key === 'ArrowRight') focus(i + 1);
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '');
    if (pasted) fillFrom(0, pasted);
  };

  return (
    <div className="mc-row mc-otp" role="group" aria-label="One-time code">
      {digits.map((digit, i) => (
        <input
          key={i} // the boxes never reorder, so the index is fine here
          ref={(el) => {
            inputs.current[i] = el;
          }}
          value={digit}
          inputMode="numeric"
          autoComplete={i === 0 ? 'one-time-code' : 'off'}
          aria-label={`Digit ${i + 1}`}
          onChange={(e) => handleChange(i, e.target.value)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          onPaste={handlePaste}
        />
      ))}
    </div>
  );
}

export default function Q47OtpInput() {
  const [code, setCode] = useState('');
  return (
    <main className="app mc">
      <h1>OTP input</h1>
      <OtpInput length={6} onComplete={setCode} />
      <p>Last completed code: {code || 'none'}</p>
    </main>
  );
}
