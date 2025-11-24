import React, { useState, useEffect } from 'react';
import { 
  getAllApartments, 
  createReservation, 
  updateReservation,
  getClientReservations,
  getClientPayments,
  createReview,
  getApartmentImages,
  createPayment
} from '../services/api';
import ProfilePage from './ProfilePage';
import './ClientDashboard.css';

const ClientDashboard = ({ currentPage, onNavigate }) => {
  const [apartments, setApartments] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchCity, setSearchCity] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [selectedApartment, setSelectedApartment] = useState(null);
  const [showReservationModal, setShowReservationModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [showImageModal, setShowImageModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [reservationDates, setReservationDates] = useState({
    start_date: '',
    end_date: ''
  });
  const [reviewData, setReviewData] = useState({
    rating: 5,
    comment: ''
  });
  const [paymentData, setPaymentData] = useState({
    method: 'card',
    amount: 0
  });
  const [apartmentImages, setApartmentImages] = useState([]);
  const [selectedReservation, setSelectedReservation] = useState(null);
  const [notification, setNotification] = useState({ show: false, message: '', type: 'success' });

  const userProfile = JSON.parse(localStorage.getItem('user')) || {};

  const showNotification = (message, type = 'success') => {
    setNotification({ show: true, message, type });
    setTimeout(() => {
      setNotification({ show: false, message: '', type: 'success' });
    }, 3000);
  };

  useEffect(() => {
    if (currentPage === 'dashboard') {
      loadApartments();
    } else if (currentPage === 'reservations') {
      loadReservations();
    } else if (currentPage === 'payments') {
      loadPayments();
    }
  }, [currentPage]);

  const loadApartments = async () => {
    setLoading(true);
    try {
      const response = await getAllApartments();
      if (response.success) {
        setApartments(response.data || []);
      }
    } catch (error) {
      console.error('Erreur chargement appartements:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadReservations = async () => {
    setLoading(true);
    try {
      const response = await getClientReservations(userProfile.id);
      if (response.success) {
        const reservationsData = response.data || [];
        // Charger les paiements une seule fois
        const paymentsResponse = await getClientPayments(userProfile.id);
        const payments = paymentsResponse.success ? paymentsResponse.data || [] : [];
        
        // Associer les paiements aux réservations
        const reservationsWithPayments = reservationsData.map((reservation) => {
          const payment = payments.find(p => p.reservation_id === reservation.id);
          return { 
            ...reservation, 
            hasPayment: !!payment, 
            payment: payment || null 
          };
        });
        
        setReservations(reservationsWithPayments);
      }
    } catch (error) {
      console.error('Erreur chargement réservations:', error);
      showNotification('Erreur lors du chargement des réservations', 'error');
    } finally {
      setLoading(false);
    }
  };

  const loadPayments = async () => {
    setLoading(true);
    try {
      const response = await getClientPayments(userProfile.id);
      if (response.success) {
        setPayments(response.data || []);
      }
    } catch (error) {
      console.error('Erreur chargement paiements:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadApartmentImages = async (apartmentId) => {
    try {
      const response = await getApartmentImages(apartmentId);
      if (response.success) {
        setApartmentImages(response.data || []);
      }
    } catch (error) {
      console.error('Erreur chargement images:', error);
    }
  };

  const handleSearch = () => {
    loadApartments();
  };

  const handleReserve = (apartment) => {
    setSelectedApartment(apartment);
    setShowReservationModal(true);
  };

  const handleSubmitReservation = async () => {
    if (!reservationDates.start_date || !reservationDates.end_date) {
      showNotification('Veuillez sélectionner les dates de début et de fin', 'error');
      return;
    }

    const startDate = new Date(reservationDates.start_date);
    const endDate = new Date(reservationDates.end_date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (startDate < today) {
      showNotification('La date de début doit être aujourd\'hui ou dans le futur', 'error');
      return;
    }

    if (endDate <= startDate) {
      showNotification('La date de fin doit être après la date de début', 'error');
      return;
    }

    try {
      const response = await createReservation({
        apartment_id: selectedApartment.id,
        start_date: reservationDates.start_date,
        end_date: reservationDates.end_date
      });

      if (response.success) {
        showNotification('Réservation créée avec succès!', 'success');
        setShowReservationModal(false);
        setReservationDates({ start_date: '', end_date: '' });
        loadReservations();
        setTimeout(() => {
          onNavigate('reservations');
        }, 1000);
      } else {
        showNotification(response.message || 'Erreur lors de la réservation', 'error');
      }
    } catch (error) {
      showNotification('Erreur lors de la réservation. Veuillez réessayer.', 'error');
      console.error(error);
    }
  };

  const handlePay = (reservation) => {
    if (!reservation || !reservation.apartment) {
      showNotification('Informations de réservation incomplètes', 'error');
      return;
    }
    
    setSelectedReservation(reservation);
    setSelectedApartment(reservation.apartment);
    setPaymentData({
      method: 'card',
      amount: parseFloat(reservation.total_price) || 0
    });
    setShowPaymentModal(true);
  };

  const handleSubmitPayment = async () => {
    if (!selectedReservation) {
      showNotification('Réservation non trouvée', 'error');
      return;
    }

    if (!paymentData.amount || paymentData.amount <= 0) {
      showNotification('Veuillez saisir un montant valide', 'error');
      return;
    }

    try {
      const response = await createPayment({
        reservation_id: selectedReservation.id,
        amount: paymentData.amount,
        method: paymentData.method,
        status: 'paid'
      });

      if (response.success) {
        showNotification('Paiement effectué avec succès!', 'success');
        setShowPaymentModal(false);
        setSelectedReservation(null);
        
        // Recharger immédiatement les données
        await Promise.all([
          loadPayments(),
          loadReservations()
        ]);
      } else {
        showNotification(response.message || 'Erreur lors du paiement', 'error');
      }
    } catch (error) {
      showNotification('Erreur lors du paiement. Veuillez réessayer.', 'error');
      console.error(error);
    }
  };

  const handleReview = (apartment) => {
    setSelectedApartment(apartment);
    setReviewData({ rating: 5, comment: '' });
    setShowReviewModal(true);
  };

  const handleSubmitReview = async () => {
    if (!reviewData.comment.trim()) {
      showNotification('Veuillez saisir un commentaire', 'error');
      return;
    }

    if (reviewData.comment.trim().length < 10) {
      showNotification('Le commentaire doit contenir au moins 10 caractères', 'error');
      return;
    }

    try {
      const response = await createReview({
        apartment_id: selectedApartment.id,
        rating: reviewData.rating,
        comment: reviewData.comment.trim()
      });

      if (response.success) {
        showNotification('Avis ajouté avec succès!', 'success');
        setShowReviewModal(false);
        setReviewData({ rating: 5, comment: '' });
        loadApartments(); // Recharger pour voir les nouveaux avis
      } else {
        showNotification(response.message || 'Erreur lors de l\'ajout de l\'avis', 'error');
      }
    } catch (error) {
      showNotification('Erreur lors de l\'ajout de l\'avis. Veuillez réessayer.', 'error');
      console.error(error);
    }
  };

  const handleViewImages = async (apartment) => {
    setSelectedApartment(apartment);
    await loadApartmentImages(apartment.id);
    setShowImageModal(true);
    setShowDetailsModal(false); // S'assurer que le modal détails est fermé
  };

  const handleViewDetails = async (apartment) => {
    setSelectedApartment(apartment);
    await loadApartmentImages(apartment.id);
    setShowDetailsModal(true);
    setShowImageModal(false); // S'assurer que le modal images est fermé
  };

  const getImageUrl = (image) => {
    if (image.image_url) {
      if (image.image_url.startsWith('/')) {
        return `http://127.0.0.1:8000${image.image_url}`;
      }
      if (image.image_url.startsWith('http://') || image.image_url.startsWith('https://')) {
        return image.image_url;
      }
      return `http://127.0.0.1:8000/${image.image_url}`;
    }
    return null;
  };

  const getPrimaryImage = (apartment) => {
    // Vérifier d'abord les images chargées avec l'appartement
    if (apartment.images && apartment.images.length > 0) {
      const firstImage = apartment.images[0];
      const imageUrl = getImageUrl(firstImage);
      if (imageUrl) return imageUrl;
    }
    // Vérifier l'image principale de l'appartement
    if (apartment.image) {
      if (apartment.image.startsWith('http://') || apartment.image.startsWith('https://')) {
        return apartment.image;
      }
      if (apartment.image.startsWith('/')) {
        return `http://127.0.0.1:8000${apartment.image}`;
      }
      return `http://127.0.0.1:8000/${apartment.image}`;
    }
    // Image par défaut
    return 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80';
  };

  const filteredApartments = apartments.filter(apt => {
    const matchesSearch = !searchTerm || 
      apt.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      apt.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      apt.address?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCity = !searchCity || 
      apt.city?.toLowerCase().includes(searchCity.toLowerCase());
    const matchesPrice = !maxPrice || 
      parseFloat(apt.price_per_month || 0) <= parseFloat(maxPrice);
    // Afficher tous les appartements, pas seulement les disponibles
    return matchesSearch && matchesCity && matchesPrice;
  });

  // Page Dashboard - Recherche d'appartements
  if (currentPage === 'dashboard') {
    return (
      <div className="client-dashboard">
        {/* Notification Toast */}
        {notification.show && (
          <div className={`toast-notification ${notification.type}`}>
            <span>{notification.message}</span>
            <button onClick={() => setNotification({ show: false, message: '', type: 'success' })}>×</button>
          </div>
        )}
        <div className="search-section">
          <h2>🔍 Rechercher un appartement</h2>
          <div className="search-filters">
            <input
              type="text"
              placeholder="Rechercher par titre ou description..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
            />
            <input
              type="text"
              placeholder="Ville..."
              value={searchCity}
              onChange={(e) => setSearchCity(e.target.value)}
              className="search-input"
            />
            <input
              type="number"
              placeholder="Prix max (€/mois)"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              className="search-input"
            />
            <button onClick={handleSearch} className="search-btn">
              🔍 Rechercher
            </button>
          </div>
        </div>

        {loading ? (
          <div className="loading">Chargement...</div>
        ) : (
          <div className="apartments-grid">
            {filteredApartments.length === 0 ? (
              <div className="no-apartments-found">
                <div className="no-apartments-icon">🏠</div>
                <h3>Aucun appartement trouvé</h3>
                <p>Essayez de modifier vos critères de recherche</p>
              </div>
            ) : (
              filteredApartments.map(apartment => (
                <div key={apartment.id} className="apartment-card">
                  <div className="apartment-image">
                    <img 
                      src={getPrimaryImage(apartment)} 
                      alt={apartment.title}
                      onError={(e) => {
                        e.target.src = 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80';
                      }}
                    />
                    <div className="image-overlay">
                      <button 
                        className="view-images-btn"
                        onClick={() => handleViewImages(apartment)}
                      >
                        <span>📸</span>
                        <span>Voir les images</span>
                      </button>
                    </div>
                    <div className={`status-badge ${apartment.available ? 'available' : 'unavailable'}`}>
                      {apartment.available ? '✓ Disponible' : '✗ Occupé'}
                    </div>
                    {apartment.images && apartment.images.length > 0 && (
                      <div className="image-count-badge">
                        {apartment.images.length} {apartment.images.length === 1 ? 'photo' : 'photos'}
                      </div>
                    )}
                  </div>
                <div className="apartment-info">
                  <div className="apartment-header">
                    <h3>{apartment.title}</h3>
                  </div>
                  
                  <p className="apartment-location">
                    <span className="location-icon">📍</span>
                    <span>{apartment.city || 'Ville non spécifiée'}</span>
                    {apartment.address && <span className="address"> - {apartment.address}</span>}
                  </p>
                  
                  {apartment.description && (
                    <p className="apartment-description" title={apartment.description}>
                      {apartment.description.length > 120 
                        ? apartment.description.substring(0, 120) + '...' 
                        : apartment.description}
                    </p>
                  )}
                  
                  <div className="apartment-details-grid">
                    <div className="detail-item">
                      <span className="detail-icon">🏠</span>
                      <div className="detail-content">
                        <span className="detail-label">Pièces</span>
                        <span className="detail-value">{apartment.rooms || 'N/A'}</span>
                      </div>
                    </div>
                    <div className="detail-item">
                      <span className="detail-icon">📐</span>
                      <div className="detail-content">
                        <span className="detail-label">Surface</span>
                        <span className="detail-value">{apartment.surface || 'N/A'} m²</span>
                      </div>
                    </div>
                    <div className="detail-item">
                      <span className="detail-icon">💰</span>
                      <div className="detail-content">
                        <span className="detail-label">Prix/mois</span>
                        <span className="detail-value price">{parseFloat(apartment.price_per_month || 0).toFixed(2)}€</span>
                      </div>
                    </div>
                    {apartment.price_per_day && parseFloat(apartment.price_per_day) > 0 && (
                      <div className="detail-item">
                        <span className="detail-icon">📅</span>
                        <div className="detail-content">
                          <span className="detail-label">Prix/jour</span>
                          <span className="detail-value">{parseFloat(apartment.price_per_day).toFixed(2)}€</span>
                        </div>
                      </div>
                    )}
                  </div>
                  
                  <div className="apartment-actions">
                    {apartment.available ? (
                      <button 
                        className="btn-reserve"
                        onClick={() => handleReserve(apartment)}
                        title="Réserver cet appartement"
                      >
                        <span>📅</span>
                        <span>Réserver</span>
                      </button>
                    ) : (
                      <button 
                        className="btn-reserve disabled"
                        disabled
                        title="Cet appartement n'est pas disponible"
                      >
                        <span>🔒</span>
                        <span>Indisponible</span>
                      </button>
                    )}
                    <button 
                      className="btn-review"
                      onClick={() => handleReview(apartment)}
                      title="Laisser un avis sur cet appartement"
                    >
                      <span>⭐</span>
                      <span>Avis</span>
                    </button>
                    <button 
                      className="btn-details"
                      onClick={() => handleViewDetails(apartment)}
                      title="Voir tous les détails et informations"
                    >
                      <span>ℹ️</span>
                      <span>Détails</span>
                    </button>
                  </div>
                </div>
              </div>
            ))
            )}
            {filteredApartments.length === 0 && (
              <div className="no-results">
                <p>Aucun appartement trouvé</p>
              </div>
            )}
          </div>
        )}

        {/* Modal Réservation */}
        {showReservationModal && selectedApartment && (
          <div className="modal-overlay" onClick={() => setShowReservationModal(false)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <h3>Réserver: {selectedApartment.title}</h3>
              <div className="modal-form">
                <label>
                  Date de début:
                  <input
                    type="date"
                    value={reservationDates.start_date}
                    onChange={(e) => setReservationDates({
                      ...reservationDates,
                      start_date: e.target.value
                    })}
                    min={new Date().toISOString().split('T')[0]}
                  />
                </label>
                <label>
                  Date de fin:
                  <input
                    type="date"
                    value={reservationDates.end_date}
                    onChange={(e) => setReservationDates({
                      ...reservationDates,
                      end_date: e.target.value
                    })}
                    min={reservationDates.start_date || new Date().toISOString().split('T')[0]}
                  />
                </label>
                <div className="modal-actions">
                  <button onClick={handleSubmitReservation} className="btn-primary">
                    Confirmer la réservation
                  </button>
                  <button onClick={() => setShowReservationModal(false)} className="btn-secondary">
                    Annuler
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Modal Paiement */}
        {showPaymentModal && selectedApartment && selectedReservation && (
          <div className="modal-overlay" onClick={() => setShowPaymentModal(false)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <h3>💳 Effectuer le paiement</h3>
              <div className="payment-summary">
                <div className="summary-item">
                  <span className="summary-label">Appartement:</span>
                  <span className="summary-value">{selectedApartment.title}</span>
                </div>
                <div className="summary-item">
                  <span className="summary-label">Période:</span>
                  <span className="summary-value">
                    {new Date(selectedReservation.start_date).toLocaleDateString()} - {new Date(selectedReservation.end_date).toLocaleDateString()}
                  </span>
                </div>
                <div className="summary-item total">
                  <span className="summary-label">Montant total:</span>
                  <span className="summary-value">{selectedReservation.total_price}€</span>
                </div>
              </div>
              <div className="modal-form">
                <label>
                  Montant à payer (€):
                  <input
                    type="number"
                    value={paymentData.amount}
                    onChange={(e) => setPaymentData({
                      ...paymentData,
                      amount: parseFloat(e.target.value) || 0
                    })}
                    step="0.01"
                    min="0"
                    max={selectedReservation.total_price}
                  />
                  <small>Montant maximum: {selectedReservation.total_price}€</small>
                </label>
                <label>
                  Méthode de paiement:
                  <select
                    value={paymentData.method}
                    onChange={(e) => setPaymentData({
                      ...paymentData,
                      method: e.target.value
                    })}
                  >
                    <option value="card">💳 Carte bancaire</option>
                    <option value="cash">💵 Espèces</option>
                    <option value="transfer">🏦 Virement bancaire</option>
                  </select>
                </label>
                <div className="modal-actions">
                  <button onClick={handleSubmitPayment} className="btn-primary">
                    💳 Confirmer le paiement
                  </button>
                  <button onClick={() => {
                    setShowPaymentModal(false);
                    setSelectedReservation(null);
                  }} className="btn-secondary">
                    Annuler
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Modal Avis */}
        {showReviewModal && selectedApartment && (
          <div className="modal-overlay" onClick={() => setShowReviewModal(false)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <h3>Laisser un avis: {selectedApartment.title}</h3>
              <div className="modal-form">
                <label>
                  Note (1-5):
                  <select
                    value={reviewData.rating}
                    onChange={(e) => setReviewData({
                      ...reviewData,
                      rating: parseInt(e.target.value)
                    })}
                  >
                    <option value={1}>1 ⭐</option>
                    <option value={2}>2 ⭐⭐</option>
                    <option value={3}>3 ⭐⭐⭐</option>
                    <option value={4}>4 ⭐⭐⭐⭐</option>
                    <option value={5}>5 ⭐⭐⭐⭐⭐</option>
                  </select>
                </label>
                <label>
                  Commentaire:
                  <textarea
                    value={reviewData.comment}
                    onChange={(e) => setReviewData({
                      ...reviewData,
                      comment: e.target.value
                    })}
                    rows="5"
                    placeholder="Partagez votre expérience..."
                  />
                </label>
                <div className="modal-actions">
                  <button onClick={handleSubmitReview} className="btn-primary">
                    Publier l'avis
                  </button>
                  <button onClick={() => setShowReviewModal(false)} className="btn-secondary">
                    Annuler
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Modal Images Uniquement */}
        {showImageModal && selectedApartment && (
          <div className="modal-overlay" onClick={() => {
            setShowImageModal(false);
            setSelectedApartment(null);
          }}>
            <div className="modal-content image-modal-only" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header-detailed">
                <h3>📸 Images - {selectedApartment.title}</h3>
                <button 
                  onClick={() => {
                    setShowImageModal(false);
                    setSelectedApartment(null);
                  }} 
                  className="close-modal-btn"
                >
                  ×
                </button>
              </div>
              
              <div className="images-section-full">
                {apartmentImages.length > 0 ? (
                  <div className="images-grid-full">
                    {apartmentImages.map(image => {
                      const imageUrl = getImageUrl(image);
                      return imageUrl ? (
                        <div key={image.id} className="image-item-full">
                          <img src={imageUrl} alt={selectedApartment.title} />
                        </div>
                      ) : null;
                    })}
                  </div>
                ) : (
                  <div className="no-images-full">
                    <div className="no-images-icon">📷</div>
                    <h4>Aucune image disponible</h4>
                    <p>Cet appartement n'a pas encore d'images associées</p>
                  </div>
                )}
              </div>
              
              <div className="modal-actions">
                <button 
                  onClick={() => {
                    setShowImageModal(false);
                    handleViewDetails(selectedApartment);
                  }} 
                  className="btn-primary"
                >
                  ℹ️ Voir tous les détails
                </button>
                <button 
                  onClick={() => {
                    setShowImageModal(false);
                    setSelectedApartment(null);
                  }} 
                  className="btn-secondary"
                >
                  Fermer
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal Détails Complets */}
        {showDetailsModal && selectedApartment && (
          <div className="modal-overlay" onClick={() => {
            setShowDetailsModal(false);
            setSelectedApartment(null);
          }}>
            <div className="modal-content image-modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header-detailed">
                <h3>{selectedApartment.title}</h3>
                <button 
                  onClick={() => {
                    setShowDetailsModal(false);
                    setSelectedApartment(null);
                  }} 
                  className="close-modal-btn"
                >
                  ×
                </button>
              </div>
              
              <div className="apartment-full-details">
                <div className="details-section">
                  <h4>📍 Localisation</h4>
                  <p><strong>Ville:</strong> {selectedApartment.city || 'Non spécifiée'}</p>
                  <p><strong>Adresse:</strong> {selectedApartment.address || 'Non spécifiée'}</p>
                </div>
                
                <div className="details-section">
                  <h4>📋 Caractéristiques</h4>
                  <div className="characteristics-grid">
                    <div className="characteristic-item">
                      <span className="char-icon">🏠</span>
                      <div className="char-content">
                        <span className="char-label">Pièces</span>
                        <span className="char-value">{selectedApartment.rooms || 'N/A'}</span>
                      </div>
                    </div>
                    <div className="characteristic-item">
                      <span className="char-icon">📐</span>
                      <div className="char-content">
                        <span className="char-label">Surface</span>
                        <span className="char-value">{selectedApartment.surface || 'N/A'} m²</span>
                      </div>
                    </div>
                    <div className="characteristic-item">
                      <span className="char-icon">💰</span>
                      <div className="char-content">
                        <span className="char-label">Prix/mois</span>
                        <span className="char-value price">{parseFloat(selectedApartment.price_per_month || 0).toFixed(2)}€</span>
                      </div>
                    </div>
                    {selectedApartment.price_per_day && parseFloat(selectedApartment.price_per_day) > 0 && (
                      <div className="characteristic-item">
                        <span className="char-icon">📅</span>
                        <div className="char-content">
                          <span className="char-label">Prix/jour</span>
                          <span className="char-value">{parseFloat(selectedApartment.price_per_day).toFixed(2)}€</span>
                        </div>
                      </div>
                    )}
                    <div className="characteristic-item">
                      <span className="char-icon">📊</span>
                      <div className="char-content">
                        <span className="char-label">Statut</span>
                        <span className={`char-value ${selectedApartment.available ? 'available' : 'unavailable'}`}>
                          {selectedApartment.available ? '🟢 Disponible' : '🔴 Occupé'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
                
                {selectedApartment.description && (
                  <div className="details-section">
                    <h4>📝 Description Complète</h4>
                    <p className="full-description">{selectedApartment.description}</p>
                  </div>
                )}
              </div>
              
              <div className="images-section">
                <h4>📸 Images ({apartmentImages.length})</h4>
                {apartmentImages.length > 0 ? (
                  <div className="images-grid">
                    {apartmentImages.map(image => {
                      const imageUrl = getImageUrl(image);
                      return imageUrl ? (
                        <div key={image.id} className="image-item">
                          <img src={imageUrl} alt={selectedApartment.title} />
                        </div>
                      ) : null;
                    })}
                  </div>
                ) : (
                  <div className="no-images">
                    <p>📷 Aucune image disponible pour cet appartement</p>
                  </div>
                )}
              </div>
              
              <div className="modal-actions">
                {selectedApartment.available && (
                  <button 
                    onClick={() => {
                      setShowDetailsModal(false);
                      handleReserve(selectedApartment);
                    }} 
                    className="btn-primary"
                  >
                    📅 Réserver cet appartement
                  </button>
                )}
                <button 
                  onClick={() => {
                    setShowDetailsModal(false);
                    setSelectedApartment(null);
                  }} 
                  className="btn-secondary"
                >
                  Fermer
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Page Réservations
  if (currentPage === 'reservations') {
    return (
      <div className="client-dashboard">
        {notification.show && (
          <div className={`toast-notification ${notification.type}`}>
            <span>{notification.message}</span>
            <button onClick={() => setNotification({ show: false, message: '', type: 'success' })}>×</button>
          </div>
        )}
        <h2>📅 Mes Réservations</h2>
        {loading ? (
          <div className="loading">Chargement...</div>
        ) : (
          <div className="reservations-list">
            {reservations.length > 0 ? (
              reservations.map(reservation => (
                <div key={reservation.id} className="reservation-card">
                  <div className="reservation-info">
                    <h3>{reservation.apartment?.title || 'Appartement'}</h3>
                    <p>📍 {reservation.apartment?.city} - {reservation.apartment?.address}</p>
                    <p>📅 Du {new Date(reservation.start_date).toLocaleDateString()} au {new Date(reservation.end_date).toLocaleDateString()}</p>
                    <p>💰 Prix total: {reservation.total_price}€</p>
                    <p>Status: <span className={`status-${reservation.status}`}>
                      {reservation.status === 'pending' && '⏳ En attente'}
                      {reservation.status === 'accepted' && '✅ Acceptée'}
                      {reservation.status === 'rejected' && '❌ Refusée'}
                      {reservation.status === 'cancelled' && '🚫 Annulée'}
                    </span></p>
                  </div>
                  <div className="reservation-actions">
                    {/* Bouton Payer - disponible pour les réservations acceptées ou en attente */}
                    {(reservation.status === 'accepted' || reservation.status === 'pending') && !reservation.hasPayment && (
                      <button 
                        className="btn-pay"
                        onClick={() => handlePay(reservation)}
                        title="Effectuer le paiement pour cette réservation"
                      >
                        💳 Payer maintenant
                      </button>
                    )}
                    {/* Bouton Annuler - seulement pour les réservations en attente */}
                    {reservation.status === 'pending' && (
                      <button 
                        className="btn-cancel"
                        onClick={async () => {
                          if (window.confirm('Êtes-vous sûr de vouloir annuler cette réservation ?')) {
                            try {
                              const response = await updateReservation(reservation.id, { status: 'cancelled' });
                              if (response.success) {
                                showNotification('Réservation annulée avec succès', 'success');
                                loadReservations();
                              } else {
                                showNotification(response.message || 'Erreur lors de l\'annulation', 'error');
                              }
                            } catch (error) {
                              console.error(error);
                              showNotification('Erreur lors de l\'annulation', 'error');
                            }
                          }
                        }}
                        title="Annuler cette réservation"
                      >
                        ❌ Annuler
                      </button>
                    )}
                    {/* Badge Payé */}
                    {reservation.hasPayment && (
                      <div className="payment-status">
                        <span className="payment-badge">✅ Payé</span>
                        {reservation.payment && (
                          <span className="payment-method">
                            ({reservation.payment.method === 'card' && '💳 Carte'}
                            {reservation.payment.method === 'cash' && '💵 Espèces'}
                            {reservation.payment.method === 'transfer' && '🏦 Virement'})
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="no-results">
                <p>Aucune réservation</p>
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  // Page Paiements
  if (currentPage === 'payments') {
    return (
      <div className="client-dashboard">
        {notification.show && (
          <div className={`toast-notification ${notification.type}`}>
            <span>{notification.message}</span>
            <button onClick={() => setNotification({ show: false, message: '', type: 'success' })}>×</button>
          </div>
        )}
        <h2>💰 Mes Paiements</h2>
        {loading ? (
          <div className="loading">Chargement...</div>
        ) : (
          <div className="payments-list">
            {payments.length > 0 ? (
              payments.map(payment => (
                <div key={payment.id} className="payment-card">
                  <div className="payment-info">
                    <h3>Paiement #{payment.id}</h3>
                    <p>Appartement: {payment.reservation?.apartment?.title || 'N/A'}</p>
                    <p>Montant: {payment.amount}€</p>
                    <p>Méthode: {payment.method}</p>
                    <p>Status: <span className={`status-${payment.status}`}>
                      {payment.status === 'paid' && '✅ Payé'}
                      {payment.status === 'pending' && '⏳ En attente'}
                      {payment.status === 'failed' && '❌ Échoué'}
                    </span></p>
                    {payment.created_at && (
                      <p>Date: {new Date(payment.created_at).toLocaleDateString()}</p>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="no-results">
                <p>Aucun paiement</p>
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  // Page Profil
  if (currentPage === 'profile') {
    return (
      <div className="client-dashboard">
        {notification.show && (
          <div className={`toast-notification ${notification.type}`}>
            <span>{notification.message}</span>
            <button onClick={() => setNotification({ show: false, message: '', type: 'success' })}>×</button>
          </div>
        )}
        <ProfilePage 
          onNavigate={onNavigate}
          onProfileUpdate={(updatedUser) => {
            // Mettre à jour le localStorage
            localStorage.setItem('user', JSON.stringify(updatedUser));
            showNotification('Profil mis à jour avec succès', 'success');
          }}
        />
      </div>
    );
  }

  return null;
};

export default ClientDashboard;

