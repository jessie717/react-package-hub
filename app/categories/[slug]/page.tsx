import { notFound } from 'next/navigation'

import supabase from '@/lib/supabase'

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params

  // 查询分类
  const { data: category, error } = await supabase
    .from('categories')
    .select('*')
    .eq('slug', slug)
    .single()

  if (error || !category) {
    console.error('Category error:', error)
    notFound()
  }

  return (
    <div style={{ padding: '2rem', fontFamily: 'monospace' }}>
      <h1>
        {category.icon} {category.name}
      </h1>
      <p>{category.description}</p>
      <pre
        style={{ background: '#f5f5f5', padding: '1rem', marginTop: '1rem' }}>
        {JSON.stringify(category, null, 2)}
      </pre>
    </div>
  )
}
