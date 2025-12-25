'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { Recipe, RecipeCategory } from '@/types';
import Link from 'next/link';

export default function RecipesPage() {
  const [filters, setFilters] = useState({
    rating: '',
    category: '',
    ingredients: '',
  });

  const { data: recipes, isLoading } = useQuery<Recipe[]>({
    queryKey: ['recipes', filters],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (filters.rating) params.append('rating', filters.rating);
      if (filters.category) params.append('category', filters.category);
      if (filters.ingredients) params.append('ingredients', filters.ingredients);
      
      const response = await api.get(`/recipes?${params.toString()}`);
      return response.data;
    },
  });

  return (
    <div className="max-w-7xl mx-auto p-8">
      <h1 className="text-4xl font-bold mb-8">Recipes</h1>

      <div className="bg-white p-6 rounded-lg shadow mb-8">
        <h2 className="text-xl font-semibold mb-4">Filters</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium mb-2">Minimum Rating</label>
            <select
              value={filters.rating}
              onChange={(e) => setFilters({ ...filters, rating: e.target.value })}
              className="w-full p-2 border rounded"
            >
              <option value="">All</option>
              <option value="5">5 stars</option>
              <option value="4">4+ stars</option>
              <option value="3">3+ stars</option>
              <option value="2">2+ stars</option>
              <option value="1">1+ stars</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">Category</label>
            <select
              value={filters.category}
              onChange={(e) => setFilters({ ...filters, category: e.target.value })}
              className="w-full p-2 border rounded"
            >
              <option value="">All</option>
              {Object.values(RecipeCategory).map((cat) => (
                <option key={cat} value={cat}>
                  {cat.replace('_', ' ')}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">Ingredients (comma-separated)</label>
            <input
              type="text"
              value={filters.ingredients}
              onChange={(e) => setFilters({ ...filters, ingredients: e.target.value })}
              placeholder="e.g., chicken, rice, garlic"
              className="w-full p-2 border rounded"
            />
          </div>
        </div>
      </div>

      {isLoading ? (
        <div>Loading recipes...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {recipes?.map((recipe) => (
            <Link
              key={recipe.id}
              href={`/recipes/${recipe.id}`}
              className="border rounded-lg p-4 hover:shadow-lg transition-shadow"
            >
              <h3 className="text-xl font-semibold mb-2">{recipe.title}</h3>
              <p className="text-gray-600 mb-2 line-clamp-2">{recipe.description}</p>
              <div className="flex items-center gap-4 text-sm text-gray-500">
                <span>⭐ {recipe.averageRating?.toFixed(1) || 'No rating'}</span>
                <span>⏱️ {recipe.prepTime + recipe.cookTime} min</span>
                <span>🍽️ {recipe.servings} servings</span>
              </div>
              <div className="mt-2">
                <span className="inline-block bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded">
                  {recipe.category}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

