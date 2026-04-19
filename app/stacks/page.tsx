import Link from 'next/link'

export default function StacksPage() {
  return (
    <main className='mx-auto flex min-h-screen w-full max-w-3xl items-center px-4 py-16 sm:px-6'>
      <div className='w-full rounded-[calc(var(--radius)+0.25rem)] border border-border bg-card/90 p-8 shadow-[0_18px_50px_-32px_rgba(70,82,55,0.34)]'>
        <p className='text-sm font-medium text-muted-foreground'>Stacks</p>
        <h1 className='mt-3 text-3xl font-semibold text-balance'>Stack collections are coming soon.</h1>
        <p className='mt-3 leading-7 text-muted-foreground'>
          This route is now a valid page module so the project can type check and build cleanly while the stack
          experience is being implemented.
        </p>
        <Link
          href='/'
          className='mt-6 inline-flex rounded-lg bg-primary px-5 py-3 text-sm font-medium text-primary-foreground transition hover:bg-primary/90'
        >
          Return home
        </Link>
      </div>
    </main>
  )
}
