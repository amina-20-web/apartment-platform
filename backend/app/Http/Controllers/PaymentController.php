<?php

namespace App\Http\Controllers;

use App\Models\Payment;
use App\Models\Reservation;
use App\Models\Apartment;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Illuminate\Support\Facades\Log;

class PaymentController extends Controller
{
    public function index()
    {
        try {
            $user = auth()->user();
            
            if (!$user) {
                return response()->json([
                    'success' => false,
                    'message' => 'Utilisateur non authentifié'
                ], 401);
            }

            Log::info('Récupération des paiements pour:', ['user_id' => $user->id, 'role' => $user->role]);

            $payments = [];

            if ($user->isOwner()) {
                // Propriétaire: voir tous les paiements de ses appartements
                $payments = Payment::with(['reservation.apartment.images', 'reservation.user'])
                    ->whereHas('reservation.apartment', function($query) use ($user) {
                        $query->where('owner_id', $user->id);
                    })
                    ->orderBy('created_at', 'desc')
                    ->get();
            } else {
                // Locataire: voir ses propres paiements
                $payments = Payment::with(['reservation.apartment.images', 'reservation.user'])
                    ->whereHas('reservation', function($query) use ($user) {
                        $query->where('user_id', $user->id);
                    })
                    ->orderBy('created_at', 'desc')
                    ->get();
            }

            return response()->json([
                'success' => true,
                'data' => $payments,
                'count' => $payments->count()
            ]);

        } catch (\Exception $e) {
            Log::error('Erreur récupération paiements:', ['error' => $e->getMessage()]);
            return response()->json([
                'success' => false,
                'message' => 'Erreur lors de la récupération des paiements',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    public function getByUser($userId)
    {
        try {
            $user = auth()->user();
            
            if (!$user) {
                return response()->json([
                    'success' => false,
                    'message' => 'Utilisateur non authentifié'
                ], 401);
            }

            Log::info('getByUser appelé:', [
                'auth_user_id' => $user->id,
                'requested_user_id' => $userId,
                'role' => $user->role
            ]);

            // Pour les propriétaires, on leur montre tous les paiements de leurs appartements
            if ($user->isOwner()) {
                $payments = Payment::with(['reservation.apartment.images', 'reservation.user'])
                    ->whereHas('reservation.apartment', function($query) use ($user) {
                        $query->where('owner_id', $user->id);
                    })
                    ->orderBy('created_at', 'desc')
                    ->get();
                    
                return response()->json([
                    'success' => true,
                    'data' => $payments
                ]);
            }
            
            // Pour les locataires, vérification d'accès
            if ($user->id != $userId) {
                return response()->json([
                    'success' => false,
                    'message' => 'Accès non autorisé'
                ], 403);
            }

            $payments = Payment::with(['reservation.apartment.images', 'reservation.user'])
                ->whereHas('reservation', function($query) use ($userId) {
                    $query->where('user_id', $userId);
                })
                ->orderBy('created_at', 'desc')
                ->get();

            return response()->json([
                'success' => true,
                'data' => $payments
            ]);

        } catch (\Exception $e) {
            Log::error('Erreur getByUser:', ['error' => $e->getMessage()]);
            return response()->json([
                'success' => false,
                'message' => 'Erreur lors de la récupération des paiements',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    public function getByOwner($ownerId)
    {
        try {
            $user = auth()->user();
            
            if (!$user) {
                return response()->json([
                    'success' => false,
                    'message' => 'Utilisateur non authentifié'
                ], 401);
            }

            // Vérifier que l'utilisateur est bien le propriétaire
            if ($user->id != $ownerId || !$user->isOwner()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Accès non autorisé'
                ], 403);
            }

            $payments = Payment::with(['reservation.apartment.images', 'reservation.user'])
                ->whereHas('reservation.apartment', function($query) use ($ownerId) {
                    $query->where('owner_id', $ownerId);
                })
                ->orderBy('created_at', 'desc')
                ->get();

            return response()->json([
                'success' => true,
                'data' => $payments
            ]);

        } catch (\Exception $e) {
            Log::error('Erreur getByOwner:', ['error' => $e->getMessage()]);
            return response()->json([
                'success' => false,
                'message' => 'Erreur lors de la récupération des paiements',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    public function show($id)
    {
        try {
            $payment = Payment::with(['reservation.apartment.images', 'reservation.user'])->find($id);

            if (!$payment) {
                return response()->json([
                    'success' => false,
                    'message' => 'Paiement non trouvé'
                ], 404);
            }

            $user = auth()->user();
            if (!$user) {
                return response()->json([
                    'success' => false,
                    'message' => 'Utilisateur non authentifié'
                ], 401);
            }

            // Vérifier les permissions
            if ($user->isTenant() && $payment->reservation->user_id !== $user->id) {
                return response()->json([
                    'success' => false,
                    'message' => 'Accès non autorisé'
                ], 403);
            }

            if ($user->isOwner() && $payment->reservation->apartment->owner_id !== $user->id) {
                return response()->json([
                    'success' => false,
                    'message' => 'Accès non autorisé'
                ], 403);
            }

            return response()->json([
                'success' => true,
                'data' => $payment
            ]);

        } catch (\Exception $e) {
            Log::error('Erreur show payment:', ['error' => $e->getMessage()]);
            return response()->json([
                'success' => false,
                'message' => 'Erreur lors de la récupération du paiement',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    public function store(Request $request)
    {
        try {
            $user = auth()->user();
            if (!$user) {
                return response()->json([
                    'success' => false,
                    'message' => 'Utilisateur non authentifié'
                ], 401);
            }

            $validated = $request->validate([
                'reservation_id' => 'required|exists:reservations,id',
                'amount' => 'required|numeric|min:0',
                'method' => 'required|in:cash,card,transfer',
                'status' => 'sometimes|in:paid,pending,failed'
            ]);

            $reservation = Reservation::with('apartment')->find($validated['reservation_id']);
            
            if (!$reservation) {
                return response()->json([
                    'success' => false,
                    'message' => 'Réservation non trouvée'
                ], 404);
            }

            // Vérifier que l'utilisateur est concerné par cette réservation
            if ($user->role === 'client' && $reservation->user_id !== $user->id) {
                return response()->json([
                    'success' => false,
                    'message' => 'Accès non autorisé'
                ], 403);
            }

            $payment = Payment::create([
                'reservation_id' => $validated['reservation_id'],
                'amount' => $validated['amount'],
                'method' => $validated['method'],
                'status' => $validated['status'] ?? 'pending'
            ]);

            $payment->load(['reservation.apartment.images', 'reservation.user']);

            return response()->json([
                'success' => true,
                'message' => 'Paiement créé avec succès',
                'data' => $payment
            ], 201);

        } catch (ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Erreur de validation',
                'errors' => $e->errors()
            ], 422);
        } catch (\Exception $e) {
            Log::error('Erreur création paiement:', ['error' => $e->getMessage()]);
            return response()->json([
                'success' => false,
                'message' => 'Erreur lors de la création du paiement',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    public function update(Request $request, $id)
    {
        try {
            $payment = Payment::with(['reservation.apartment'])->find($id);
            
            if (!$payment) {
                return response()->json([
                    'success' => false,
                    'message' => 'Paiement non trouvé'
                ], 404);
            }

            $user = auth()->user();
            if (!$user) {
                return response()->json([
                    'success' => false,
                    'message' => 'Utilisateur non authentifié'
                ], 401);
            }

            $validated = $request->validate([
                'amount' => 'sometimes|numeric|min:0',
                'method' => 'sometimes|in:cash,card,transfer',
                'status' => 'sometimes|in:paid,pending,failed'
            ]);

            // Vérifier les permissions
            if ($user->isTenant() && $payment->reservation->user_id !== $user->id) {
                return response()->json([
                    'success' => false,
                    'message' => 'Accès non autorisé'
                ], 403);
            }

            if (isset($validated['status']) && $user->isTenant()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Seul le propriétaire peut modifier le statut'
                ], 403);
            }

            // Mettre à jour la date de paiement si le statut devient "paid"
            if (isset($validated['status']) && $validated['status'] === 'paid') {
                // Le statut 'paid' est déjà défini, pas besoin de paid_at
            }

            $payment->update($validated);
            $payment->load(['reservation.apartment.images', 'reservation.user']);

            return response()->json([
                'success' => true,
                'message' => 'Paiement mis à jour avec succès',
                'data' => $payment
            ]);

        } catch (ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Erreur de validation',
                'errors' => $e->errors()
            ], 422);
        } catch (\Exception $e) {
            Log::error('Erreur mise à jour paiement:', ['error' => $e->getMessage()]);
            return response()->json([
                'success' => false,
                'message' => 'Erreur lors de la mise à jour',
                'error' => $e->getMessage()
            ], 500);
        }
    }
}