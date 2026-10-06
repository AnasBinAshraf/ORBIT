import { useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import Input from './Input'
import Button from './Button'
import { useCommunityStore } from '../store/community.store'
import { getApiError } from '../utils/getApiError'
import styles from '../styles/components/CreateCommunityForm.module.css'

interface CreateCommunityFormProps {
  onClose: () => void
}

interface FormValues {
  name: string
  description: string
}

type FormErrors = Partial<Record<keyof FormValues, string>>

function validate(values: FormValues): FormErrors {
  const errors: FormErrors = {}
  const name = values.name.trim()

  if (name.length < 3 || name.length > 50) {
    errors.name = 'Name must be between 3 and 50 characters'
  }
  if (values.description.trim().length > 300) {
    errors.description = 'Description must be at most 300 characters'
  }

  return errors
}

export default function CreateCommunityForm({ onClose }: CreateCommunityFormProps) {
  const createCommunity = useCommunityStore((s) => s.createCommunity)

  const [values, setValues] = useState<FormValues>({ name: '', description: '' })
  const [errors, setErrors] = useState<FormErrors>({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    const { name, value } = e.target
    setValues((prev) => ({ ...prev, [name]: value }))
    setErrors((prev) => ({ ...prev, [name]: undefined }))
    setFormError('')
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()

    const found = validate(values)
    setErrors(found)
    if (Object.keys(found).length > 0) return

    setSubmitting(true)
    setFormError('')

    try {
      await createCommunity({
        name: values.name,
        description: values.description,
      })
      onClose()
    } catch (error) {
      const { message, fieldErrors } = getApiError(error)
      setErrors(fieldErrors as FormErrors)
      setFormError(Object.keys(fieldErrors).length > 0 ? '' : message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <h3 className={styles.title}>Create a community</h3>

      {formError && (
        <p className={styles.formError} role="alert">
          {formError}
        </p>
      )}

      <Input
        label="Name"
        name="name"
        value={values.name}
        onChange={handleChange}
        error={errors.name}
        autoFocus
      />
      <Input
        label="Description (optional)"
        name="description"
        value={values.description}
        onChange={handleChange}
        error={errors.description}
      />

      <div className={styles.actions}>
        <Button type="button" variant="ghost" onClick={onClose} disabled={submitting}>
          Cancel
        </Button>
        <Button type="submit" loading={submitting}>
          Create
        </Button>
      </div>
    </form>
  )
}