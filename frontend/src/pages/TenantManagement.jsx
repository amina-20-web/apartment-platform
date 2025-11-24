import React, { useState, useEffect } from 'react';
import { getOwnerTenants, terminateContract } from '../services/api';
import './TenantManagement.css';

const TenantManagement = () => {
  const [tenants, setTenants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedTenant, setSelectedTenant] = useState(null);
  const [notification, setNotification] = useState({ show: false, message: '', type: '' });

  const userProfile = JSON.parse(localStorage.getItem('user')) || {};

  useEffect(() => {
    loadTenants();
  }, []);

  const showNotification = (message, type = 'success') => {
    setNotification({ show: true, message, type });
    setTimeout(() => setNotification({ show: false, message: '', type: '' }), 4000);
  };

  const loadTenants = async () => {
    try {
      if (!userProfile?.id) return;

      const response = await getOwnerTenants(userProfile.id);
      
      if (response.success) {
        setTenants(response.data || []);
      } else {
        setTenants([]);
      }
    } catch (error) {
      console.error('Erreur chargement:', error);
      setTenants([]);
    } finally {
      setLoading(false);
    }
  };

  // Fonction pour contacter un locataire
  const handleContactTenant = (tenant) => {
    const subject = "Information concernant votre location";
    const body = `Bonjour ${tenant.name},\n\nJe vous contacte concernant votre location au ${tenant.apartment_title}.\n\nCordialement,\n${userProfile.name}`;
    const mailtoLink = `mailto:${tenant.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.open(mailtoLink, '_blank');
  };

  // Fonction pour ouvrir la modal de résiliation
  const handleOpenDeleteModal = (tenant) => {
    if (!tenant.reservation_id) {
      showNotification('Impossible de trouver la réservation associée', 'error');
      return;
    }
    setSelectedTenant(tenant);
    setShowDeleteModal(true);
  };

  // Fonction pour résilier un locataire
  const handleDeleteTenant = async () => {
    if (!selectedTenant) return;

    try {
      const response = await terminateContract(selectedTenant.reservation_id);
      
      if (response.success) {
        showNotification('Contrat résilié avec succès !', 'success');
        loadTenants();
      } else {
        showNotification(response.message || 'Échec de la résiliation', 'error');
      }
    } catch (error) {
      showNotification('Erreur lors de la résiliation: ' + error.message, 'error');
    } finally {
      setShowDeleteModal(false);
      setSelectedTenant(null);
    }
  };

  // Filtrer les locataires
  const filteredTenants = tenants.filter(tenant => {
    const matchesSearch = 
      tenant.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      tenant.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      tenant.apartment_title?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || tenant.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  const getStatusBadge = (status) => {
  const statusConfig = {
    active: { label: 'Actif', color: '#10b981', bgColor: '#ecfdf5', icon: '✅' },
    pending: { label: 'En attente', color: '#f59e0b', bgColor: '#fffbeb', icon: '⏳' },
    completed: { label: 'Terminé', color: '#3b82f6', bgColor: '#eff6ff', icon: '📅' },
    cancelled: { label: 'Annulé', color: '#ef4444', bgColor: '#fef2f2', icon: '❌' },
    rejected: { label: 'Refusé', color: '#6b7280', bgColor: '#f3f4f6', icon: '🚫' },
    inactive: { label: 'Inactif', color: '#6b7280', bgColor: '#f3f4f6', icon: '💤' }
  };
  
  const config = statusConfig[status] || statusConfig.inactive;
  
  return (
    <span className="status-badge" style={{
      background: config.bgColor,
      color: config.color,
      padding: '4px 12px',
      borderRadius: '20px',
      fontSize: '12px',
      fontWeight: '600',
      display: 'flex',
      alignItems: 'center',
      gap: '6px'
    }}>
      {config.icon} {config.label}
    </span>
  );
};

  const getPaymentBadge = (paymentStatus) => {
    const config = paymentStatus === 'paid' 
      ? { label: 'Payé', color: '#10b981', bgColor: '#ecfdf5' }
      : { label: 'En attente', color: '#f59e0b', bgColor: '#fffbeb' };
    
    return (
      <span className="payment-badge" style={{
        background: config.bgColor,
        color: config.color,
        padding: '4px 8px',
        borderRadius: '12px',
        fontSize: '11px',
        fontWeight: '600'
      }}>
        {config.label}
      </span>
    );
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'EUR'
    }).format(amount || 0);
  };

  if (loading) {
    return (
      <div className="tenants-loading">
        <div className="loading-spinner"></div>
        <p>Chargement des locataires...</p>
      </div>
    );
  }

  return (
    <div className="tenant-management">
      {/* Notification */}
      {notification.show && (
        <div className={`notification ${notification.type}`}>
          {notification.message}
        </div>
      )}

      {/* Header */}
      <div className="tenants-header">
        <div className="header-content">
          <div className="header-title">
            <h1>Gestion des Locataires</h1>
            <p>Liste complète de vos locataires et leurs informations</p>
          </div>
          <div className="header-actions">
            <button 
              className="btn-refresh"
              onClick={loadTenants}
              title="Actualiser la liste"
            >
              <span className="btn-icon">🔄</span>
              Actualiser
            </button>
          </div>
        </div>
      </div>

      {/* Statistiques */}
      <div className="tenants-stats">
        <div className="stat-card">
          <div className="stat-icon total">👥</div>
          <div className="stat-content">
            <h3>{tenants.length}</h3>
            <p>Total Locataires</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon active">✅</div>
          <div className="stat-content">
            <h3>{tenants.filter(t => t.status === 'active').length}</h3>
            <p>Locataires Actifs</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon pending">⏳</div>
          <div className="stat-content">
            <h3>{tenants.filter(t => t.status === 'pending').length}</h3>
            <p>En Attente</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon revenue">💰</div>
          <div className="stat-content">
            <h3>{tenants.reduce((sum, tenant) => sum + parseFloat(tenant.rent || 0), 0)}dh</h3>
            <p>Revenu Mensuel</p>
          </div>
        </div>
      </div>

      {/* Barre de recherche et filtres */}
      <div className="tenants-controls">
        <div className="search-container">
          <div className="search-bar">
            <span className="search-icon">🔍</span>
            <input
              type="text"
              placeholder="Rechercher un locataire, email ou appartement..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
            />
          </div>
        </div>
        <div className="filters-container">
          <select 
            className="filter-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">Tous les statuts</option>
            <option value="active">Actifs</option>
            <option value="pending">En attente</option>
            <option value="inactive">Inactifs</option>
          </select>
        </div>
      </div>

      {/* Résultats */}
      <div className="results-info">
        <p>
          {filteredTenants.length} locataire(s) trouvé(s) 
          {searchTerm && ` pour "${searchTerm}"`}
          {statusFilter !== 'all' && ` (${statusFilter})`}
        </p>
      </div>

      {/* Tableau des locataires */}
      <div className="tenants-table-container">
        {filteredTenants.length > 0 ? (
          <table className="tenants-table">
            <thead>
              <tr>
                <th>Locataire</th>
                <th>Appartement</th>
                <th>Loyer</th>
                <th>Début</th>
                <th>Fin</th>
                <th>Statut</th>
                <th>Paiement</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredTenants.map(tenant => (
                <tr key={`${tenant.id}-${tenant.reservation_id}`} className="tenant-row">
                  <td className="tenant-info-cell">
                    <div className="tenant-avatar">
                      {tenant.name?.charAt(0).toUpperCase() || 'U'}
                    </div>
                    <div className="tenant-details">
                      <div className="tenant-name">{tenant.name || 'Locataire'}</div>
                      <div className="tenant-contact">
                        <div className="contact-email">{tenant.email || 'Email non disponible'}</div>
                        <div className="contact-phone">{tenant.phone || 'Téléphone non disponible'}</div>
                      </div>
                    </div>
                  </td>
                  <td className="apartment-cell">
                    <div className="apartment-name">{tenant.apartment_title || '-'}</div>
                    <div className="apartment-location">{tenant.city || ''}</div>
                  </td>
                  <td className="rent-cell">
                    <span className="rent-amount">{formatCurrency(tenant.rent)}</span>
                    <span className="rent-period">/mois</span>
                  </td>
                  <td className="date-cell">
                    {formatDate(tenant.start_date)}
                  </td>
                  <td className="date-cell">
                    {formatDate(tenant.end_date)}
                  </td>
                  <td className="status-cell">
                    {getStatusBadge(tenant.status || 'active')}
                  </td>
                  <td className="payment-cell">
                    {getPaymentBadge(tenant.payment_status)}
                  </td>
                  <td className="actions-cell">
                    <div className="table-actions">
                      <button 
                        className="btn-contact-table"
                        onClick={() => handleContactTenant(tenant)}
                        title="Contacter le locataire"
                      >
                        <span className="btn-icon">✉️</span>
                      </button>
                      <button 
                        className="btn-terminate-table"
                        onClick={() => handleOpenDeleteModal(tenant)}
                        title="Résilier le contrat"
                        disabled={!tenant.reservation_id}
                      >
                        <span className="btn-icon">📝</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="no-tenants">
            <div className="no-tenants-icon">👥</div>
            <h3>Aucun locataire trouvé</h3>
            <p>
              {tenants.length === 0 
                ? 'Vous n\'avez aucun locataire dans votre portfolio pour le moment.' 
                : 'Aucun locataire ne correspond à votre recherche.'
              }
            </p>
          </div>
        )}
      </div>

      {/* Modal de confirmation de résiliation */}
      {showDeleteModal && selectedTenant && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3>Résilier le contrat</h3>
              <button 
                className="modal-close"
                onClick={() => setShowDeleteModal(false)}
              >
                ×
              </button>
            </div>
            <div className="modal-content">
              <div className="warning-icon">⚠️</div>
              <p>
                Êtes-vous sûr de vouloir résilier le contrat de <strong>{selectedTenant.name}</strong> ?
              </p>
              <div className="tenant-details-modal">
                <p><strong>Appartement:</strong> {selectedTenant.apartment_title}</p>
                <p><strong>Loyer:</strong> {formatCurrency(selectedTenant.rent)}/mois</p>
                <p><strong>Email:</strong> {selectedTenant.email}</p>
              </div>
              <p className="warning-text">
                Cette action est irréversible et libérera l'appartement.
              </p>
            </div>
            <div className="modal-actions">
              <button 
                className="btn-cancel"
                onClick={() => setShowDeleteModal(false)}
              >
                Annuler
              </button>
              <button 
                className="btn-confirm-delete"
                onClick={handleDeleteTenant}
              >
                Confirmer la résiliation
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TenantManagement;