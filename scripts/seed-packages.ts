import supabase from '../lib/supabase-server'

const SEARCH_QUERIES = [
  'keywords:react',
  'keywords:react-component',
  'keywords:react-hook',
  'keywords:react-hooks',
  'react',
]

const SEARCH_PAGE_SIZE = 250
const MAX_PAGES_PER_QUERY = Number(process.env.NPM_SEARCH_MAX_PAGES ?? 12)
const DOWNLOAD_BATCH_SIZE = 128
const DETAIL_BATCH_SIZE = 12
const UPSERT_BATCH_SIZE = 100
const MIN_WEEKLY_DOWNLOADS = Number(process.env.NPM_MIN_WEEKLY_DOWNLOADS ?? 0)

interface SearchResult {
  name: string
  description: string | null
  version: string
  keywords: string[]
  homepage: string | null
  repository: string | null
  npm_url: string | null
  search_score: number
  quality: number
  popularity: number
  maintenance: number
}

interface NpmSearchResponse {
  objects: NpmSearchItem[]
  total?: number
}

interface NpmSearchItem {
  package: {
    name: string
    description?: string
    version: string
    keywords?: string[]
    links: {
      homepage?: string
      repository?: string
      npm?: string
    }
  }
  score: {
    final?: number
    detail?: {
      quality?: number
      popularity?: number
      maintenance?: number
    }
  }
}

interface RegistryManifest {
  version?: string
  description?: string
  license?: string
  homepage?: string
  repository?: string | { url?: string }
  keywords?: string[]
  deprecated?: string
  maintainers?: Maintainer[]
}

interface RegistryPackument {
  license?: string
  homepage?: string
  repository?: string | { url?: string }
  maintainers?: Maintainer[]
  keywords?: string[]
  time?: Record<string, string | undefined>
  versions?: Record<string, RegistryManifest | undefined>
  'dist-tags'?: {
    latest?: string
  }
}

interface Maintainer {
  name?: string
  email?: string
  url?: string
}

interface PackageDetail {
  name: string
  description: string | null
  version: string | null
  license: string | null
  homepage: string | null
  repo_url: string | null
  repo_owner: string | null
  repo_name: string | null
  last_publish: string | null
  maintainers: Maintainer[]
  keywords: string[]
  is_deprecated: boolean
}

interface PackageRow {
  name: string
  description: string | null
  version: string | null
  license: string | null
  homepage: string | null
  repo_url: string | null
  repo_owner: string | null
  repo_name: string | null
  weekly_downloads: number
  last_publish: string | null
  maintainers: Maintainer[]
  health_score: number
  is_deprecated: boolean
  is_recommended: boolean
  tags: string[]
}

interface DownloadStat {
  downloads?: number
}

function chunk<T>(items: T[], size: number): T[][]
function chunk<T>(items: T[], size: number): T[][] {
  const result: T[][] = []

  for (let index = 0; index < items.length; index += size) {
    result.push(items.slice(index, index + size))
  }

  return result
}

function toUniqueList(values: Array<string | null | undefined>): string[] {
  return Array.from(new Set(values.map((value) => value?.trim()).filter((value): value is string => Boolean(value))))
}

function normalizeUrl(value: string | null | undefined): string | null {
  if (!value) return null

  try {
    return new URL(value).toString()
  } catch {
    return null
  }
}

function normalizeRepositoryUrl(repository: string | { url?: string } | null | undefined): string | null {
  if (!repository) return null

  const raw = typeof repository === 'string' ? repository : repository.url
  if (!raw) return null

  let normalized = raw.trim()
  normalized = normalized.replace(/^git\+/, '')
  normalized = normalized.replace(/^git:\/\//, 'https://')

  if (normalized.startsWith('git@github.com:')) {
    normalized = `https://github.com/${normalized.slice('git@github.com:'.length)}`
  }

  if (normalized.startsWith('github:')) {
    normalized = `https://github.com/${normalized.slice('github:'.length)}`
  }

  if (/^[^/]+\/[^/]+$/.test(normalized)) {
    normalized = `https://github.com/${normalized}`
  }

  normalized = normalized.replace(/\.git(#.*)?$/, '')

  return normalizeUrl(normalized)
}

function extractGitHubRepo(repositoryUrl: string | null): { owner: string | null; name: string | null } {
  if (!repositoryUrl) {
    return { owner: null, name: null }
  }

  try {
    const url = new URL(repositoryUrl)
    if (url.hostname !== 'github.com') {
      return { owner: null, name: null }
    }

    const [owner, repoName] = url.pathname.split('/').filter(Boolean)

    return {
      owner: owner ?? null,
      name: repoName ?? null,
    }
  } catch {
    return { owner: null, name: null }
  }
}

function sanitizeMaintainers(maintainers: Maintainer[] | null | undefined): Maintainer[] {
  if (!Array.isArray(maintainers)) return []

  return maintainers
    .map((maintainer) => ({
      name: maintainer.name?.trim(),
      email: maintainer.email?.trim(),
      url: normalizeUrl(maintainer.url) ?? undefined,
    }))
    .filter((maintainer) => maintainer.name || maintainer.email || maintainer.url)
}

function isReactRelated(pkg: SearchResult): boolean {
  const haystack = [pkg.name, pkg.description ?? '', ...pkg.keywords].join(' ').toLowerCase()

  return ['react', 'reactjs', 'nextjs'].some((keyword) => haystack.includes(keyword))
}

function mergeSearchResult(current: SearchResult | undefined, incoming: SearchResult): SearchResult {
  if (!current) return incoming

  return {
    ...current,
    description: current.description ?? incoming.description,
    version: incoming.version || current.version,
    keywords: toUniqueList([...current.keywords, ...incoming.keywords]),
    homepage: current.homepage ?? incoming.homepage,
    repository: current.repository ?? incoming.repository,
    npm_url: current.npm_url ?? incoming.npm_url,
    search_score: Math.max(current.search_score, incoming.search_score),
    quality: Math.max(current.quality, incoming.quality),
    popularity: Math.max(current.popularity, incoming.popularity),
    maintenance: Math.max(current.maintenance, incoming.maintenance),
  }
}

function computeHealthScore(input: {
  quality: number
  popularity: number
  maintenance: number
  weeklyDownloads: number
  isDeprecated: boolean
}) {
  if (input.isDeprecated) return 0

  const npmScore = input.quality * 0.4 + input.popularity * 0.4 + input.maintenance * 0.2
  const downloadBoost = Math.min(1, Math.log10(input.weeklyDownloads + 1) / 6)

  return Math.round(Math.min(100, (npmScore * 0.8 + downloadBoost * 0.2) * 100))
}

function buildPackageRow(search: SearchResult, detail: PackageDetail | undefined, weeklyDownloads: number): PackageRow {
  const repoUrl = detail?.repo_url ?? normalizeRepositoryUrl(search.repository)
  const repo = extractGitHubRepo(repoUrl)
  const tags = toUniqueList([...(detail?.keywords ?? []), ...search.keywords]).slice(0, 30)
  const isDeprecated = detail?.is_deprecated ?? false
  const healthScore = computeHealthScore({
    quality: search.quality,
    popularity: search.popularity,
    maintenance: search.maintenance,
    weeklyDownloads,
    isDeprecated,
  })

  return {
    name: search.name,
    description: detail?.description ?? search.description,
    version: detail?.version ?? search.version,
    license: detail?.license ?? null,
    homepage: detail?.homepage ?? search.homepage,
    repo_url: repoUrl,
    repo_owner: repo.owner,
    repo_name: repo.name,
    weekly_downloads: weeklyDownloads,
    last_publish: detail?.last_publish ?? null,
    maintainers: detail?.maintainers ?? [],
    health_score: healthScore,
    is_deprecated: isDeprecated,
    is_recommended: !isDeprecated && healthScore >= 80 && weeklyDownloads >= 1000,
    tags,
  }
}

async function searchPackages(query: string, from: number): Promise<SearchResult[]> {
  const url =
    `https://registry.npmjs.org/-/v1/search?text=${encodeURIComponent(query)}` +
    `&popularity=1.0&size=${SEARCH_PAGE_SIZE}&from=${from}`

  console.log(`  Searching: ${query} (from=${from})`)

  const response = await fetch(url)
  if (!response.ok) {
    throw new Error(`npm search failed for "${query}" with status ${response.status}`)
  }

  const data = (await response.json()) as NpmSearchResponse

  return data.objects.map((item) => ({
    name: item.package.name,
    description: item.package.description ?? null,
    version: item.package.version,
    keywords: item.package.keywords ?? [],
    homepage: item.package.links.homepage ?? null,
    repository: item.package.links.repository ?? null,
    npm_url: item.package.links.npm ?? null,
    search_score: item.score.final ?? 0,
    quality: item.score.detail?.quality ?? 0,
    popularity: item.score.detail?.popularity ?? 0,
    maintenance: item.score.detail?.maintenance ?? 0,
  }))
}

async function collectSearchResults() {
  const packages = new Map<string, SearchResult>()

  for (const query of SEARCH_QUERIES) {
    for (let page = 0; page < MAX_PAGES_PER_QUERY; page += 1) {
      const from = page * SEARCH_PAGE_SIZE
      const results = await searchPackages(query, from)

      if (results.length === 0) {
        break
      }

      for (const result of results) {
        if (!isReactRelated(result)) continue

        packages.set(result.name, mergeSearchResult(packages.get(result.name), result))
      }

      if (results.length < SEARCH_PAGE_SIZE) {
        break
      }
    }
  }

  return packages
}

async function fetchDownloads(names: string[]): Promise<Map<string, number>> {
  const result = new Map<string, number>()

  for (const batch of chunk(names, DOWNLOAD_BATCH_SIZE)) {
    try {
      const response = await fetch('https://api.npmjs.org/downloads/point/last-week', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(batch),
      })

      if (!response.ok) {
        console.error(`  ❌ Downloads request failed: ${response.status}`)
        continue
      }

      const data = (await response.json()) as Record<string, DownloadStat>

      for (const name of batch) {
        result.set(name, data[name]?.downloads ?? 0)
      }
    } catch (error) {
      console.error(`  ❌ Downloads batch error:`, error)
    }
  }

  return result
}

async function fetchPackageDetail(name: string): Promise<PackageDetail | null> {
  try {
    const response = await fetch(`https://registry.npmjs.org/${encodeURIComponent(name)}`)
    if (!response.ok) {
      console.error(`  ❌ Registry detail failed for ${name}: ${response.status}`)
      return null
    }

    const data = (await response.json()) as RegistryPackument
    const latestVersion = data['dist-tags']?.latest
    const latestManifest = (latestVersion ? data.versions?.[latestVersion] : undefined) ?? undefined
    const repoUrl = normalizeRepositoryUrl(latestManifest?.repository ?? data.repository)
    const repo = extractGitHubRepo(repoUrl)

    return {
      name,
      description: latestManifest?.description ?? null,
      version: latestManifest?.version ?? latestVersion ?? null,
      license: latestManifest?.license ?? data.license ?? null,
      homepage: normalizeUrl(latestManifest?.homepage ?? data.homepage) ?? null,
      repo_url: repoUrl,
      repo_owner: repo.owner,
      repo_name: repo.name,
      last_publish: (latestVersion ? data.time?.[latestVersion] : null) ?? data.time?.modified ?? null,
      maintainers: sanitizeMaintainers(data.maintainers ?? latestManifest?.maintainers),
      keywords: toUniqueList([...(data.keywords ?? []), ...(latestManifest?.keywords ?? [])]),
      is_deprecated: Boolean(latestManifest?.deprecated),
    }
  } catch (error) {
    console.error(`  ❌ Registry detail error for ${name}:`, error)
    return null
  }
}

async function fetchPackageDetails(names: string[]): Promise<Map<string, PackageDetail>> {
  const result = new Map<string, PackageDetail>()

  for (const batch of chunk(names, DETAIL_BATCH_SIZE)) {
    const details = await Promise.all(batch.map((name) => fetchPackageDetail(name)))

    for (const detail of details) {
      if (!detail) continue
      result.set(detail.name, detail)
    }
  }

  return result
}

// async function savePackages(rows: PackageRow[]) {
//   for (const batch of chunk(rows, UPSERT_BATCH_SIZE)) {
//     const { error } = await supabase.from('packages').upsert(batch, {
//       onConflict: 'name',
//       ignoreDuplicates: false,
//     })

//     if (error) {
//       throw error
//     }
//   }
// }

async function main() {
  console.log('=== React Packages Sync ===\n')

  console.log('Step 1: Searching npm...')
  const searchResults = await collectSearchResults()
  const packageNames = Array.from(searchResults.keys())
  console.log(`  Found ${packageNames.length} unique React-related packages\n`)

  // console.log('Step 2: Fetching weekly downloads...')
  // const downloads = await fetchDownloads(packageNames)
  // console.log(`  Got weekly downloads for ${downloads.size} packages\n`)

  // const filteredNames = packageNames.filter((name) => (downloads.get(name) ?? 0) >= MIN_WEEKLY_DOWNLOADS)
  // console.log(`Step 3: Fetching registry details for ${filteredNames.length} packages...`)
  // const details = await fetchPackageDetails(filteredNames)
  // console.log(`  Got registry details for ${details.size} packages\n`)

  // console.log('Step 4: Building rows...')
  // const rows = filteredNames.map((name) => {
  //   const search = searchResults.get(name)

  //   if (!search) {
  //     throw new Error(`Missing search result for package: ${name}`)
  //   }

  //   return buildPackageRow(search, details.get(name), downloads.get(name) ?? 0)
  // })

  // console.log(`  Built ${rows.length} rows\n`)
  // console.log('Step 5: Upserting into Supabase...')
  // await savePackages(rows)
  // console.log(`  Upserted ${rows.length} packages successfully\n`)
}

main().catch((error) => {
  console.error('Error in seeding process:', error)
  process.exitCode = 1
})
