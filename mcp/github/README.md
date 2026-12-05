# GitHub

GitHub's remote MCP server, reached over streamable HTTP at
`https://api.githubcopilot.com/mcp/`. It exposes repositories, issues, pull
requests, actions and code search to the agent.

## Authentication

OAuth (preferred) or a bearer token. Cake never stores the credential in a
manifest; it asks you for it when the server is enabled.
