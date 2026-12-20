import React, { useEffect, useRef, useState } from 'react';
import { FORM_DEMOS, validate } from '../lib/formDemos';
import './FormBuilder.css';

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function Field({ name, field, required, value, error, onChange, uid }) {
  const id = `${uid}-${name}`;
  const errId = `${id}-err`;
  const common = {
    id,
    name,
    'aria-invalid': error ? 'true' : undefined,
    'aria-describedby': error ? errId : undefined,
  };
  const label = (
    <>
      {field.title}
      {!required && <span className="fb-optional"> (optional)</span>}
    </>
  );

  let control;
  if (field.type === 'boolean') {
    return (
      <div className="fb-field fb-check">
        <input type="checkbox" {...common} checked={!!value} onChange={e => onChange(name, e.target.checked)} />
        <label htmlFor={id}>{label}</label>
        {error && <p className="fb-error" id={errId}>{error}</p>}
      </div>
    );
  }
  if (field['x-widget'] === 'radio') {
    return (
      <fieldset className="fb-field" aria-describedby={error ? errId : undefined}>
        <legend>{label}</legend>
        <div className="fb-radios">
          {field.enum.map(opt => (
            <label key={opt} className="fb-radio">
              <input type="radio" name={id} value={opt} checked={value === opt} onChange={() => onChange(name, opt)} />
              <span>{opt}</span>
            </label>
          ))}
        </div>
        {error && <p className="fb-error" id={errId}>{error}</p>}
      </fieldset>
    );
  }
  if (field.enum) {
    control = (
      <select {...common} value={value || ''} onChange={e => onChange(name, e.target.value)}>
        <option value="">Choose one</option>
        {field.enum.map(opt => <option key={opt} value={opt}>{opt}</option>)}
      </select>
    );
  } else if (field['x-widget'] === 'textarea') {
    control = <textarea {...common} rows={3} value={value || ''} onChange={e => onChange(name, e.target.value)} />;
  } else {
    control = (
      <input
        {...common}
        type={field.format === 'email' ? 'email' : 'text'}
        autoComplete={field.format === 'email' ? 'email' : name === 'name' ? 'name' : 'off'}
        value={value || ''}
        onChange={e => onChange(name, e.target.value)}
      />
    );
  }
  return (
    <div className="fb-field">
      <label htmlFor={id}>{label}</label>
      {control}
      {error && <p className="fb-error" id={errId}>{error}</p>}
    </div>
  );
}

export default function FormBuilder() {
  const [demoId, setDemoId] = useState(FORM_DEMOS[0].id);
  const [run, setRun] = useState(0);
  const [shown, setShown] = useState(''); // streamed schema text
  const [ready, setReady] = useState(false);
  const [values, setValues] = useState({});
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('');
  const formRef = useRef(null);
  const started = useRef(false);
  const rootRef = useRef(null);

  const demo = FORM_DEMOS.find(d => d.id === demoId);
  const full = JSON.stringify(demo.schema, null, 2);

  // stream the schema in, the way the model's response arrived
  useEffect(() => {
    setReady(false);
    setValues({});
    setErrors({});
    setStatus('');
    if (reducedMotion() || !started.current) {
      setShown(full);
      setReady(true);
      return undefined;
    }
    let i = 0;
    setShown('');
    const timer = setInterval(() => {
      i = Math.min(full.length, i + 9);
      setShown(full.slice(0, i));
      if (i >= full.length) {
        clearInterval(timer);
        setReady(true);
      }
    }, 16);
    return () => clearInterval(timer);
  }, [full, run]);

  const pick = id => {
    started.current = true;
    if (id === demoId) setRun(r => r + 1); // replay the same prompt
    else setDemoId(id);
  };

  const onChange = (name, value) => {
    setValues(v => ({ ...v, [name]: value }));
    if (errors[name]) setErrors(e => ({ ...e, [name]: undefined }));
    setStatus('');
  };

  const onSubmit = e => {
    e.preventDefault();
    const errs = validate(demo.schema, values);
    setErrors(errs);
    const first = Object.keys(demo.schema.properties).find(k => errs[k]);
    if (first) {
      setStatus('');
      const el = formRef.current?.querySelector(`[name="${first}"], [name="${rootRef.current?.dataset.uid}-${first}"]`);
      el?.focus();
    } else {
      setStatus('Valid. This is a demo, so nothing was sent.');
    }
  };

  const uid = `fb-${demo.id}`;

  return (
    <div className="fb" ref={rootRef} data-uid={uid}>
      <div className="fb-left">
        <p className="fb-step">Pick a prompt</p>
        <div className="fb-prompts" role="group" aria-label="Prompts">
          {FORM_DEMOS.map(d => (
            <button key={d.id} type="button" className="fb-prompt" aria-pressed={d.id === demoId} onClick={() => pick(d.id)}>
              {d.prompt}
            </button>
          ))}
        </div>
        <p className="fb-step">The schema it returns</p>
        <pre className="mono fb-schema" aria-label="Generated JSON schema">
          {shown}
          {!ready && <span className="fb-caret" aria-hidden="true" />}
        </pre>
      </div>

      <div className="fb-right">
        <p className="fb-step">The form it renders</p>
        <form ref={formRef} className={`fb-form${ready ? ' is-ready' : ''}`} onSubmit={onSubmit} noValidate aria-busy={!ready}>
          <p className="fb-title">{demo.schema.title}</p>
          {Object.entries(demo.schema.properties).map(([name, field]) => (
            <Field
              key={name}
              uid={uid}
              name={name}
              field={field}
              required={demo.schema.required.includes(name)}
              value={values[name]}
              error={errors[name]}
              onChange={onChange}
            />
          ))}
          <button type="submit" className="btn btn--primary fb-submit" disabled={!ready}>Check the form</button>
          <p className="fb-status" role="status">{status}</p>
        </form>
      </div>
    </div>
  );
}
