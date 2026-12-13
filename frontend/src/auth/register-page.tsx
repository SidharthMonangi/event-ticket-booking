import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { ApiError, apiRequest } from '../api/client';
import { Alert } from '../components/ui/alert';
import { Button } from '../components/ui/button';
import { TextField } from '../components/ui/text-field';
import { AuthCard } from './auth-card';
import { useAuth } from './auth-context';

type Field = 'name' | 'email' | 'password';
type FieldErrors = Partial<Record<Field, string>>;

export function RegisterPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [values, setValues] = useState<Record<Field, string>>({ name: '', email: '', password: '' });
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const bind = (field: Field) => ({
    value: values[field],
    error: fieldErrors[field],
    onChange: (e: { target: { value: string } }) => setValues((v) => ({ ...v, [field]: e.target.value })),
  });

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setFieldErrors({});
    setSubmitting(true);
    try {
      await apiRequest('/api/auth/register', { method: 'POST', body: values });
      // Registration returns no token, so sign in with the same credentials straight away.
      await login(values.email, values.password);
      navigate('/', { replace: true });
    } catch (caught) {
      showError(caught);
      setSubmitting(false);
    }
  }

  function showError(caught: unknown) {
    if (caught instanceof ApiError && caught.code === 'VALIDATION_ERROR' && caught.details.length > 0) {
      setFieldErrors(Object.fromEntries(caught.details.map((issue) => [issue.path, issue.message])));
    } else if (caught instanceof ApiError && caught.code === 'CONFLICT') {
      setFieldErrors({ email: caught.message });
    } else {
      setError(caught instanceof ApiError ? caught.message : 'Something went wrong. Please try again.');
    }
  }

  return (
    <AuthCard
      title="Create your account"
      subtitle="Book tickets to concerts, conferences, sports and theatre."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-brand hover:text-brand-strong">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {error && <Alert>{error}</Alert>}
        <TextField label="Full name" autoComplete="name" required {...bind('name')} />
        <TextField label="Email" type="email" autoComplete="email" required {...bind('email')} />
        <TextField
          label="Password"
          type="password"
          autoComplete="new-password"
          required
          hint={fieldErrors.password ? undefined : 'At least 8 characters.'}
          {...bind('password')}
        />
        <Button type="submit" className="w-full" disabled={submitting}>
          {submitting ? 'Creating account…' : 'Create account'}
        </Button>
      </form>
    </AuthCard>
  );
}
