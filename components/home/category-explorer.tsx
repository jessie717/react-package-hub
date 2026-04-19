'use client'

import Link from 'next/link'
import { useDeferredValue, useState } from 'react'

import type { Category } from '@/types'
import { Badge } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Separator } from '@/components/ui/separator'

type SortMode = 'featured' | 'name'

function getCategoryIcon(category: Category) {
  return category.icon?.trim() || category.name.slice(0, 1).toUpperCase()
}

function formatMetric(value: number | null) {
  if (value === null) {
    return '--'
  }

  return new Intl.NumberFormat('en', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(value)
}

function getMaintenanceMeta(category: Category) {
  if (category.is_official_maintained === true) {
    return {
      label: 'Officially maintained',
      tone: 'text-[#2f4b2e]',
      dot: 'bg-primary',
    }
  }

  if (category.is_official_maintained === false) {
    return {
      label: 'Community maintained',
      tone: 'text-[#6c5a2f]',
      dot: 'bg-accent',
    }
  }

  return {
    label: 'Maintenance status pending',
    tone: 'text-muted-foreground',
    dot: 'bg-muted-foreground/70',
  }
}

function MetricIcon({ children, label, value }: { children: React.ReactNode; label: string; value: number | null }) {
  return (
    <div className='flex items-center gap-2 rounded-full border border-border/70 bg-background/65 px-3 py-2'>
      <span className='flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary'>
        {children}
      </span>
      <div className='min-w-0'>
        <p className='text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground'>{label}</p>
        <p className='text-sm font-semibold text-foreground'>{formatMetric(value)}</p>
      </div>
    </div>
  )
}

function StarIcon() {
  return (
    <svg aria-hidden='true' viewBox='0 0 24 24' className='h-4 w-4 fill-current'>
      <path d='M12 2.75l2.76 5.59 6.17.9-4.47 4.36 1.06 6.15L12 16.85 6.48 19.75l1.06-6.15-4.47-4.36 6.17-.9L12 2.75z' />
    </svg>
  )
}

function DownloadIcon() {
  return (
    <svg
      aria-hidden='true'
      viewBox='0 0 24 24'
      className='h-4 w-4 stroke-current'
      fill='none'
      strokeWidth='1.8'
      strokeLinecap='round'
      strokeLinejoin='round'
    >
      <path d='M12 4v10' />
      <path d='m8 10 4 4 4-4' />
      <path d='M5 19h14' />
    </svg>
  )
}

export function CategoryExplorer({ categories }: { categories: Category[] }) {
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<SortMode>('featured')
  const deferredQuery = useDeferredValue(query)

  const normalizedQuery = deferredQuery.trim().toLowerCase()

  const filteredCategories = categories
    .filter((category) => {
      const haystack = [category.name, category.slug, category.description ?? ''].join(' ').toLowerCase()
      const matchesQuery = normalizedQuery ? haystack.includes(normalizedQuery) : true

      return matchesQuery
    })
    .toSorted((left, right) => {
      if (sort === 'name') {
        return left.name.localeCompare(right.name)
      }

      return left.sort_order - right.sort_order
    })

  const featuredCategories = categories.slice(0, 3)
  const categoriesWithDescription = categories.filter((category) => !!category.description?.trim()).length

  return (
    <main className='relative isolate overflow-hidden'>
      <div className='pointer-events-none absolute inset-x-0 top-0 -z-10 h-[36rem] bg-[radial-gradient(circle_at_top,rgba(184,154,87,0.24),transparent_40%),radial-gradient(circle_at_80%_20%,rgba(95,127,89,0.18),transparent_24%)]' />

      <section className='mx-auto flex w-full max-w-7xl flex-col gap-12 px-4 py-8 sm:px-6 sm:py-12 lg:px-8 lg:py-16'>
        <div className='grid gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(320px,0.85fr)] lg:items-start'>
          <div className='space-y-7'>
            <Badge variant='accent' className='w-fit'>
              React Package Hub
            </Badge>

            <div className='space-y-5'>
              <h1 className='max-w-3xl text-4xl font-semibold tracking-tight text-balance sm:text-5xl lg:text-6xl'>
                Discover React tools the same way you scan a great plugin directory.
              </h1>
              <p className='max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg'>
                Inspired by the browsing experience of vue-plugins.org, this homepage turns your category data into a
                curated launchpad for React libraries, patterns, and package ecosystems.
              </p>
            </div>

            <div className='flex flex-wrap items-center gap-3'>
              <a href='#categories' className={buttonVariants({ variant: 'default', size: 'lg' })}>
                Explore categories
              </a>
              <Link href='/search' className={buttonVariants({ variant: 'outline', size: 'lg' })}>
                Search packages
              </Link>
            </div>

            <div className='grid gap-4 sm:grid-cols-3'>
              <Card className='bg-card/78'>
                <CardHeader className='gap-1 pb-3'>
                  <CardDescription>Total categories</CardDescription>
                  <CardTitle className='text-3xl'>{categories.length}</CardTitle>
                </CardHeader>
              </Card>
              <Card className='bg-card/78'>
                <CardHeader className='gap-1 pb-3'>
                  <CardDescription>With descriptions</CardDescription>
                  <CardTitle className='text-3xl'>{categoriesWithDescription}</CardTitle>
                </CardHeader>
              </Card>
              <Card className='bg-card/78'>
                <CardHeader className='gap-1 pb-3'>
                  <CardDescription>Browse mode</CardDescription>
                  <CardTitle className='text-3xl'>Curated</CardTitle>
                </CardHeader>
              </Card>
            </div>
          </div>

          <Card className='overflow-hidden border-white/30 bg-[linear-gradient(180deg,rgba(251,247,234,0.98),rgba(239,233,207,0.92))]'>
            <CardHeader className='gap-3'>
              <div className='flex items-center justify-between gap-3'>
                <Badge variant='outline'>Trending lanes</Badge>
                <span className='text-sm text-muted-foreground'>Top curated categories</span>
              </div>
              <CardDescription>
                A quick preview block to echo the curated discovery feel of the reference site.
              </CardDescription>
            </CardHeader>
            <CardContent className='space-y-4'>
              {featuredCategories.map((category, index) => (
                <div key={category.id} className='rounded-2xl border border-border/70 bg-background/72 p-4 shadow-sm'>
                  <div className='flex items-start justify-between gap-4'>
                    <div className='flex items-start gap-3'>
                      <div className='flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/10 text-xl text-primary'>
                        {getCategoryIcon(category)}
                      </div>
                      <div className='space-y-1'>
                        <p className='text-lg font-medium'>{category.name}</p>
                        <p className='text-sm leading-6 text-muted-foreground'>
                          {category.description || 'A curated lane for React tooling.'}
                        </p>
                      </div>
                    </div>
                    <Badge variant='accent'>#{index + 1}</Badge>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        <Card
          id='categories'
          className='border-white/30 bg-[linear-gradient(180deg,rgba(248,244,230,0.98)_0%,rgba(232,235,214,0.92)_48%,rgba(205,217,191,0.84)_100%)]'
        >
          <CardHeader className='gap-5'>
            <div className='flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between'>
              <div className='space-y-2'>
                <Badge className='w-fit bg-primary/15 text-[#31442f] ring-1 ring-primary/20'>Category explorer</Badge>
                <CardTitle className='text-3xl text-[#23362b]'>Browse by category</CardTitle>
                <CardDescription className='max-w-2xl text-sm text-[#425040] sm:text-base'>
                  Search by name, slug, or description, then narrow to a single category chip when you want a focused
                  view.
                </CardDescription>
              </div>
              <div className='flex flex-wrap gap-2'>
                <Button
                  variant={sort === 'featured' ? 'default' : 'outline'}
                  size='sm'
                  onClick={() => setSort('featured')}
                >
                  Sort by featured
                </Button>
                <Button variant={sort === 'name' ? 'default' : 'outline'} size='sm' onClick={() => setSort('name')}>
                  Sort by name
                </Button>
              </div>
            </div>

            <div className='grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto]'>
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder='Search categories like state, animation, forms...'
              />
              <div className='flex items-center gap-3 rounded-xl border border-border/70 bg-background/70 px-4 py-3 text-sm text-muted-foreground'>
                <span>{filteredCategories.length} visible</span>
                <Separator orientation='vertical' className='hidden h-4 sm:block' />
                <span className='hidden sm:inline'>{categories.length} total</span>
              </div>
            </div>

            {/* <div className='flex flex-wrap gap-2'>
              <Button
                variant={activeSlug === null ? 'default' : 'ghost'}
                size='sm'
                onClick={() => setActiveSlug(null)}>
                All categories
              </Button>
              {categories.map((category) => (
                <Button
                  key={category.id}
                  variant={activeSlug === category.slug ? 'secondary' : 'ghost'}
                  size='sm'
                  onClick={() =>
                    setActiveSlug((current) =>
                      current === category.slug ? null : category.slug,
                    )
                  }>
                  <span>{getCategoryIcon(category)}</span>
                  <span>{category.name}</span>
                </Button>
              ))}
            </div> */}
          </CardHeader>

          <CardContent>
            {filteredCategories.length === 0 ? (
              <div className='rounded-[calc(var(--radius)+0.1rem)] border border-dashed border-border bg-background/75 px-6 py-14 text-center'>
                <p className='text-lg font-medium'>No matching categories</p>
                <p className='mt-2 text-sm text-muted-foreground'>
                  Try another keyword or clear the active chip filter.
                </p>
              </div>
            ) : (
              <div className='grid gap-5 md:grid-cols-2 xl:grid-cols-3'>
                {filteredCategories.map((category, index) => (
                  <Link key={category.id} href={`/categories/${category.slug}`}>
                    <Card className='group h-full border-border/80 bg-card/88 transition-transform duration-200 hover:-translate-y-1 hover:border-primary/35 hover:shadow-[0_24px_60px_-34px_rgba(76,99,67,0.45)]'>
                      <CardHeader className='gap-4'>
                        <div className='flex items-center justify-between gap-3'>
                          <div className='flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-2xl text-primary'>
                            {getCategoryIcon(category)}
                          </div>
                          <Badge variant='outline'>
                            {sort === 'name' ? `A${index + 1}` : `#${category.sort_order}`}
                          </Badge>
                        </div>

                        <div className='space-y-2'>
                          <CardTitle>{category.name}</CardTitle>
                          <CardDescription>
                            {category.description || 'A focused category for discovering React packages.'}
                          </CardDescription>
                        </div>
                      </CardHeader>

                      <CardContent className='pt-0'>
                        <div className='flex flex-wrap gap-2'>
                          <Badge variant='outline'>{category.slug}</Badge>
                          <Badge variant='accent'>Category</Badge>
                        </div>
                      </CardContent>
                      <CardFooter className='mt-auto items-center justify-between gap-4 border-t border-border/60 pt-4'>
                        <div className='min-w-0 space-y-1'>
                          <p className='text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground'>
                            Maintainer
                          </p>
                          <div
                            className={`flex items-center gap-2 text-sm font-medium ${getMaintenanceMeta(category).tone}`}
                          >
                            <span className={`h-2.5 w-2.5 rounded-full ${getMaintenanceMeta(category).dot}`} />
                            <span className='truncate'>{getMaintenanceMeta(category).label}</span>
                          </div>
                        </div>

                        <div className='flex shrink-0 items-center gap-2'>
                          <MetricIcon label='Stars' value={category.github_stars}>
                            <StarIcon />
                          </MetricIcon>
                          <MetricIcon label='Downloads' value={category.npm_downloads}>
                            <DownloadIcon />
                          </MetricIcon>
                        </div>
                      </CardFooter>
                    </Card>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </section>
    </main>
  )
}
