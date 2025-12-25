'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { Recipe, Comment } from '@/types';
import { useAuthStore } from '@/store/authStore';
import { useState } from 'react';
import Link from 'next/link';

export default function ProfilePage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, isAuthenticated } = useAuthStore();
  const [username, setUsername] = useState(user?.username || '');

  if (!isAuthenticated()) {
    router.push('/login');
    return null;
  }

  const { data: recipes } = useQuery<Recipe[]>({
    queryKey: ['user-recipes'],
    queryFn: async () => {
      const response = await api.get('/user/recipes');
      return response.data;
    },
  });

  const { data: comments } = useQuery<Comment[]>({
    queryKey: ['user-comments'],
    queryFn: async () => {
      const response = await api.get('/user/comments');
      return response.data;
    },
  });

  const updateProfileMutation = useMutation({
    mutationFn: async (newUsername: string) => {
      return api.put('/user/profile', { username: newUsername });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['auth'] });
    },
  });

  const handleUpdateProfile = () => {
    if (username.trim()) {
      updateProfileMutation.mutate(username);
    }
  };

  return (
    <div className="max-w-7xl mx-auto p-8">
      <h1 className="text-4xl font-bold mb-8">My Profile</h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="md:col-span-1">
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-2xl font-semibold mb-4">Profile Information</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Email</label>
                <input
                  type="email"
                  value={user?.email || ''}
                  disabled
                  className="w-full p-2 border rounded bg-gray-100"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Username</label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full p-2 border rounded"
                />
              </div>
              <button
                onClick={handleUpdateProfile}
                disabled={updateProfileMutation.isPending}
                className="w-full bg-indigo-600 text-white px-4 py-2 rounded hover:bg-indigo-700 disabled:opacity-50"
              >
                {updateProfileMutation.isPending ? 'Updating...' : 'Update Profile'}
              </button>
            </div>
          </div>
        </div>

        <div className="md:col-span-2 space-y-8">
          <div>
            <h2 className="text-2xl font-semibold mb-4">My Recipes ({recipes?.length || 0})</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {recipes?.map((recipe) => (
                <Link
                  key={recipe.id}
                  href={`/recipes/${recipe.id}`}
                  className="border rounded-lg p-4 hover:shadow-lg transition-shadow"
                >
                  <h3 className="text-lg font-semibold mb-2">{recipe.title}</h3>
                  <p className="text-gray-600 text-sm mb-2 line-clamp-2">{recipe.description}</p>
                  <div className="flex items-center gap-2 text-xs text-gray-500">
                    <span className={`px-2 py-1 rounded ${
                      recipe.status === 'APPROVED' ? 'bg-green-100 text-green-800' :
                      recipe.status === 'PENDING' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-red-100 text-red-800'
                    }`}>
                      {recipe.status}
                    </span>
                    <span>⭐ {recipe.averageRating?.toFixed(1) || 'No rating'}</span>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          <div>
            <h2 className="text-2xl font-semibold mb-4">My Comments ({comments?.length || 0})</h2>
            <div className="space-y-4">
              {comments?.map((comment) => (
                <div key={comment.id} className="border rounded-lg p-4">
                  <div className="flex justify-between items-start mb-2">
                    <Link
                      href={`/recipes/${comment.recipeId}`}
                      className="font-semibold text-indigo-600 hover:text-indigo-800"
                    >
                      {comment.recipe?.title || 'Recipe'}
                    </Link>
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
    </div>
  );
}

