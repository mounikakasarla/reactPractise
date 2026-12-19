// Q39. Multi-step form wizard
//
// Input:  Step 1: name "Sam", email "sam@x.com" -> Next
//         Step 2: city "Pune" -> Next
//         Review -> Submit
// Output: Next with an empty field -> error, stays on the step
//         Back -> earlier answers are still there
//         Submit -> { name: 'Sam', email: 'sam@x.com', city: 'Pune' }
//
// Key points:
// - Keep all the data in the PARENT, so steps can unmount without losing it
// - Steps are config: adding a step means adding an object
// - Validate only the current step on Next
import { useState } from 'react';

const required = (label) => (v) => (v.trim() ? null : `${label} is required`);

const STEPS = [
  {
    title: 'Account',
    fields: [
      { name: 'name', label: 'Name', validate: required('Name') },
      {
        name: 'email',
        label: 'Email',
        validate: (v) => (/^\S+@\S+\.\S+$/.test(v) ? null : 'Enter a valid email'),
      },
    ],
  },
  {
    title: 'Address',
    fields: [{ name: 'city', label: 'City', validate: required('City') }],
  },
  { title: 'Review', fields: [] },
];

export default function Q39FormWizard() {
  const [stepIndex, setStepIndex] = useState(0);
  const [data, setData] = useState({ name: '', email: '', city: '' });
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);

  const step = STEPS[stepIndex];
  const isLast = stepIndex === STEPS.length - 1;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setData((d) => ({ ...d, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: null }));
  };

  // A real <form>, so Enter works like Next
  const handleSubmit = (e) => {
    e.preventDefault();
    const stepErrors = {};
    for (const field of step.fields) {
      const message = field.validate(data[field.name]);
      if (message) stepErrors[field.name] = message;
    }
    setErrors(stepErrors);
    if (Object.keys(stepErrors).length > 0) return;

    if (isLast) setSubmitted(true); // send `data` to the API here
    else setStepIndex((i) => i + 1);
  };

  if (submitted) {
    return (
      <main className="app mc">
        <h1>Done</h1>
        <pre>{JSON.stringify(data, null, 2)}</pre>
      </main>
    );
  }

  return (
    <main className="app mc">
      <h1>Form wizard</h1>
      <p className="mc-muted">
        Step {stepIndex + 1} of {STEPS.length}: {step.title}
      </p>
      <form onSubmit={handleSubmit} noValidate>
        {step.fields.map((field) => (
          <label key={field.name} className="mc-field">
            {field.label}
            <input
              name={field.name}
              value={data[field.name]}
              onChange={handleChange}
              aria-invalid={Boolean(errors[field.name])}
            />
            {errors[field.name] && (
              <span role="alert" className="mc-error">
                {errors[field.name]}
              </span>
            )}
          </label>
        ))}
        {isLast &&
          Object.entries(data).map(([key, value]) => (
            <p key={key}>
              {key}: <strong>{value}</strong>
            </p>
          ))}
        <div className="mc-row">
          <button
            type="button"
            disabled={stepIndex === 0}
            onClick={() => setStepIndex((i) => i - 1)}
          >
            Back
          </button>
          <button type="submit">{isLast ? 'Submit' : 'Next'}</button>
        </div>
      </form>
    </main>
  );
}
