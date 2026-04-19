import { CategoryExplorer } from '@/components/home/category-explorer'
import supabase from '@/lib/supabase'
import type { Category } from '@/types'

export default async function HomePage() {
  const { data, error } = await supabase.from('categories').select('*').order('sort_order')

  if (error) {
    return (
      <main className='mx-auto flex min-h-screen w-full max-w-3xl items-center px-4 py-16 sm:px-6'>
        <div className='w-full rounded-[calc(var(--radius)+0.25rem)] border border-border bg-card/90 p-8 shadow-[0_18px_50px_-32px_rgba(70,82,55,0.34)]'>
          <p className='text-sm font-medium text-muted-foreground'>Failed to load homepage</p>
          <h1 className='mt-3 text-3xl font-semibold text-balance'>Supabase connection is not available.</h1>
          <p className='mt-3 leading-7 text-muted-foreground'>{error.message}</p>
        </div>
      </main>
    )
  }

  return <CategoryExplorer categories={(data ?? []) as Category[]} />
}
