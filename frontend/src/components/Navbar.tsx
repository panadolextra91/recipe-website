'use client';

import Link from 'next/link';
import { useAuthStore } from '@/store/authStore';
import { useRouter } from 'next/navigation';

export function Navbar() {
  const { user, isAuthenticated, isAdmin, clearAuth } = useAuthStore();
  const router = useRouter();

  const handleLogout = () => {
    clearAuth();
    router.push('/');
  };

  return (
    <nav className="bg-white shadow-lg">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center space-x-8">
            <Link href="/" className="text-xl font-bold text-indigo-600">
              Recipe Website
            </Link>
            <Link href="/recipes" className="text-gray-700 hover:text-indigo-600">
              Recipes
            </Link>
            {isAuthenticated() && (
              <>
                <Link href="/recipes/new" className="text-gray-700 hover:text-indigo-600">
                  Create Recipe
                </Link>
                <Link href="/profile" className="text-gray-700 hover:text-indigo-600">
                  Profile
                </Link>
                <Link href="/health" className="text-gray-700 hover:text-indigo-600">
                  Health Profile
                </Link>
              </>
            )}
            {isAdmin() && (
              <Link href="/admin" className="text-gray-700 hover:text-indigo-600">
                Admin
              </Link>
            )}
          </div>
          <div className="flex items-center space-x-4">
            {isAuthenticated() ? (
              <>
                <span className="text-gray-700">Hello, {user?.username}</span>
                <button
                  onClick={handleLogout}
                  className="bg-red-500 text-white px-4 py-2 rounded hover:bg-red-600"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="text-gray-700 hover:text-indigo-600"
                >
                  Login
                </Link>
                <Link
                  href="/register"
                  className="bg-indigo-600 text-white px-4 py-2 rounded hover:bg-indigo-700"
                >
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}

