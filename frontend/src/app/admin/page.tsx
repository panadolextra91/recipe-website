'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { User, Recipe } from '@/types';
import { useAuthStore } from '@/store/authStore';
import { useState } from 'react';

export default function AdminPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { isAdmin } = useAuthStore();
  const [activeTab, setActiveTab] = useState<'users' | 'recipes'>('recipes');

  if (!isAdmin()) {
    router.push('/');
    return null;
  }

  const { data: users } = useQuery<User[]>({
    queryKey: ['admin-users'],
    queryFn: async () => {
      const response = await api.get('/admin/users');
      return response.data;
    },
  });

  const { data: pendingRecipes } = useQuery<Recipe[]>({
    queryKey: ['admin-pending-recipes'],
    queryFn: async () => {
      const response = await api.get('/admin/recipes/pending');
      return response.data;
    },
  });

  const approveMutation = useMutation({
    mutationFn: async (id: string) => {
      return api.patch(`/admin/recipes/${id}/approve`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-pending-recipes'] });
      queryClient.invalidateQueries({ queryKey: ['recipes'] });
    },
  });

  const denyMutation = useMutation({
    mutationFn: async (id: string) => {
      return api.patch(`/admin/recipes/${id}/deny`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-pending-recipes'] });
    },
  });

  const deleteRecipeMutation = useMutation({
    mutationFn: async (id: string) => {
      return api.delete(`/admin/recipes/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-pending-recipes'] });
      queryClient.invalidateQueries({ queryKey: ['recipes'] });
    },
  });

  const deleteUserMutation = useMutation({
    mutationFn: async (id: string) => {
      return api.delete(`/admin/users/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    },
  });

  const banPostingMutation = useMutation({
    mutationFn: async ({ id, banned }: { id: string; banned: boolean }) => {
      return api.patch(`/admin/users/${id}/ban-posting`, { banned });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    },
  });

  const banCommentMutation = useMutation({
    mutationFn: async ({ id, banned }: { id: string; banned: boolean }) => {
      return api.patch(`/admin/users/${id}/ban-comment`, { banned });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    },
  });

  return (
    <div className="max-w-7xl mx-auto p-8">
      <h1 className="text-4xl font-bold mb-8">Admin Dashboard</h1>

      <div className="mb-4 border-b">
        <button
          onClick={() => setActiveTab('recipes')}
          className={`px-4 py-2 ${activeTab === 'recipes' ? 'border-b-2 border-indigo-600' : ''}`}
        >
          Pending Recipes ({pendingRecipes?.length || 0})
        </button>
        <button
          onClick={() => setActiveTab('users')}
          className={`px-4 py-2 ${activeTab === 'users' ? 'border-b-2 border-indigo-600' : ''}`}
        >
          Users ({users?.length || 0})
        </button>
      </div>

      {activeTab === 'recipes' && (
        <div className="space-y-4">
          {pendingRecipes?.map((recipe) => (
            <div key={recipe.id} className="bg-white rounded-lg shadow-lg p-6">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-2xl font-semibold">{recipe.title}</h3>
                  <p className="text-gray-600">By {recipe.author.username}</p>
                </div>
                <span className="bg-yellow-100 text-yellow-800 px-3 py-1 rounded">
                  {recipe.status}
                </span>
              </div>
              <p className="text-gray-700 mb-4">{recipe.description}</p>
              <div className="flex gap-2">
                <button
                  onClick={() => approveMutation.mutate(recipe.id)}
                  disabled={approveMutation.isPending}
                  className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 disabled:opacity-50"
                >
                  Approve
                </button>
                <button
                  onClick={() => denyMutation.mutate(recipe.id)}
                  disabled={denyMutation.isPending}
                  className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700 disabled:opacity-50"
                >
                  Deny
                </button>
                <button
                  onClick={() => deleteRecipeMutation.mutate(recipe.id)}
                  disabled={deleteRecipeMutation.isPending}
                  className="bg-gray-600 text-white px-4 py-2 rounded hover:bg-gray-700 disabled:opacity-50"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
          {pendingRecipes?.length === 0 && (
            <p className="text-gray-600">No pending recipes</p>
          )}
        </div>
      )}

      {activeTab === 'users' && (
        <div className="space-y-4">
          {users?.map((user) => (
            <div key={user.id} className="bg-white rounded-lg shadow-lg p-6">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-xl font-semibold">{user.username}</h3>
                  <p className="text-gray-600">{user.email}</p>
                  <p className="text-sm text-gray-500">Role: {user.role}</p>
                </div>
                <div className="flex gap-2">
                  {user.bannedFromPosting && (
                    <span className="bg-red-100 text-red-800 px-2 py-1 rounded text-xs">
                      Banned from posting
                    </span>
                  )}
                  {user.bannedFromComment && (
                    <span className="bg-red-100 text-red-800 px-2 py-1 rounded text-xs">
                      Banned from commenting
                    </span>
                  )}
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => banPostingMutation.mutate({ id: user.id, banned: !user.bannedFromPosting })}
                  disabled={banPostingMutation.isPending}
                  className={`px-4 py-2 rounded ${
                    user.bannedFromPosting
                      ? 'bg-green-600 text-white hover:bg-green-700'
                      : 'bg-red-600 text-white hover:bg-red-700'
                  } disabled:opacity-50`}
                >
                  {user.bannedFromPosting ? 'Unban Posting' : 'Ban Posting'}
                </button>
                <button
                  onClick={() => banCommentMutation.mutate({ id: user.id, banned: !user.bannedFromComment })}
                  disabled={banCommentMutation.isPending}
                  className={`px-4 py-2 rounded ${
                    user.bannedFromComment
                      ? 'bg-green-600 text-white hover:bg-green-700'
                      : 'bg-red-600 text-white hover:bg-red-700'
                  } disabled:opacity-50`}
                >
                  {user.bannedFromComment ? 'Unban Comment' : 'Ban Comment'}
                </button>
                {user.role !== 'ADMIN' && (
                  <button
                    onClick={() => {
                      if (confirm('Are you sure you want to delete this user?')) {
                        deleteUserMutation.mutate(user.id);
                      }
                    }}
                    disabled={deleteUserMutation.isPending}
                    className="bg-gray-600 text-white px-4 py-2 rounded hover:bg-gray-700 disabled:opacity-50"
                  >
                    Delete User
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

