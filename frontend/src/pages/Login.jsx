import { useState } from 'react'
import { loginUser } from '../services/api'
import '../styles/auth.css'

export default function Login({ role, onLogin, onSwitchToRegister, onBack }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    
    // Validation côté client
    if (!email.trim()) {
      setError('L\'email est requis')
      return
    }

    if (!password) {
      setError('Le mot de passe est requis')
      return
    }

    setLoading(true)

    try {
      console.log('📤 Tentative de connexion:', { email, role })
      
      const response = await loginUser(email, password, role)
      
      console.log('📥 Réponse connexion:', response)
      
      if (response.success) {
        console.log('✅ Connexion réussie!')
        console.log('✅ Token reçu:', response.token)
        console.log('✅ User reçu:', response.user)
        
        // Stocker le token et les données utilisateur
        localStorage.setItem('token', response.token)
        localStorage.setItem('user', JSON.stringify(response.user))
        
        // Vérifier que le stockage a fonctionné
        const storedToken = localStorage.getItem('token')
        const storedUser = localStorage.getItem('user')
        console.log('✅ Token stocké vérifié:', storedToken)
        console.log('✅ User stocké vérifié:', storedUser)
        
        onLogin(response.user)
      } else {
        console.error('❌ Erreur connexion:', response.message)
        setError(response.message || 'Erreur de connexion')
      }
    } catch (err) {
      console.error('💥 Erreur complète connexion:', err)
      setError(err.message || 'Erreur de connexion. Veuillez réessayer.')
    } finally {
      setLoading(false)
    }
  }

  const roleTitle = role === 'owner' ? 'Propriétaire' : role === 'admin' ? 'Administrateur' : 'Locataire'

  return (
    <div className="auth-container">
      <div className="auth-box">
        <button 
          className="back-btn" 
          onClick={onBack}
          type="button"
          disabled={loading}
        >
          ← Retour
        </button>

        <div className="auth-header">
          <h1>Connexion {roleTitle}</h1>
          <p>Accédez à votre compte {roleTitle.toLowerCase()}</p>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              placeholder="votre@email.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value)
                if (error) setError('')
              }}
              required
              disabled={loading}
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Mot de passe</label>
            <input
              id="password"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value)
                if (error) setError('')
              }}
              required
              disabled={loading}
            />
          </div>

          {error && (
            <div className="error-message">
              ⚠️ {error}
            </div>
          )}

          <button
            type="submit"
            className="btn-primary"
            disabled={loading}
          >
            {loading ? (
              <>
                <span className="loading-spinner"></span>
                Connexion en cours...
              </>
            ) : (
              'Se connecter'
            )}
          </button>
        </form>

        <div className="auth-footer">
          <p>
            Pas encore de compte?{' '}
            <button
              onClick={onSwitchToRegister}
              className="link-btn"
              type="button"
              disabled={loading}
            >
              S'inscrire
            </button>
          </p>
        </div>
      </div>
    </div>
  )
}