import { useRef, useState, type FormEvent } from 'react'
import { ApiError } from '../../api/client'
import { useLanguage } from '../../i18n/LanguageContext'
import type { CreateAgentPayload } from '../../types/agent'
import { FormAlert } from '../auth/FormAlert'
import { FormField } from '../auth/FormField'
import { SubmitButton } from '../auth/SubmitButton'

interface AgentFormProps {
  onSubmit: (payload: CreateAgentPayload) => Promise<void>
}

export function AgentForm({ onSubmit }: AgentFormProps) {
  const { t } = useLanguage()
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [nameError, setNameError] = useState('')
  const [descriptionError, setDescriptionError] = useState('')
  const [formError, setFormError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const submissionPending = useRef(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submissionPending.current) return

    const cleanName = name.trim()
    const cleanDescription = description.trim()
    setNameError('')
    setDescriptionError('')
    setFormError('')

    if (!cleanName) {
      setNameError(t('agents.create.nameRequired'))
      return
    }
    if (cleanName.length > 150) {
      setNameError(t('agents.create.nameTooLong'))
      return
    }
    if (cleanDescription.length > 5000) {
      setDescriptionError(t('agents.create.descriptionTooLong'))
      return
    }

    submissionPending.current = true
    setIsSubmitting(true)
    try {
      await onSubmit({
        name: cleanName,
        description: cleanDescription || null,
      })
    } catch (caught) {
      const error = caught instanceof ApiError
        ? caught
        : new ApiError(t('agents.create.errorFallback'))
      setNameError(error.errors.name?.[0] ?? '')
      setDescriptionError(error.errors.description?.[0] ?? '')
      setFormError(error.message)
    } finally {
      submissionPending.current = false
      setIsSubmitting(false)
    }
  }

  const descriptionErrorId = descriptionError ? 'agent-description-error' : undefined
  const descriptionHintId = !descriptionError ? 'agent-description-hint' : undefined

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <FormAlert message={formError} />
      <FormField
        id="agent-name"
        name="name"
        label={t('agents.create.nameLabel')}
        value={name}
        maxLength={151}
        onChange={(event) => {
          setName(event.target.value)
          if (nameError) setNameError('')
        }}
        error={nameError}
        hint={t('agents.create.nameHint')}
        disabled={isSubmitting}
        autoComplete="off"
        autoFocus
      />
      <div className="form-field">
        <label htmlFor="agent-description">{t('agents.create.descriptionLabel')}</label>
        <div className={`form-field__control form-field__control--textarea${descriptionError ? ' form-field__control--invalid' : ''}`}>
          <textarea
            id="agent-description"
            name="description"
            value={description}
            maxLength={5001}
            rows={6}
            onChange={(event) => {
              setDescription(event.target.value)
              if (descriptionError) setDescriptionError('')
            }}
            disabled={isSubmitting}
            aria-invalid={Boolean(descriptionError)}
            aria-describedby={descriptionErrorId ?? descriptionHintId}
          />
        </div>
        {descriptionError ? (
          <p id={descriptionErrorId} className="form-field__error"><span aria-hidden="true">!</span>{descriptionError}</p>
        ) : (
          <p id={descriptionHintId} className="form-field__hint">{t('agents.create.descriptionHint')}</p>
        )}
      </div>
      <SubmitButton loading={isSubmitting} loadingLabel={t('agents.create.submitting')}>
        {t('agents.create.submit')}
      </SubmitButton>
    </form>
  )
}
