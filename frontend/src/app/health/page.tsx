'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { HealthProfile, RecipeSuggestion } from '@/types';
import { useAuthStore } from '@/store/authStore';
import { useState, useEffect } from 'react';
import Link from 'next/link';

export default function HealthProfilePage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { isAuthenticated } = useAuthStore();
  const [formData, setFormData] = useState({
    heartRate: '',
    bloodSugarLevel: '',
    diseases: '',
    allergies: '',
  });

  if (!isAuthenticated()) {
    router.push('/login');
    return null;
  }

  const { data: profile } = useQuery<HealthProfile>({
    queryKey: ['health-profile'],
    queryFn: async () => {
      const response = await api.get('/health');
      return response.data;
    },
  });

  useEffect(() => {
    if (profile) {
      setFormData({
        heartRate: profile.heartRate?.toString() || '',
        bloodSugarLevel: profile.bloodSugarLevel?.toString() || '',
        diseases: profile.diseases.join(', '),
        allergies: profile.allergies.join(', '),
      });
    }
  }, [profile]);

  const { data: suggestions } = useQuery<RecipeSuggestion>({
    queryKey: ['health-suggestions'],
    queryFn: async () => {
      const response = await api.get('/health/suggestions');
      return response.data;
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: any) => {
      return api.put('/health', {
        heartRate: data.heartRate ? parseInt(data.heartRate) : undefined,
        bloodSugarLevel: data.bloodSugarLevel ? parseFloat(data.bloodSugarLevel) : undefined,
        diseases: data.diseases.split(',').map((d: string) => d.trim()).filter((d: string) => d),
        allergies: data.allergies.split(',').map((a: string) => a.trim()).filter((a: string) => a),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['health-profile'] });
      queryClient.invalidateQueries({ queryKey: ['health-suggestions'] });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateMutation.mutate(formData);
  };

  return (
    <div className="max-w-7xl mx-auto p-8">
      <h1 className="text-4xl font-bold mb-8">Health Profile</h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white rounded-lg shadow-lg p-6">
          <h2 className="text-2xl font-semibold mb-4">Update Health Information</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">Heart Rate (bpm)</label>
              <input
                type="number"
                value={formData.heartRate}
                onChange={(e) => setFormData({ ...formData, heartRate: e.target.value })}
                className="w-full p-2 border rounded"
                placeholder="e.g., 72"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Blood Sugar Level (mg/dL)</label>
              <input
                type="number"
                step="0.1"
                value={formData.bloodSugarLevel}
                onChange={(e) => setFormData({ ...formData, bloodSugarLevel: e.target.value })}
                className="w-full p-2 border rounded"
                placeholder="e.g., 100"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Diseases (comma-separated)</label>
              <input
                type="text"
                value={formData.diseases}
                onChange={(e) => setFormData({ ...formData, diseases: e.target.value })}
                className="w-full p-2 border rounded"
                placeholder="e.g., diabetes, heart disease"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Allergies (comma-separated)</label>
              <input
                type="text"
                value={formData.allergies}
                onChange={(e) => setFormData({ ...formData, allergies: e.target.value })}
                className="w-full p-2 border rounded"
                placeholder="e.g., peanuts, dairy, gluten"
              />
            </div>
            <button
              type="submit"
              disabled={updateMutation.isPending}
              className="w-full bg-indigo-600 text-white px-4 py-2 rounded hover:bg-indigo-700 disabled:opacity-50"
            >
              {updateMutation.isPending ? 'Updating...' : 'Update Profile'}
            </button>
          </form>
        </div>

        <div className="bg-white rounded-lg shadow-lg p-6">
          <h2 className="text-2xl font-semibold mb-4">Recipe Suggestions</h2>
          {suggestions ? (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold mb-2 text-green-600">
                  Recommended ({suggestions.recommended.length})
                </h3>
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {suggestions.recommended.map((recipe) => (
                    <Link
                      key={recipe.id}
                      href={`/recipes/${recipe.id}`}
                      className="block border rounded p-3 hover:bg-gray-50"
                    >
                      <div className="font-semibold">{recipe.title}</div>
                      <div className="text-sm text-gray-600">{recipe.reason}</div>
                    </Link>
                  ))}
                </div>
              </div>
              <div>
                <h3 className="text-lg font-semibold mb-2 text-red-600">
                  Not Recommended ({suggestions.notRecommended.length})
                </h3>
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {suggestions.notRecommended.map((recipe) => (
                    <Link
                      key={recipe.id}
                      href={`/recipes/${recipe.id}`}
                      className="block border rounded p-3 hover:bg-gray-50"
                    >
                      <div className="font-semibold">{recipe.title}</div>
                      <div className="text-sm text-gray-600">{recipe.reason}</div>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <p className="text-gray-600">Update your health profile to get personalized suggestions</p>
          )}
        </div>
      </div>
    </div>
  );
}

