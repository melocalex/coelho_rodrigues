import { TextField } from './fields';
import type { Errors } from './validate';

export interface Contact {
  name: string;
  email: string;
  phone: string;
}
export const emptyContact: Contact = { name: '', email: '', phone: '' };

interface Props {
  value: Contact;
  onChange: (value: Contact) => void;
  consent: boolean;
  onConsent: (value: boolean) => void;
  consentText: string;
  errors: Errors;
}

export function ContactFields({ value, onChange, consent, onConsent, consentText, errors }: Props) {
  const set = (key: keyof Contact) => (text: string) => onChange({ ...value, [key]: text });
  return (
    <>
      <TextField label="Seu nome" autoComplete="name" value={value.name} onChange={set('name')} error={errors['contact.name']} />
      <TextField label="Seu e-mail" type="email" inputMode="email" autoComplete="email" value={value.email} onChange={set('email')} error={errors['contact.email']} hint="Só os voluntários da ADVC veem. Serve para tirar dúvidas." />
      <TextField label="Seu WhatsApp (opcional)" type="tel" autoComplete="tel" value={value.phone} onChange={set('phone')} error={errors['contact.phone']} />
      <label className="check">
        <input type="checkbox" checked={consent} onChange={(event) => onConsent(event.target.checked)} />
        <span>{consentText}</span>
      </label>
      {errors.consent && <p className="field-error">{errors.consent}</p>}
    </>
  );
}
