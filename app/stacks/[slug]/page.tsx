import Link from 'next/link'

export default async function StackDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params

  return (
    <main className='mx-auto flex min-h-screen w-full max-w-3xl items-center px-4 py-16 sm:px-6'>
      <div className='w-full rounded-[calc(var(--radius)+0.25rem)] border border-border bg-card/90 p-8 shadow-[0_18px_50px_-32px_rgba(70,82,55,0.34)]'>
        <p className='text-sm font-medium text-muted-foreground'>Stack detail</p>
        <h1 className='mt-3 text-3xl font-semibold text-balance'>Stack page for {slug} is not ready yet.</h1>
        <p className='mt-3 leading-7 text-muted-foreground'>
          This placeholder keeps the dynamic route valid so the app can build while the detailed stack page is still
          under construction.
        </p>
        <Link
          href='/stacks'
          className='mt-6 inline-flex rounded-lg bg-primary px-5 py-3 text-sm font-medium text-primary-foreground transition hover:bg-primary/90'
        >
          Back to stacks
        </Link>
      </div>
    </main>
  )
}
