// Q90. Accessible form with complex validation
//
// Input:  email "taken@x.com", password "abc", a different confirm password -> Submit
// Output: an error under each field, and focus moves to the first wrong field
//         fix the passwords -> Submit -> "This email is already registered" (from the server)
//         everything valid -> "Account created"
//
// Key points:
// - Three kinds of rules: one field, across fields (confirm), and async (email taken)
// - aria-invalid + aria-describedby: the screen reader reads the error with the field
// - Move focus to the first error after submit
// - Show errors after the user leaves a field, not while they first type
// - Don't disable Submit: users can't tell why, and keyboard users can't reach it
// - Remember taken emails by VALUE, so a late answer can't mark a different email
import { useId, useState } from 'react';

const FIELDS = [
  { name: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
  {
    name: 'password',
    label: 'Password',
    type: 'password',
    autoComplete: 'new-password',
    hint: 'At least 8 characters, with a letter and a number',
  },
  { name: 'confirm', label: 'Confirm password', type: 'password', autoComplete: 'new-password' },
];

function validate({ email, password, confirm }, takenEmails) {
  const errors = {};
  if (!email) errors.email = 'Enter your email';
  else if (!/^\S+@\S+\.\S+$/.test(email)) errors.email = 'Enter an email like name@site.com';
  else if (takenEmails.includes(email)) errors.email = 'This email is already registered';

  if (password.length < 8) errors.password = 'Use at least 8 characters';
  else if (!/[a-z]/i.test(password)) errors.password = 'Add a letter';
  else if (!/\d/.test(password)) errors.password = 'Add a number';

  if (!confirm) errors.confirm = 'Enter the password again';
  else if (confirm !== password) errors.confirm = "Passwords don't match";
  return errors;
}

// Fake API
async function isEmailTaken(email) {
  await new Promise((resolve) => setTimeout(resolve, 400));
  return email === 'taken@x.com';
}

export default function Q90AccessibleForm() {
  const [values, setValues] = useState({ email: '', password: '', confirm: '' });
  const [touched, setTouched] = useState({});
  const [takenEmails, setTakenEmails] = useState([]);
  const [status, setStatus] = useState('idle'); // idle | submitting | success | error
  const id = useId();

  const errors = validate(values, takenEmails); // calculated, never stored

  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((v) => ({ ...v, [name]: value }));
    setStatus('idle');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (status === 'submitting') return;
    const form = e.currentTarget; // save it: currentTarget is null after await
    setTouched({ email: true, password: true, confirm: true });

    const firstInvalid = FIELDS.find((f) => errors[f.name]);
    if (firstInvalid) return form.elements[firstInvalid.name].focus();

    setStatus('submitting');
    try {
      if (await isEmailTaken(values.email)) {
        setTakenEmails((list) => [...list, values.email]);
        setStatus('idle');
        form.elements.email.focus();
        return;
      }
      setStatus('success');
    } catch {
      setStatus('error');
    }
  };

  return (
    <main className="app mc">
      <h1>Create account</h1>
      {/* noValidate: use our messages instead of the browser's */}
      <form onSubmit={handleSubmit} noValidate>
        {FIELDS.map(({ name, label, hint, ...inputProps }) => {
          const error = touched[name] && errors[name];
          const hintId = `${id}-${name}-hint`;
          const errorId = `${id}-${name}-error`;
          const describedBy = [hint && hintId, error && errorId].filter(Boolean).join(' ');
          return (
            <div key={name} className="mc-field">
              <label htmlFor={`${id}-${name}`}>{label}</label>
              {hint && (
                <span id={hintId} className="mc-muted">
                  {hint}
                </span>
              )}
              <input
                {...inputProps}
                id={`${id}-${name}`}
                name={name}
                required
                value={values[name]}
                onChange={handleChange}
                onBlur={() => setTouched((t) => ({ ...t, [name]: true }))}
                aria-invalid={Boolean(error)}
                aria-describedby={describedBy || undefined}
              />
              {error && (
                <span id={errorId} className="mc-error">
                  {error}
                </span>
              )}
            </div>
          );
        })}
        <button type="submit">Create account</button>
      </form>
      {/* Always on the page, so screen readers notice when the text changes */}
      <p role="status">
        {status === 'submitting' && 'Creating account...'}
        {status === 'success' && 'Account created'}
        {status === 'error' && 'Something went wrong. Please try again.'}
      </p>
    </main>
  );
}
