export interface GerritChangeInfo {
  id: string
  project: string
  branch: string
  change_id: string
  subject: string
  status: "NEW" | "MERGED" | "ABANDONED"
  created: string
  updated: string
  mergeable: boolean
  insertions: number
  deletions: number
  _number: number
  owner: {
    _account_id: number
    name?: string
    email?: string
    username?: string
  }
  current_revision: string
  revisions: Record<string, GerritRevisionInfo>
}

export interface GerritRevisionInfo {
  kind:
    | "REWORK"
    | "TRIVIAL_REBASE"
    | "MERGE_FIRST_PARENT_UPDATE"
    | "NO_CODE_CHANGE"
    | "NO_CHANGE"
  _number: number
  created: string
  uploader: {
    _account_id: number
    name?: string
    email?: string
    username?: string
  }
  ref: string
  fetch: Record<string, { url: string; ref: string }>
  commit: {
    commit: string
    parents: Array<{ commit: string; subject: string }>
    author: {
      name: string
      email: string
      date: string
    }
    committer: {
      name: string
      email: string
      date: string
    }
    subject: string
    message: string
  }
  files?: Record<string, GerritFileInfo>
}

export interface GerritFileInfo {
  status?: "A" | "D" | "R" | "C" | "M"
  lines_inserted?: number
  lines_deleted?: number
  size_delta?: number
  size?: number
}

export interface GerritFilesResponse {
  [filename: string]: GerritFileInfo
}

export interface GerritDiffInfo {
  meta_a?: {
    name: string
    content_type: string
    lines: number
  }
  meta_b?: {
    name: string
    content_type: string
    lines: number
  }
  change_type: "ADDED" | "MODIFIED" | "DELETED" | "RENAMED" | "COPIED"
  diff_header: string[]
  content: Array<{
    a?: string[]
    b?: string[]
    ab?: string[]
    edit_a?: Array<[number, number]>
    edit_b?: Array<[number, number]>
  }>
}

export interface CodeReviewAnalysis {
  summary: string
  challengingAreas: string[]
}

export interface CliOptions {
  changeId: string
  verbose?: boolean
  output?: string
}

export interface GerritApiClient {
  getChange(changeId: string): Promise<GerritChangeInfo>
  getChangeDiff(
    changeId: string,
    revisionId?: string
  ): Promise<Record<string, GerritDiffInfo>>
}

export interface ClaudeAnalyzer {
  analyzeCode(
    changeInfo: GerritChangeInfo,
    diffs: Record<string, GerritDiffInfo>
  ): Promise<CodeReviewAnalysis>
}
