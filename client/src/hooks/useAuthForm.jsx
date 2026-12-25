import { useState } from 'react'
import { api } from '../api/apiConfig'
import { getCsrfToken } from '../api/axiosInstance'

/**
 * Hook for handling auth form state and submission.
 * Manages form data, validation, loading state, and API calls
 * for login, register, and forgot password flows.
 *
 * Usage:
 *   const { formState, handleInputChange, handleSubmit, isSubmitting } = useAuthForm('login')
 *   <AuthCard {...formState} onSubmit={handleSubmit} />
 */
export function useAuthForm(initialFlow = 'login') {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    marketingOptIn: false,
  })

  const [errors, setErrors] = useState({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [flow, setFlow] = useState(initialFlow)

  // Set field value
  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  // Validate form based on flow
  const validate = () => {
    const newErrors = {}

    if (flow === 'login' || flow === 'register') {
      if (!formData.email) newErrors.email = 'Email is required'
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email))
        newErrors.email = 'Valid email required'

      if (!formData.password) newErrors.password = 'Password is required'
      else if (formData.password.length < 6)
        newErrors.password = 'Password must be at least 6 characters'
    }

    if (flow === 'register') {
      if (!formData.name) newErrors.name = 'Name is required'
      if (!formData.phone) newErrors.phone = 'Phone is required'
      if (formData.marketingOptIn === undefined)
        newErrors.marketingOptIn = 'Marketing opt-in required'
    }

    if (flow === 'forgotPassword') {
      if (!formData.email) newErrors.email = 'Email is required'
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email))
        newErrors.email = 'Valid email required'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validate()) return

    setIsSubmitting(true)
    setErrors({})

    try {
      let response

      if (flow === 'login') {
        response = await api.post('/auth/login', {
          email: formData.email,
          password: formData.password,
        })
      } else if (flow === 'register') {
        response = await api.post('/auth/register', {
          name: formData.name,
          email: formData.email,
          password: formData.password,
          phone: formData.phone,
          marketingOptIn: formData.marketingOptIn,
        })
      } else if (flow === 'forgotPassword') {
        response = await api.post('/auth/password/forgot', {
          email: formData.email,
        })
      }

      return { success: true, data: response.data }
    } catch (err) {
      const message =
        err.response?.data?.message ||
        err.message ||
        'Something went wrong. Please try again.'
      setErrors({ general: message })
      return { success: false, message }
    } finally {
      setIsSubmitting(false)
    }
  }

  // Reset form
  const resetForm = () => {
    setFormData({
      name: '',
      email: '',
      password: '',
      phone: '',
      marketingOptIn: false,
    })
    setErrors({})
  }

  return {
    formData,
    errors,
    isSubmitting,
    flow,
    setFlow,
    handleInputChange,
    handleSubmit,
    resetForm,
  }
}