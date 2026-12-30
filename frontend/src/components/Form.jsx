// "Project Title *" -> "Project Title"
const getFieldName = (field) => {
  const label = field.labels?.[0] ?? field.parentElement.querySelector('label');
  const text = field.getAttribute('aria-label') || label?.textContent || 'This field';
  const name = text.replace(/\(.*?\)|[*$]/g, '').trim();
  return name.charAt(0).toUpperCase() + name.slice(1);
};

const describeProblem = (field) => {
  const name = getFieldName(field);
  const { valueMissing, typeMismatch, tooShort } = field.validity;
  if (valueMissing) return `${name} is required.`;
  if (typeMismatch && field.type === 'email') return `${name} must be a valid email address.`;
  if (typeMismatch && field.type === 'url') return `${name} must be a full link, like https://example.com.`;
  if (tooShort) return `${name} must be at least ${field.minLength} characters.`;
  return `${name} is not valid.`;
};

/**
 * A form that reports problems through onInvalid(text) instead of the browser's own popup.
 */
export default function Form({ onSubmit, onInvalid, ...props }) {
  const handleSubmit = (e) => {
    const field = Array.from(e.currentTarget.elements).find((el) => el.willValidate && !el.validity.valid);
    if (!field) return onSubmit(e);
    e.preventDefault();
    field.focus({ preventScroll: true });
    field.scrollIntoView({ block: 'center' });
    onInvalid(describeProblem(field));
  };

  return <form {...props} noValidate onSubmit={handleSubmit} />;
}
