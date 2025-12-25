'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useParams, useRouter } from 'next/navigation';
import api from '@/lib/api';
import { Recipe, Comment, Rating } from '@/types';
import { useAuthStore } from '@/store/authStore';
import { useState } from 'react';

export default function RecipeDetailPage() {
  const params = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { isAuthenticated, user } = useAuthStore();
  const [commentText, setCommentText] = useState('');
  const [rating, setRating] = useState<number | null>(null);

  const { data: recipe, isLoading } = useQuery<Recipe>({
    queryKey: ['recipe', params.id],
    queryFn: async () => {
      const response = await api.get(`/recipes/${params.id}`);
      return response.data;
    },
  });

  const { data: userRating } = useQuery<Rating | null>({
    queryKey: ['rating', params.id],
    queryFn: async () => {
      if (!isAuthenticated()) return null;
      try {
        const response = await api.get(`/ratings/recipe/${params.id}`);
        return response.data;
      } catch {
        return null;
      }
    },
    enabled: isAuthenticated(),
  });

  const rateMutation = useMutation({
    mutationFn: async (stars: number) => {
      return api.post('/ratings', { recipeId: params.id, stars });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recipe', params.id] });
      queryClient.invalidateQueries({ queryKey: ['rating', params.id] });
    },
  });

  const commentMutation = useMutation({
    mutationFn: async (content: string) => {
      return api.post('/comments', { recipeId: params.id, content });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recipe', params.id] });
      setCommentText('');
    },
  });

  if (isLoading) return <div>Loading...</div>;
  if (!recipe) return <div>Recipe not found</div>;

  const handleRate = (stars: number) => {
    if (!isAuthenticated()) {
      router.push('/login');
      return;
    }
    setRating(stars);
    rateMutation.mutate(stars);
  };

  const handleComment = () => {
    if (!isAuthenticated()) {
      router.push('/login');
      return;
    }
    if (commentText.trim()) {
      commentMutation.mutate(commentText);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-8">
      <button
        onClick={() => router.back()}
        className="mb-4 text-indigo-600 hover:text-indigo-800"
      >
        ← Back
      </button>

      <div className="bg-white rounded-lg shadow-lg p-8">
        <h1 className="text-4xl font-bold mb-4">{recipe.title}</h1>
        <div className="flex items-center gap-4 mb-4 text-gray-600">
          <span>By {recipe.author.username}</span>
          <span>•</span>
          <span>⭐ {recipe.averageRating?.toFixed(1) || 'No rating'} ({recipe.totalRatings || 0} ratings)</span>
          <span>•</span>
          <span>⏱️ {recipe.prepTime + recipe.cookTime} min</span>
          <span>•</span>
          <span>🍽️ {recipe.servings} servings</span>
        </div>
        <div className="mb-4">
          <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm">
            {recipe.category}
          </span>
        </div>

        {recipe.imageUrl && (
          <img
            src={recipe.imageUrl}
            alt={recipe.title}
            className="w-full h-96 object-cover rounded-lg mb-6"
          />
        )}

        <div className="mb-6">
          <h2 className="text-2xl font-semibold mb-2">Description</h2>
          <p className="text-gray-700">{recipe.description}</p>
        </div>

        <div className="mb-6">
          <h2 className="text-2xl font-semibold mb-2">Ingredients</h2>
          <ul className="list-disc list-inside space-y-2">
            {recipe.ingredients.map((ri) => (
              <li key={ri.id} className="text-gray-700">
                {ri.quantity && `${ri.quantity} `}
                {ri.ingredient.name}
              </li>
            ))}
          </ul>
        </div>

        <div className="mb-6">
          <h2 className="text-2xl font-semibold mb-2">Instructions</h2>
          <div className="whitespace-pre-line text-gray-700">{recipe.instructions}</div>
        </div>

        {isAuthenticated() && (
          <div className="mb-6 p-4 bg-gray-50 rounded-lg">
            <h3 className="text-lg font-semibold mb-2">Rate this recipe</h3>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  onClick={() => handleRate(star)}
                  className={`text-2xl ${
                    (userRating?.stars || rating || 0) >= star
                      ? 'text-yellow-400'
                      : 'text-gray-300'
                  }`}
                >
                  ⭐
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="mb-6">
          <h2 className="text-2xl font-semibold mb-4">Comments ({recipe.comments?.length || 0})</h2>
          
          {isAuthenticated() && (
            <div className="mb-4">
              <textarea
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Write a comment..."
                className="w-full p-3 border rounded-lg mb-2"
                rows={3}
              />
              <button
                onClick={handleComment}
                disabled={!commentText.trim() || commentMutation.isPending}
                className="bg-indigo-600 text-white px-4 py-2 rounded hover:bg-indigo-700 disabled:opacity-50"
              >
                {commentMutation.isPending ? 'Posting...' : 'Post Comment'}
              </button>
            </div>
          )}

          <div className="space-y-4">
            {recipe.comments?.map((comment) => (
              <div key={comment.id} className="border-b pb-4">
                <div className="flex justify-between items-start mb-2">
                  <span className="font-semibold">{comment.user.username}</span>
                  <span className="text-sm text-gray-500">
                    {new Date(comment.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <p className="text-gray-700">{comment.content}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

