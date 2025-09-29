# Atlas - AI-Powered Gerrit Code Review Assistant

Atlas is a CLI tool that connects to Gerrit and uses Claude AI to provide intelligent code review analysis. It analyzes code changes and generates human-readable summaries along with identifying challenging areas that require careful review.

## Features

- 🔍 Fetch Gerrit changes using the Gerrit REST API
- 🤖 AI-powered analysis using Claude Agent SDK
- 📊 Generate human-readable summaries of code changes
- ⚠️ Identify challenging areas requiring careful review
- 💾 Save analysis to file or display in terminal
- 📝 Verbose mode for detailed progress tracking

## Installation

1. Clone this repository
2. Install dependencies:
   ```bash
   bun install
   ```
3. Copy the environment template:
   ```bash
   cp .env.example .env
   ```
4. Configure your environment variables in `.env`:
   - `GERRIT_BASE_URL`: Your Gerrit instance URL (e.g., https://gerrit.instructure.com)
   - `GERRIT_USERNAME`: Your Gerrit username
   - `GERRIT_PASSWORD`: Your Gerrit password or API token

## Usage

### Basic Analysis
```bash
bun start review <change-id>
```

### With Verbose Output
```bash
bun start review <change-id> --verbose
```

### Save to File
```bash
bun start review <change-id> --output review-analysis.txt
```

### Examples
```bash
# Using change ID
bun start review I1234567890abcdef1234567890abcdef12345678

# Using change number
bun start review 12345

# Verbose output with file save
bun start review I1234567890abcdef1234567890abcdef12345678 -v -o analysis.txt
```

## Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `GERRIT_BASE_URL` | Base URL of your Gerrit instance | Yes |
| `GERRIT_USERNAME` | Your Gerrit username | Yes |
| `GERRIT_PASSWORD` | Your Gerrit password or API token | Yes |
| `DEFAULT_REVIEWER_ROLE` | Default role for analysis context (optional) | No |

**Note**: Claude authentication is handled automatically through Claude Code's built-in authentication system. No API key is required.

## Output Format

Atlas generates a structured analysis report containing:

1. **Change Details**: Project, subject, author, status, and change statistics
2. **Summary**: Human-readable explanation of what the patchset accomplishes
3. **Areas Requiring Careful Review**: Specific challenging or critical parts that need attention

## Development

### Scripts
- `bun run start`: Run the CLI
- `bun run dev`: Run with hot reload
- `bun run lint`: Check code quality with Biome
- `bun run format`: Auto-format code with Biome
- `bun run build`: Build for production

### Architecture

The application consists of several key components:

- **`index.ts`**: CLI interface using Commander.js
- **`gerrit-client.ts`**: Gerrit API client for fetching changes and diffs
- **`claude-analyzer.ts`**: Claude AI integration for code analysis
- **`types.ts`**: TypeScript type definitions
- **`.env.example`**: Environment configuration template

## Error Handling

Atlas includes comprehensive error handling for:
- Missing environment variables
- Gerrit API connection issues
- Claude API failures
- Invalid change IDs
- Network connectivity problems

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run tests and linting: `bun run lint`
5. Submit a pull request

## License

MIT License - see LICENSE file for details.

## Support

For issues and feature requests, please create an issue in the GitHub repository.
