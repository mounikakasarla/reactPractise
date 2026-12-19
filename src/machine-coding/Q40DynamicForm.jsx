// Q40. Dynamic form with validation
//
// Input:  a list of field configs, plus skill rows you can add and remove
//         choose Account type = "business"
// Output: the "Company" field appears and becomes required
//         Submit with empty fields -> an error under each one
//         Submit when valid -> the values, without hidden fields
//
// Key points:
// - Fields come from config, so a new field needs no new JSX
// - Calculate errors from values instead of storing them
// - Rows you add and remove need a stable id as key, not the index
import { useState } from 'react';

const FIELDS = [
  { name: 'name', label: 'Name', type: 'text', required: true },
  {
    name: 'email',
    label: 'Email',
    type: 'email',
    required: true,
    pattern: /^\S+@\S+\.\S+$/,
    message: 'Enter a valid email',
  },
  { name: 'account', label: 'Account type', type: 'select', options: ['personal', 'business'] },
  {
    name: 'company',
    label: 'Company',
    type: 'text',
    required: true,
    showIf: (values) => values.account === 'business',
  },
  { name: 'agree', label: 'I agree to the terms', type: 'checkbox', required: true },
];

const INITIAL = { name: '', email: '', account: 'personal', company: '', agree: false };

function validateField(field, value) {
  const isEmpty = typeof value === 'string' ? !value.trim() : !value;
  if (field.required && isEmpty) {
    return field.type === 'checkbox' ? 'Please tick this box' : `${field.label} is required`;
  }
  if (field.pattern && !isEmpty && !field.pattern.test(value)) return field.message;
  return null;
}

function Field({ field, value, error, onChange }) {
  const props = { name: field.name, 'aria-invalid': Boolean(error) };
  const set = (v) => onChange(field.name, v);
  let control;
  if (field.type === 'select') {
    control = (
      <select {...props} value={value} onChange={(e) => set(e.target.value)}>
        {field.options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    );
  } else if (field.type === 'checkbox') {
    control = (
      <input
        {...props}
        type="checkbox"
        style={{ alignSelf: 'flex-start' }}
        checked={value}
        onChange={(e) => set(e.target.checked)}
      />
    );
  } else {
    control = (
      <input {...props} type={field.type} value={value} onChange={(e) => set(e.target.value)} />
    );
  }
  return (
    <label className="mc-field">
      {field.label}
      {control}
      {error && <span role="alert" className="mc-error">{error}</span>}
    </label>
  );
}

const newSkill = () => ({ id: crypto.randomUUID(), name: '' });

export default function Q40DynamicForm() {
  const [values, setValues] = useState(INITIAL);
  const [skills, setSkills] = useState(() => [newSkill()]);
  const [showErrors, setShowErrors] = useState(false); // only after the first submit
  const [result, setResult] = useState(null);

  const visibleFields = FIELDS.filter((f) => !f.showIf || f.showIf(values));
  const errors = {};
  for (const field of visibleFields) {
    const message = validateField(field, values[field.name]);
    if (message) errors[field.name] = message;
  }
  for (const skill of skills) {
    if (!skill.name.trim()) errors[skill.id] = 'Skill is required';
  }

  const updateSkill = (id, name) =>
    setSkills((list) => list.map((s) => (s.id === id ? { ...s, name } : s)));

  const handleSubmit = (e) => {
    e.preventDefault();
    setShowErrors(true);
    if (Object.keys(errors).length > 0) return setResult(null);
    setResult({
      ...Object.fromEntries(visibleFields.map((f) => [f.name, values[f.name]])),
      skills: skills.map((s) => s.name),
    });
  };

  return (
    <main className="app mc">
      <h1>Dynamic form</h1>
      <form onSubmit={handleSubmit} noValidate>
        {visibleFields.map((field) => (
          <Field
            key={field.name}
            field={field}
            value={values[field.name]}
            error={showErrors && errors[field.name]}
            onChange={(name, value) => setValues((v) => ({ ...v, [name]: value }))}
          />
        ))}

        <h3>Skills</h3>
        {skills.map((skill) => (
          <div key={skill.id} className="mc-row">
            <input
              aria-label="Skill"
              value={skill.name}
              onChange={(e) => updateSkill(skill.id, e.target.value)}
            />
            <button
              type="button"
              onClick={() => setSkills((list) => list.filter((s) => s.id !== skill.id))}
            >
              Remove
            </button>
            {showErrors && errors[skill.id] && (
              <span role="alert" className="mc-error">{errors[skill.id]}</span>
            )}
          </div>
        ))}
        <div className="mc-row">
          <button type="button" onClick={() => setSkills((list) => [...list, newSkill()])}>
            Add skill
          </button>
          <button type="submit">Submit</button>
        </div>
      </form>
      {result && <pre>{JSON.stringify(result, null, 2)}</pre>}
    </main>
  );
}
