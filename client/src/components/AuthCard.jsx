import { cn } from '../../lib/cn'

/**
 * Shared auth card component used across login, register, and forgot-password screens.
 * Accepts props from the useAuthForm hook to render the appropriate form.
 *
 * Props:
 *   flow: 'login' | 'register' | 'forgotPassword' — determines which form to show
 *   formData: object with current field values
 *   errors: object with validation errors
 *   isSubmitting: boolean loading state
 *   handleInputChange: (e) => void — field change handler
 *   handleSubmit: (e) => void — form submit handler
 *   onClose: () => void — close callback
 *   resetForm: () => void — reset handler
 *   showFooter: boolean — whether to show footer links (login/register toggle)
 *
 * Slot content determines the actual form fields; the component handles
 * layout, styling, and submit button state.
 */
function AuthCard({ flow, formData, errors, isSubmitting, handleInputChange, handleSubmit, onClose, resetForm, showFooter = true }) {
  return (
    <div
      style={{
        maxWidth: '420px',
        width: '100%',
        backgroundColor: '#ffffff',
        border: '1px solid var(--color-border)',
        borderRadius: '16px',
        padding: '40px 32px',
        boxShadow: '0 20px 64px rgba(13,32,49,0.1)',
        margin: 'auto',
      }}
    >
      <h2
        style={{
          fontFamily: 'var(--font-serif)',
          fontSize: '1.75rem',
          fontWeight: 600,
          color: '#0d2031',
          textAlign: 'center',
          marginBottom: '24px',
          letterSpacing: '0.02em',
        }}
      >
        {flow === 'login' ? 'Sign In' : flow === 'register' ? 'Create Account' : 'Forgot Password?'}
      </h2>

      {onClose && (
        <button
          onClick={onClose}
          style={{
            position: 'absolute',
            right: '24px',
            top: '20px',
            background: 'none',
            border: 'none',
            color: '#8c92a0',
            fontSize: '1.5rem',
            cursor: 'pointer',
            width: '32px',
            height: '32px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
          aria-label="Close modal"
        >
          ✕
        </button>
      )}

      <form
        onSubmit={handleSubmit}
        style={{ width: '100%' }}
      >
        {/* Form fields - subclasses decide what to render */}
        <div
          style={{
            marginBottom: '20px',
            width: '100%',
          }}
        >
          {/* Email field - shown in login/register/forgotPassword */}
          {flow !== 'forgotPassword' || (
            <div style={{ marginBottom: '20px' }}>
              <label
                style={{
                  display: 'block',
                  fontSize: '0.875rem',
                  fontWeight: 500,
                  color: '#0d2031',
                  marginBottom: '8px',
                }}
              >
                Name
              </label>
              <input
                type="text"
                name="name"
                value={formData.name || ''}
                onChange={handleInputChange}
                placeholder="Your name"
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  border: '1px solid var(--color-border)',
                  borderRadius: '8px',
                  fontFamily: 'var(--font-sans)',
                  fontSize: '0.875rem',
                  color: '#0d2031',
                  outline: 'none',
                  boxSizing: 'border-box',
                }}
                required
              />
            </div>
          )}

          {flow === 'forgotPassword' ? (
            <div style={{ marginBottom: '20px' }}>
              <label
                style={{
                  display: 'block',
                  fontSize: '0.875rem',
                  fontWeight: 500,
                  color: '#0d2031',
                  marginBottom: '8px',
                }}
              >
                Email
              </label>
              <input
                type="email"
                name="email"
                value={formData.email || ''}
                onChange={handleInputChange}
                placeholder="you@example.com"
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  border: '1px solid var(--color-border)',
                  borderRadius: '8px',
                  fontFamily: 'var(--font-sans)',
                  fontSize: '0.875rem',
                  color: '#0d2031',
                  outline: 'none',
                  boxSizing: 'border-box',
                }}
                required
              />
            </div>
          ) : flow === 'register' ? (
            <>
              <div style={{ marginBottom: '20px' }}>
                <label
                  style={{
                    display: 'block',
                    fontSize: '0.875rem',
                    fontWeight: 500,
                    color: '#0d2031',
                    marginBottom: '8px',
                  }}
                >
                  Email
                </label>
                <input
                  type="email"
                  name="email"
                  value={formData.email || ''}
                  onChange={handleInputChange}
                  placeholder="you@example.com"
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    border: '1px solid var(--color-border)',
                    borderRadius: '8px',
                    fontFamily: 'var(--font-sans)',
                    fontSize: '0.875rem',
                    color: '#0d2031',
                    outline: 'none',
                    boxSizing: 'border-box',
                  }}
                  required
                />
              </div>

              <div style={{ marginBottom: '20px' }}>
                <label
                  style={{
                    display: 'block',
                    fontSize: '0.875rem',
                    fontWeight: 500,
                    color: '#0d2031',
                    marginBottom: '8px',
                  }}
                >
                  Phone
                </label>
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone || ''}
                  onChange={handleInputChange}
                  placeholder="+977-98xxxxxxxx"
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    border: '1px solid var(--color-border)',
                    borderRadius: '8px',
                    fontFamily: 'var(--font-sans)',
                    fontSize: '0.875rem',
                    color: '#0d2031',
                    outline: 'none',
                    boxSizing: 'border-box',
                  }}
                  required
                />
              </div>

              <div style={{ marginBottom: '20px' }}>
                <label
                  style={{
                    display: 'block',
                    fontSize: '0.875rem',
                    fontWeight: 500,
                    color: '#0d2031',
                    marginBottom: '8px',
                  }}
                >
                  Marketing Opt-in
                </label>
                <div style={{ display: 'flex', gap: '12px' }}>
                  <label
                    style={{
                      flex: 1,
                      padding: '10px 14px',
                      border: '1px solid var(--color-border)',
                      borderRadius: '8px',
                      fontFamily: 'var(--font-sans)',
                      fontSize: '0.875rem',
                      color: '#0d2031',
                      cursor: 'pointer',
                      userSelect: 'none',
                      borderWidth: isSubmitting ? 2 : 1,
                      borderStyle: isSubmitting ? 'solid' : 'dashed',
                      backgroundColor: isSubmitting ? '#e2e8f0' : 'transparent',
                    }}
                    onClick={() => {
                      resetForm()
                      setFlow('login')
                    }}
                  >
                    Skip
                  </label>
                  <label
                    style={{
                      flex: 1,
                      padding: '10px 14px',
                      border: '1px solid var(--color-primary)',
                      borderRadius: '8px',
                      fontFamily: 'var(--font-sans)',
                      fontSize: '0.875rem',
                      color: '#ffffff',
                      cursor: 'pointer',
                      userSelect: 'none',
                      backgroundColor: '#0d2031',
                      borderWidth: isSubmitting ? 2 : 1,
                      borderStyle: isSubmitting ? 'solid' : 'dashed',
                    }}
                  >
                    Opt In
                  </label>
                </div>
              </div>
            </>
          ) : null}

          {flow === 'register' || flow === 'login' ? (
            <div style={{ marginBottom: '20px' }}>
              <label
                style={{
                  display: 'block',
                  fontSize: '0.875rem',
                  fontWeight: 500,
                  color: '#0d2031',
                  marginBottom: '8px',
                }}
              >
                Password
              </label>
              <input
                type="password"
                name="password"
                value={formData.password || ''}
                onChange={handleInputChange}
                placeholder="••••••••"
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  border: '1px solid var(--color-border)',
                  borderRadius: '8px',
                  fontFamily: 'var(--font-sans)',
                  fontSize: '0.875rem',
                  color: '#0d2031',
                  outline: 'none',
                  boxSizing: 'border-box',
                }}
                minLength={6}
                required
              />
              {errors.password && (
                <p
                  style={{
                    fontSize: '0.75rem',
                    color: '#dc2626',
                    marginTop: '4px',
                  }}
                >
                  {errors.password}
                </p>
              )}
            </div>
          ) : null}

          {errors.general && (
            <p
              style={{
                fontSize: '0.875rem',
                color: '#dc2626',
                marginBottom: '16px',
                textAlign: 'center',
              }}
            >
              {errors.general}
            </p>
          )}

          <button
            type="submit"
            style={{
              width: '100%',
              marginTop: '24px',
              padding: '12px 24px',
              border: 'none',
              borderRadius: '8px',
              fontFamily: 'var(--font-sans)',
              fontSize: '0.875rem',
              fontWeight: 600,
              letterSpacing: '0.04em',
              color: '#f4f0eb',
              backgroundColor: '#0d2031',
              cursor: isSubmitting ? 'not-allowed' : 'pointer',
              opacity: isSubmitting ? 0.5 : 1,
              transition: 'opacity 0.2s ease',
            }}
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Signing in…' : flow === 'login' ? 'Sign In' : flow === 'register' ? 'Create Account' : 'Send Magic Link'}
          </button>
        </div>

        {showFooter && flow !== 'forgotPassword' && (
          <div
            style={{
              marginTop: '24px',
              paddingTop: '20px',
              borderTop: '1px solid var(--color-border)',
              display: 'flex',
              justifyContent: 'center',
              gap: '12px',
            }}
          >
            <button
              onClick={() => setFlow(flow === 'login' ? 'register' : 'login')}
              style={{
                fontSize: '0.75rem',
                color: '#0d2031',
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                textDecoration: 'underline',
                fontWeight: 500,
              }}
            >
              {flow === 'login' ? 'Create an account' : 'Sign in instead'}
            </button>
          </div>
        )}
      </form>
    </div>
  )
}

export default AuthCard