import { query } from "@anthropic-ai/claude-agent-sdk"
import type {
  ClaudeAnalyzer,
  CodeReviewAnalysis,
  GerritChangeInfo,
  GerritDiffInfo
} from "./types.js"

export class ClaudeCodeAnalyzer implements ClaudeAnalyzer {
  async analyzeCode(
    changeInfo: GerritChangeInfo,
    diffs: Record<string, GerritDiffInfo>
  ): Promise<CodeReviewAnalysis> {
    const prompt = this.buildAnalysisPrompt(changeInfo, diffs)

    try {
      const response = query({
        prompt,
        options: {
          systemPrompt: {
            type: "preset",
            preset: "claude_code"
          }
        }
      })

      let fullResponse = ""
      for await (const message of response) {
        if (message.type === "assistant") {
          // SDKAssistantMessage has a `message` property containing APIAssistantMessage
          const assistantMessage = message.message
          if (assistantMessage.content) {
            for (const contentBlock of assistantMessage.content) {
              if (contentBlock.type === "text") {
                fullResponse += contentBlock.text
              }
            }
          }
        }
      }

      return this.parseAnalysisResponse(fullResponse)
    } catch (error) {
      if (error instanceof Error) {
        throw new Error(`Failed to analyze code with Claude: ${error.message}`)
      }
      throw new Error("Unknown error occurred while analyzing code")
    }
  }

  private buildAnalysisPrompt(
    changeInfo: GerritChangeInfo,
    diffs: Record<string, GerritDiffInfo>
  ): string {
    const diffSummary = this.buildDiffSummary(diffs)

    return `You are a senior software engineer performing a code review. Please analyze the following code change and provide insights for a human reviewer.

**Change Information:**
- Project: ${changeInfo.project}
- Branch: ${changeInfo.branch}
- Subject: ${changeInfo.subject}
- Status: ${changeInfo.status}
- Author: ${changeInfo.owner.name || changeInfo.owner.username || "Unknown"}
- Insertions: ${changeInfo.insertions}
- Deletions: ${changeInfo.deletions}

**Commit Message:**
${changeInfo.revisions[changeInfo.current_revision]?.commit.message || "No commit message available"}

**Code Changes:**
${diffSummary}

Please provide your analysis in the following format:

## Summary
[Provide a clear, human-readable explanation of what this patchset is trying to accomplish. Focus on the business logic and intent rather than just listing the technical changes.]

## Areas Requiring Careful Review
[List specific challenging or critical parts of the code that the human reviewer should pay close attention to. Include:
- Complex logic that could introduce bugs
- Security concerns
- Performance implications
- Breaking changes
- Error handling issues
- Edge cases that might not be covered
- Dependencies or integration points that could be affected]

Focus on being practical and actionable for the human reviewer. Highlight the most important aspects they should scrutinize during their review.`
  }

  private buildDiffSummary(diffs: Record<string, GerritDiffInfo>): string {
    if (Object.keys(diffs).length === 0) {
      return "No file changes available."
    }

    let summary = ""

    for (const [fileName, diff] of Object.entries(diffs)) {
      summary += `\n### File: ${fileName}\n`
      summary += `Change Type: ${diff.change_type}\n`

      if (diff.meta_a && diff.meta_b) {
        summary += `Lines: ${diff.meta_a.lines} → ${diff.meta_b.lines}\n`
      }

      // Process diff content to show actual changes
      if (diff.content && diff.content.length > 0) {
        summary += "\n**Changes:**\n"

        for (const chunk of diff.content.slice(0, 10)) {
          // Limit to first 10 chunks to avoid overwhelming Claude
          if (chunk.ab) {
            // Context lines (unchanged)
            continue
          }

          if (chunk.a && chunk.a.length > 0) {
            summary += "```diff\n"
            for (const line of chunk.a.slice(0, 5)) {
              // Limit lines per chunk
              summary += `- ${line}\n`
            }
            summary += "```\n"
          }

          if (chunk.b && chunk.b.length > 0) {
            summary += "```diff\n"
            for (const line of chunk.b.slice(0, 5)) {
              // Limit lines per chunk
              summary += `+ ${line}\n`
            }
            summary += "```\n"
          }
        }
      }

      summary += "\n"
    }

    return summary
  }

  private parseAnalysisResponse(response: string): CodeReviewAnalysis {
    const summaryMatch = response.match(/## Summary\s*\n([\s\S]*?)(?=\n## |$)/i)
    const challengingMatch = response.match(
      /## Areas Requiring Careful Review\s*\n([\s\S]*?)$/i
    )

    const summary =
      summaryMatch?.[1]?.trim() ||
      "Unable to parse summary from analysis response"
    const challengingText =
      challengingMatch?.[1]?.trim() ||
      "Unable to parse challenging areas from analysis response"

    // Extract challenging areas as bullet points
    const challengingAreas = challengingText
      .split("\n")
      .map((line) => line.trim())
      .filter(
        (line) =>
          line.startsWith("-") || line.startsWith("*") || line.startsWith("•")
      )
      .map((line) => line.replace(/^[-*•]\s*/, "").trim())
      .filter((line) => line.length > 0)

    // If no bullet points found, split by double newlines or use the whole text as single item
    if (challengingAreas.length === 0) {
      const areas = challengingText
        .split("\n\n")
        .map((area) => area.trim())
        .filter((area) => area.length > 0)
      challengingAreas.push(...areas)
    }

    return {
      summary,
      challengingAreas:
        challengingAreas.length > 0 ? challengingAreas : [challengingText]
    }
  }

  static fromEnvironment(): ClaudeCodeAnalyzer {
    // Claude Agent SDK automatically handles authentication
    // through Claude Code's built-in authentication system
    return new ClaudeCodeAnalyzer()
  }
}
