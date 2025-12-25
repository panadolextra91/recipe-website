import Link from 'next/link';
import { RecipeList } from '@/components/RecipeList';

export default function Home() {
  return (
    <main className="min-h-screen p-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-4">Recipe Website</h1>
          <p className="text-lg text-gray-600">
            Discover and share amazing recipes
          </p>
        </div>
        <RecipeList />
      </div>
    </main>
  );
}

