import type {
  GerritApiClient,
  GerritChangeInfo,
  GerritDiffInfo,
  GerritFilesResponse
} from "./types.js"

export class GerritClient implements GerritApiClient {
  private baseUrl: string
  private auth: string

  constructor(baseUrl: string, username: string, password: string) {
    this.baseUrl = baseUrl.replace(/\/$/, "")
    this.auth = btoa(`${username}:${password}`)
  }

  private async makeRequest<T>(endpoint: string): Promise<T> {
    const url = `${this.baseUrl}/a/${endpoint}`

    try {
      const response = await fetch(url, {
        headers: {
          Authorization: `Basic ${this.auth}`,
          Accept: "application/json"
        }
      })

      if (!response.ok) {
        throw new Error(
          `Gerrit API request failed: ${response.status} ${response.statusText}`
        )
      }

      const text = await response.text()

      // Gerrit returns ")]}'" prefix to prevent XSSI attacks
      const jsonText = text.startsWith(")]}'") ? text.slice(4) : text

      return JSON.parse(jsonText) as T
    } catch (error) {
      if (error instanceof Error) {
        throw new Error(`Failed to fetch from Gerrit: ${error.message}`)
      }
      throw new Error("Unknown error occurred while fetching from Gerrit")
    }
  }

  async getChange(changeId: string): Promise<GerritChangeInfo> {
    const endpoint = `changes/${encodeURIComponent(changeId)}?o=CURRENT_REVISION&o=CURRENT_FILES&o=CURRENT_COMMIT&o=DETAILED_ACCOUNTS`
    return this.makeRequest<GerritChangeInfo>(endpoint)
  }

  async getChangeDiff(
    changeId: string,
    revisionId?: string
  ): Promise<Record<string, GerritDiffInfo>> {
    const revision = revisionId || "current"
    const endpoint = `changes/${encodeURIComponent(changeId)}/revisions/${revision}/files`

    // First get the list of files
    const files = await this.makeRequest<GerritFilesResponse>(endpoint)
    const diffPromises: Array<Promise<[string, GerritDiffInfo]>> = []

    // Get diff for each file (excluding /COMMIT_MSG and /MERGE_LIST)
    for (const [fileName] of Object.entries(files)) {
      if (fileName === "/COMMIT_MSG" || fileName === "/MERGE_LIST") {
        continue
      }

      const diffEndpoint = `changes/${encodeURIComponent(changeId)}/revisions/${revision}/files/${encodeURIComponent(fileName)}/diff?context=ALL&intraline=true`

      diffPromises.push(
        this.makeRequest<GerritDiffInfo>(diffEndpoint).then(
          (diff) => [fileName, diff] as [string, GerritDiffInfo]
        )
      )
    }

    const diffs = await Promise.all(diffPromises)
    return Object.fromEntries(diffs)
  }

  static fromEnvironment(): GerritClient {
    const baseUrl = process.env.GERRIT_BASE_URL
    const username = process.env.GERRIT_USERNAME
    const password = process.env.GERRIT_PASSWORD

    if (!baseUrl || !username || !password) {
      throw new Error(
        "Missing required environment variables: GERRIT_BASE_URL, GERRIT_USERNAME, GERRIT_PASSWORD"
      )
    }

    return new GerritClient(baseUrl, username, password)
  }
}
