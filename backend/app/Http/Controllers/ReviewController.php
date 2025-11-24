<?php
// app/Http/Controllers/ReviewController.php

namespace App\Http\Controllers;

use App\Models\Review;
use App\Models\Apartment;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class ReviewController extends Controller
{
    public function getOwnerReviews($ownerId)
    {
        try {
            // Récupérer tous les appartements du propriétaire
            $apartments = Apartment::where('owner_id', $ownerId)->pluck('id');
            
            // Récupérer les avis pour ces appartements avec les relations
            $reviews = Review::with(['user:id,name', 'apartment:id,title'])
                ->whereIn('apartment_id', $apartments)
                ->orderBy('created_at', 'desc')
                ->get();
            
            return response()->json([
                'success' => true,
                'data' => $reviews,
                'message' => 'Avis récupérés avec succès'
            ]);
            
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Erreur lors de la récupération des avis: ' . $e->getMessage()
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
                'apartment_id' => 'required|exists:apartments,id',
                'rating' => 'required|integer|min:1|max:5',
                'comment' => 'required|string|max:1000'
            ]);

            // Vérifier si l'utilisateur a déjà laissé un avis pour cet appartement
            $existingReview = Review::where('user_id', $user->id)
                ->where('apartment_id', $validated['apartment_id'])
                ->first();

            if ($existingReview) {
                return response()->json([
                    'success' => false,
                    'message' => 'Vous avez déjà laissé un avis pour cet appartement'
                ], 422);
            }

            $review = Review::create([
                'user_id' => $user->id,
                'apartment_id' => $validated['apartment_id'],
                'rating' => $validated['rating'],
                'comment' => $validated['comment']
            ]);

            $review->load(['user:id,name', 'apartment:id,title']);

            return response()->json([
                'success' => true,
                'message' => 'Avis créé avec succès',
                'data' => $review
            ], 201);

        } catch (ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Erreur de validation',
                'errors' => $e->errors()
            ], 422);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Erreur lors de la création de l\'avis: ' . $e->getMessage()
            ], 500);
        }
    }
}