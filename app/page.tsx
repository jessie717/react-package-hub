import Link from 'next/link'
import supabase from '@/lib/supabase'

export default async function HomePage() {
  const { data: categories, error } = await supabase
    .from('categories')
    .select('*')
    .order('sort_order')

  if (error) {
    return <div style={{ padding: '2rem' }}>连接失败: {error.message}</div>
  }

  return (
    <div style={{ padding: '2rem', fontFamily: 'sans-serif' }}>
      <h1>ReactHub - 分类列表</h1>
      <p>共 {categories.length} 个分类</p>

      <ul style={{ marginTop: '1rem', lineHeight: '2' }}>
        {categories.map((cat) => (
          <li key={cat.id}>
            <Link href={`/categories/${cat.slug}`}>
              {cat.icon} {cat.name}
            </Link>
            {' — '}
            <span style={{ color: '#666' }}>{cat.description}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
