export interface Package {
  id: string
  name: string
  description: string | null
  version: string | null
  license: string | null
  homepage: string | null
  npm_url: string
  repo_url: string | null
  weekly_downloads: number
  stars: number
  last_publish: string | null
  health_score: number
  is_deprecated: boolean
  is_recommended: boolean
  tags: string[]
  created_at: string
  updated_at: string
}

export interface Category {
  id: string
  name: string
  slug: string
  description: string | null
  icon: string | null
  sort_order: number
  github_stars: number | null
  npm_downloads: number | null
  is_official_maintained: boolean | null
}

export interface Stack {
  id: string
  name: string
  slug: string
  description: string | null
  use_case: string | null
  difficulty: 'beginner' | 'intermediate' | 'advanced'
}
