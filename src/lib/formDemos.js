// Saved responses for the AI Form Builder replay. The real hackathon build
// sent the prompt to an LLM; these are fixed so the demo works offline.

export const FORM_DEMOS = [
  {
    id: 'hackathon',
    prompt: 'A sign-up form for a weekend hackathon',
    schema: {
      title: 'Hackathon sign-up',
      type: 'object',
      required: ['name', 'email', 'track', 'conduct'],
      properties: {
        name: { type: 'string', title: 'Full name', minLength: 2 },
        email: { type: 'string', format: 'email', title: 'Email' },
        teamSize: { type: 'string', title: 'Team size', enum: ['Solo', '2', '3', '4'] },
        track: { type: 'string', title: 'Track', enum: ['AI', 'Identity', 'Open'], 'x-widget': 'radio' },
        conduct: { type: 'boolean', title: 'I agree to the code of conduct' },
      },
    },
  },
  {
    id: 'bug',
    prompt: 'A bug report with a severity level',
    schema: {
      title: 'Bug report',
      type: 'object',
      required: ['summary', 'severity', 'steps'],
      properties: {
        summary: { type: 'string', title: 'Summary', minLength: 8 },
        severity: { type: 'string', title: 'Severity', enum: ['Low', 'Medium', 'High', 'Critical'] },
        steps: { type: 'string', title: 'Steps to reproduce', 'x-widget': 'textarea', minLength: 10 },
        email: { type: 'string', format: 'email', title: 'Email for follow-up' },
      },
    },
  },
  {
    id: 'talk',
    prompt: 'Feedback on a tech talk, rated 1 to 5',
    schema: {
      title: 'Talk feedback',
      type: 'object',
      required: ['rating'],
      properties: {
        rating: { type: 'string', title: 'Rating', enum: ['1', '2', '3', '4', '5'], 'x-widget': 'radio' },
        liked: { type: 'string', title: 'What worked', 'x-widget': 'textarea' },
        recommend: { type: 'boolean', title: 'I would recommend this talk' },
      },
    },
  },
];

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validate(schema, values) {
  const errors = {};
  Object.entries(schema.properties).forEach(([key, f]) => {
    const v = values[key];
    const required = schema.required.includes(key);
    const empty = f.type === 'boolean' ? !v : !v || !String(v).trim();
    if (required && empty) {
      errors[key] = f.type === 'boolean' ? 'Please tick this to continue.' : `${f.title} is required.`;
      return;
    }
    if (empty) return;
    if (f.format === 'email' && !EMAIL.test(v)) errors[key] = 'That email doesn’t look right.';
    else if (f.minLength && String(v).trim().length < f.minLength) errors[key] = `Use at least ${f.minLength} characters.`;
  });
  return errors;
}
