import Link from 'next/link'

export default async function PackagePage({ params }: { params: Promise<{ name: string }> }) {
  const { name } = await params

  return (
    <main className='mx-auto flex min-h-screen w-full max-w-3xl items-center px-4 py-16 sm:px-6'>
      <div className='w-full rounded-[calc(var(--radius)+0.25rem)] border border-border bg-card/90 p-8 shadow-[0_18px_50px_-32px_rgba(70,82,55,0.34)]'>
        <p className='text-sm font-medium text-muted-foreground'>Package</p>
        <h1 className='mt-3 text-3xl font-semibold text-balance'>Package detail page for {name} is not ready yet.</h1>
        <p className='mt-3 leading-7 text-muted-foreground'>
          This placeholder preserves the route and keeps the rest of the app buildable until package details are
          implemented.
        </p>
        <Link
          href='/'
          className='mt-6 inline-flex rounded-lg bg-primary px-5 py-3 text-sm font-medium text-primary-foreground transition hover:bg-primary/90'
        >
          Back to homepage
        </Link>
      </div>
    </main>
  )
}
