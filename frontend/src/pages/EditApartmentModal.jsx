import React, { useState } from 'react';
import { updateApartment } from '../services/api';

const EditApartmentModal = ({ apartment, onClose, onSuccess }) => {
  const [formData, setFormData] = useState({
    title: apartment.title || '',
    description: apartment.description || '',
    address: apartment.address || '',
    city: apartment.city || '',
    price_per_month: apartment.price_per_month || '',
     price_per_day: apartment.price_per_day || '',
    surface: apartment.surface || '',
    rooms: apartment.rooms || '',
    available: apartment.available === 1
  });
  const [formErrors, setFormErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [notification, setNotification] = useState(null);

  const showNotification = (message, type = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4000);
  };

  // Validation du formulaire
  const validateForm = () => {
    const errors = {};
    
    if (!formData.title.trim()) errors.title = 'Le titre est obligatoire';
    if (!formData.address.trim()) errors.address = 'L\'adresse est obligatoire';
    if (!formData.city.trim()) errors.city = 'La ville est obligatoire';
    if (!formData.price_per_month || formData.price_per_month <= 0) 
      errors.price_per_month = 'Le prix doit être supérieur à 0';
    if (formData.price_per_day && formData.price_per_day <= 0) 
    errors.price_per_day = 'Le prix journalier doit être supérieur à 0';
    if (!formData.surface || formData.surface <= 0) 
      errors.surface = 'La surface doit être supérieure à 0';
    if (!formData.rooms || formData.rooms <= 0) 
      errors.rooms = 'Le nombre de pièces doit être supérieur à 0';
    
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Gestion du formulaire de modification
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) return;

    setLoading(true);
    try {
      const apartmentData = {
        title: formData.title.trim(),
        description: formData.description.trim(),
        address: formData.address.trim(),
        city: formData.city.trim(),
        price_per_month: parseFloat(formData.price_per_month),
         price_per_day: formData.price_per_day ? parseFloat(formData.price_per_day) : null,
        surface: parseInt(formData.surface),
        rooms: parseInt(formData.rooms),
        available: formData.available ? 1 : 0
      };

      const response = await updateApartment(apartment.id, apartmentData);
      
      if (response.success) {
        showNotification('✅ Appartement modifié avec succès !', 'success');
        setTimeout(() => {
          onSuccess();
        }, 1000);
      } else {
        showNotification('❌ ' + (response.message || 'Erreur lors de la modification'), 'error');
      }
    } catch (error) {
      console.error('Erreur modification:', error);
      showNotification('❌ Erreur lors de la modification: ' + error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  // Gestion des changements de formulaire
  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
    
    // Effacer l'erreur quand l'utilisateur commence à taper
    if (formErrors[name]) {
      setFormErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'rgba(0,0,0,0.5)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000
    }}>
      <div style={{
        background: 'white',
        padding: '30px',
        borderRadius: '12px',
        width: '90%',
        maxWidth: '500px',
        maxHeight: '90vh',
        overflow: 'auto'
      }}>
        <h2 style={{ marginBottom: '20px', color: '#1a1a1a' }}>
          ✏️ Modifier l'appartement
        </h2>
        
        <form onSubmit={handleSubmit}>
          <div style={{ display: 'grid', gap: '16px', marginBottom: '24px' }}>
            {/* Titre */}
            <div>
              <label style={{ display: 'block', marginBottom: '4px', fontWeight: '500' }}>
                Titre *
              </label>
              <input
                type="text"
                name="title"
                value={formData.title}
                onChange={handleInputChange}
                required
                disabled={loading}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  border: `1px solid ${formErrors.title ? '#ef4444' : '#e5e7eb'}`,
                  borderRadius: '8px',
                  fontSize: '14px'
                }}
              />
              {formErrors.title && (
                <div style={{ color: '#ef4444', fontSize: '12px', marginTop: '4px' }}>
                  {formErrors.title}
                </div>
              )}
            </div>

            {/* Description */}
            <div>
              <label style={{ display: 'block', marginBottom: '4px', fontWeight: '500' }}>
                Description
              </label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                rows="3"
                disabled={loading}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px',
                  fontSize: '14px',
                  resize: 'vertical'
                }}
              />
            </div>

            {/* Adresse */}
            <div>
              <label style={{ display: 'block', marginBottom: '4px', fontWeight: '500' }}>
                Adresse *
              </label>
              <input
                type="text"
                name="address"
                value={formData.address}
                onChange={handleInputChange}
                required
                disabled={loading}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  border: `1px solid ${formErrors.address ? '#ef4444' : '#e5e7eb'}`,
                  borderRadius: '8px',
                  fontSize: '14px'
                }}
              />
              {formErrors.address && (
                <div style={{ color: '#ef4444', fontSize: '12px', marginTop: '4px' }}>
                  {formErrors.address}
                </div>
              )}
            </div>

            {/* Ville */}
            <div>
              <label style={{ display: 'block', marginBottom: '4px', fontWeight: '500' }}>
                Ville *
              </label>
              <input
                type="text"
                name="city"
                value={formData.city}
                onChange={handleInputChange}
                required
                disabled={loading}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  border: `1px solid ${formErrors.city ? '#ef4444' : '#e5e7eb'}`,
                  borderRadius: '8px',
                  fontSize: '14px'
                }}
              />
              {formErrors.city && (
                <div style={{ color: '#ef4444', fontSize: '12px', marginTop: '4px' }}>
                  {formErrors.city}
                </div>
              )}
            </div>

            {/* Prix et Surface */}
            {/* Prix et Surface */}
<div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
  <div>
    <label style={{ display: 'block', marginBottom: '4px', fontWeight: '500' }}>
      Prix/mois (€) *
    </label>
    <input
      type="number"
      name="price_per_month"
      value={formData.price_per_month}
      onChange={handleInputChange}
      required
      min="0"
      step="0.01"
      disabled={loading}
      style={{
        width: '100%',
        padding: '10px 12px',
        border: `1px solid ${formErrors.price_per_month ? '#ef4444' : '#e5e7eb'}`,
        borderRadius: '8px',
        fontSize: '14px'
      }}
    />
    {formErrors.price_per_month && (
      <div style={{ color: '#ef4444', fontSize: '12px', marginTop: '4px' }}>
        {formErrors.price_per_month}
      </div>
    )}
  </div>

  {/* AJOUTEZ CE CHAMP POUR PRICE_PER_DAY */}
  <div>
    <label style={{ display: 'block', marginBottom: '4px', fontWeight: '500' }}>
      Prix/jour (€)
    </label>
    <input
      type="number"
      name="price_per_day"
      value={formData.price_per_day}
      onChange={handleInputChange}
      min="0"
      step="0.01"
      disabled={loading}
      style={{
        width: '100%',
        padding: '10px 12px',
        border: `1px solid ${formErrors.price_per_day ? '#ef4444' : '#e5e7eb'}`,
        borderRadius: '8px',
        fontSize: '14px'
      }}
      placeholder="Optionnel"
    />
    {formErrors.price_per_day && (
      <div style={{ color: '#ef4444', fontSize: '12px', marginTop: '4px' }}>
        {formErrors.price_per_day}
      </div>
    )}
    <div style={{ fontSize: '11px', color: '#6b7280', marginTop: '4px', fontStyle: 'italic' }}>
      Optionnel - Calcul automatique si vide
    </div>
  </div>
</div>

{/* Surface et Pièces - Déplacez cette section après les prix */}
<div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
  <div>
    <label style={{ display: 'block', marginBottom: '4px', fontWeight: '500' }}>
      Surface (m²) *
    </label>
    <input
      type="number"
      name="surface"
      value={formData.surface}
      onChange={handleInputChange}
      required
      min="0"
      disabled={loading}
      style={{
        width: '100%',
        padding: '10px 12px',
        border: `1px solid ${formErrors.surface ? '#ef4444' : '#e5e7eb'}`,
        borderRadius: '8px',
        fontSize: '14px'
      }}
    />
    {formErrors.surface && (
      <div style={{ color: '#ef4444', fontSize: '12px', marginTop: '4px' }}>
        {formErrors.surface}
      </div>
    )}
  </div>

  <div>
    <label style={{ display: 'block', marginBottom: '4px', fontWeight: '500' }}>
      Nombre de pièces *
    </label>
    <input
      type="number"
      name="rooms"
      value={formData.rooms}
      onChange={handleInputChange}
      required
      min="1"
      disabled={loading}
      style={{
        width: '100%',
        padding: '10px 12px',
        border: `1px solid ${formErrors.rooms ? '#ef4444' : '#e5e7eb'}`,
        borderRadius: '8px',
        fontSize: '14px'
      }}
    />
    {formErrors.rooms && (
      <div style={{ color: '#ef4444', fontSize: '12px', marginTop: '4px' }}>
        {formErrors.rooms}
      </div>
    )}
  </div>
</div>


            {/* Disponibilité */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <input
                type="checkbox"
                name="available"
                checked={formData.available}
                onChange={handleInputChange}
                disabled={loading}
                style={{ width: '16px', height: '16px' }}
              />
              <label style={{ fontWeight: '500' }}>
                Disponible immédiatement
              </label>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              style={{
                padding: '10px 20px',
                background: '#6b7280',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                cursor: loading ? 'not-allowed' : 'pointer',
                fontWeight: '500',
                opacity: loading ? 0.6 : 1
              }}
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={loading}
              style={{
                padding: '10px 20px',
                background: '#4f46e5',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                cursor: loading ? 'not-allowed' : 'pointer',
                fontWeight: '500',
                opacity: loading ? 0.6 : 1
              }}
            >
              {loading ? 'Modification...' : '💾 Enregistrer'}
            </button>
          </div>
        </form>
      </div>

      {/* Notification intégrée */}
      {notification && (
        <div style={{
          position: 'fixed',
          top: '20px',
          right: '20px',
          background: notification.type === 'success' 
            ? 'linear-gradient(135deg, #10b981 0%, #059669 100%)' 
            : 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
          color: 'white',
          padding: '16px 20px',
          borderRadius: '12px',
          boxShadow: '0 10px 25px rgba(0, 0, 0, 0.2)',
          border: notification.type === 'success' ? '1px solid #047857' : '1px solid #b91c1c',
          zIndex: 1001,
          minWidth: '300px',
          animation: 'slideIn 0.3s ease-out',
          display: 'flex',
          alignItems: 'center',
          gap: '12px'
        }}>
          <div style={{ fontSize: '20px' }}>
            {notification.type === 'success' ? '✅' : '❌'}
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: '600', fontSize: '14px' }}>
              {notification.type === 'success' ? 'Succès' : 'Erreur'}
            </div>
            <div style={{ fontSize: '13px' }}>{notification.message}</div>
          </div>
          <button
            onClick={() => setNotification(null)}
            style={{
              background: 'none',
              border: 'none',
              color: 'white',
              fontSize: '18px',
              cursor: 'pointer',
              padding: '0',
              width: '24px',
              height: '24px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: '4px'
            }}
          >
            ×
          </button>

          <style>
            {`
              @keyframes slideIn {
                from {
                  transform: translateX(100%);
                  opacity: 0;
                }
                to {
                  transform: translateX(0);
                  opacity: 1;
                }
              }
            `}
          </style>
        </div>
      )}
    </div>
  );
};

export default EditApartmentModal;