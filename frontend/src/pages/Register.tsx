import { useEffect, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthLayout from '../layouts/AuthLayout'
import Input from '../components/Input'
import Button from '../components/Button'
import { useAuthStore } from '../store/auth.store'
import { getApiError } from '../utils/getApiError'
import styles from '../styles/Auth.module.css'
import { preloadDashboard } from '../utils/preloadDashboard'


interface RegisterForm {
  username: string
  displayName: string
  email: string
  password: string
}

type FormErrors = Partial<Record<keyof RegisterForm, string>>

const initialForm: RegisterForm = {
  username: '',
  displayName: '',
  email: '',
  password: '',
}

function validate(form: RegisterForm): FormErrors {
  const errors: FormErrors = {}

  if (!/^[a-z0-9_]{3,20}$/i.test(form.username.trim())) {
    errors.username = 'Use 3–20 letters, numbers or underscores.'
  }
  if (!form.displayName.trim()) {
    errors.displayName = 'Display name is required.'
  }
  if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) {
    errors.email = 'Enter a valid email address.'
  }
  if (form.password.length < 8) {
    errors.password = 'Password must be at least 8 characters.'
  }

  return errors
}

export default function Register() {
  const navigate = useNavigate()
  const register = useAuthStore((s) => s.register)

  const [form, setForm] = useState<RegisterForm>(initialForm)
  const [errors, setErrors] = useState<FormErrors>({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)
    // Load the dashboard in the background so it can slide in smoothly after login
  useEffect(() => {
    void preloadDashboard()
  }, [])


  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
    setErrors((prev) => ({ ...prev, [name]: undefined }))
    setFormError('')
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()

    const found = validate(form)
    setErrors(found)
    if (Object.keys(found).length > 0) return

    setSubmitting(true)
    setFormError('')

    try {
      await register({
        username: form.username,
        displayName: form.displayName,
        email: form.email,
        password: form.password,
      })
      navigate('/dashboard')
    } catch (error) {
      const { message, fieldErrors } = getApiError(error)
      setErrors(fieldErrors as FormErrors)
      setFormError(Object.keys(fieldErrors).length > 0 ? '' : message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Join Orbit and start collaborating."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className={styles.link}>
            Log in
          </Link>
        </>
      }
    >
      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        {formError && (
          <p className={styles.formError} role="alert">
            {formError}
          </p>
        )}
        <Input
          label="Username"
          name="username"
          autoComplete="username"
          value={form.username}
          onChange={handleChange}
          error={errors.username}
        />
        <Input
          label="Display name"
          name="displayName"
          autoComplete="name"
          value={form.displayName}
          onChange={handleChange}
          error={errors.displayName}
        />
        <Input
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          value={form.email}
          onChange={handleChange}
          error={errors.email}
        />
        <Input
          label="Password"
          name="password"
          type="password"
          autoComplete="new-password"
          value={form.password}
          onChange={handleChange}
          error={errors.password}
        />
        <Button type="submit" loading={submitting}>
          Create account
        </Button>
      </form>
    </AuthLayout>
  )
}