'use client';

import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { Recipe } from '@/types';
import Link from 'next/link';

export function RecipeList() {
  const { data: recipes, isLoading, error } = useQuery<Recipe[]>({
    queryKey: ['recipes'],
    queryFn: async () => {
      const response = await api.get('/recipes');
      return response.data;
    },
  });

  if (isLoading) return <div>Loading recipes...</div>;
  if (error) return <div>Error loading recipes</div>;

  return (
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
  );
}

