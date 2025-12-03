# ObservePoint Analytics Assistant

An AI-powered chatbot and MCP server for interacting with ObservePoint analytics data using natural language. Built for analytics professionals who want to quickly get insights from their ObservePoint data without navigating through multiple dashboards.

## What is This?

This project provides two ways to interact with your ObservePoint data using AI:

1. **Web Chatbot** (`chatbot/`) - A beautiful, modern chat interface where you can ask questions about your analytics implementation in plain English
2. **MCP Server** (`mcp-server/`) - A Model Context Protocol server that integrates directly with AI-powered IDEs like Windsurf and Cursor

Both tools connect to the [ObservePoint API](https://api-docs.observepoint.com/) and use AI to translate your natural language questions into API calls, then present the results in an easy-to-understand format.

---

## Use Cases

### 🔍 Daily Health Checks
> "Show me the status of my recent audits"  
> "Did any audits fail in the last 24 hours?"  
> "What's my current audit score for the main website?"  
> "Which audits are currently running?"  
> "Show me audits with scores below 80%"  
> "Compare this week's audit results to last week"

Quickly check if your analytics implementation is healthy without logging into the ObservePoint dashboard.

### 🏷️ Tag Inventory & Discovery
> "What tags are deployed on example.com?"  
> "Show me all Google Analytics tags across my sites"  
> "Which pages have Facebook Pixel installed?"  
> "Find pages missing Google Tag Manager"  
> "Show me duplicate tags on my site"  
> "What marketing tags are firing on checkout pages?"

Understand your tag ecosystem at a glance. Find out which marketing and analytics tags are deployed where.

### 🍪 Cookie Compliance (GDPR/CCPA)
> "Give me a cookie compliance report"  
> "What third-party cookies are being set on my site?"  
> "Show me cookies that don't have the Secure flag"  
> "Which cookies have expiration longer than 1 year?"  
> "List all cookies set before user consent"  
> "Show me cookies without SameSite attribute"

Essential for privacy compliance. Quickly audit cookies across your properties to identify compliance risks.

### ♿ Accessibility Monitoring (WCAG)
> "Show me critical accessibility issues"  
> "What accessibility problems are on the homepage?"  
> "How many WCAG violations do we have?"  
> "Which pages have the most accessibility issues?"  
> "Show me WCAG 2.1 AA violations"  
> "List images missing alt text"

Stay on top of accessibility compliance by monitoring issues found during audits.

### ✅ Rule Validation
> "Are there any failing rules I should know about?"  
> "Show me pages where Google Analytics is missing required parameters"  
> "Which pages failed the ecommerce tracking validation?"  
> "What percentage of pages pass all validation rules?"  
> "Show me the most commonly failing rules"  
> "List pages with data layer errors"

Ensure your analytics implementation meets your organization's standards.

### 🚀 Web Journey Monitoring
> "What's the status of my web journeys?"  
> "Did the checkout journey pass its last run?"  
> "Show me journey failures from this week"  
> "Which journey actions are failing most often?"  
> "Show me journeys that haven't run in 7 days"  
> "List journeys with the longest run times"

Monitor critical user flows and catch issues before they impact your data.

### 📊 Executive Reporting
> "Give me a summary of our analytics health"  
> "How many pages did we audit this month?"  
> "What's our account usage?"  
> "Show me trends in audit scores over time"  
> "Which domains have the most issues?"  
> "Generate a weekly analytics health report"

Get quick summaries for stakeholder updates.

---

## Features

### Natural Language Interface
Ask questions the way you'd ask a colleague. The AI understands context and translates your questions into the right API calls.

### Available Data Points

| Category | What You Can Query |
|----------|-------------------|
| **Audit Runs** | Status, scores, page counts, timing, pass/fail rates |
| **Web Journeys** | Status, action counts, failures, screenshots |
| **Tag Inventory** | Google Analytics, Adobe Analytics, GTM, Facebook Pixel, LinkedIn, TikTok, and 200+ more |
| **Cookie Inventory** | Names, domains, security flags, SameSite, expiration |
| **Accessibility** | WCAG issues by severity (critical, serious, moderate, minor) |
| **Rule Results** | Custom validation rule pass/fail status |
| **Page Data** | Titles, URLs, load times, tag/cookie counts |
| **Network Requests** | Third-party calls, status codes, content types |

---

## Quick Start

### Prerequisites

- Node.js 18+
- npm or yarn
- ObservePoint API key (get from https://app.observepoint.com/my-profile)
- OpenAI API key (get from https://platform.openai.com/api-keys)

### Setup the Chatbot

```bash
# Navigate to chatbot directory
cd chatbot

# Install dependencies
npm install

# Run the development server
npm run dev
```

Open http://localhost:3000 to use the chatbot.

**Note:** API keys are entered directly in the UI - no environment files needed! Your keys are stored only in browser memory and never saved to disk or sent to any server except OpenAI and ObservePoint directly.

### Setup the MCP Server (for IDE integration)

```bash
# Navigate to MCP server directory
cd mcp-server

# Install dependencies
npm install

# Build the server
npm run build
```

#### Configure in Windsurf/Cursor

Add to your MCP settings (usually in `~/.codeium/windsurf/mcp_config.json`):

```json
{
  "mcpServers": {
    "observepoint": {
      "command": "node",
      "args": ["/absolute/path/to/mcp-server/dist/index.js"],
      "env": {
        "OBSERVEPOINT_API_KEY": "your-api-key-here"
      }
    }
  }
}
```

---

## How It Works

### The Chatbot

1. You type a question in natural language
2. The question is sent to OpenAI's GPT-5 with function calling enabled
3. GPT-5 decides which ObservePoint API calls are needed to answer your question
4. The chatbot executes those API calls against your ObservePoint account
5. GPT-5 formats the results into a human-readable response
6. You see the answer in the chat interface

### The MCP Server

The MCP (Model Context Protocol) server allows AI assistants in your IDE to directly access ObservePoint data. When you're coding and need to check something about your analytics implementation, you can ask right from your editor.

---

## Example Conversations

### Checking Audit Health

**You:** How are my audits doing?

**Assistant:** I checked your recent audit runs. Here's a summary:

| Audit | Status | Score | Pages | Last Run |
|-------|--------|-------|-------|----------|
| Main Website | ✅ Completed | 94% | 1,247 | 2 hours ago |
| Mobile App | ✅ Completed | 87% | 523 | 5 hours ago |
| Checkout Flow | ⚠️ Completed with warnings | 72% | 89 | 1 day ago |

The Checkout Flow audit has a lower score. Would you like me to show you what issues were found?

---

### Cookie Compliance Check

**You:** Show me cookies that might be a GDPR concern

**Assistant:** I found several cookies that may need attention for GDPR compliance:

**Third-party cookies without consent:**
- `_fbp` (Facebook) - 90 day expiration, found on 234 pages
- `_gcl_au` (Google Ads) - 90 day expiration, found on 189 pages

**Cookies missing security flags:**
- `session_id` - Missing `Secure` flag
- `user_prefs` - Missing `SameSite` attribute

**Long-lived cookies (>1 year):**
- `_ga` - 2 year expiration
- `persistent_id` - 10 year expiration

Would you like me to export a full cookie inventory report?

---

### Tag Discovery

**You:** What analytics tags do we have on the checkout pages?

**Assistant:** I found the following tags on your checkout pages:

**Analytics:**
- Google Analytics 4 (GA4) - Property ID: G-XXXXXXXX
- Adobe Analytics - Report Suite: mycompany-prod

**Marketing:**
- Facebook Pixel - ID: 123456789
- Google Ads Conversion - ID: AW-XXXXXXXXX
- LinkedIn Insight Tag

**Tag Management:**
- Google Tag Manager - Container: GTM-XXXXXX

Note: I noticed GA4 is missing on 3 checkout pages. Would you like me to show you which ones?

---

## MCP Server Tools

The MCP server exposes these tools for IDE integration:

| Tool | Description |
|------|-------------|
| `get_recent_audit_runs` | Get recent audit run statuses and scores |
| `list_audits` | List all configured audits |
| `get_audit_details` | Get details for a specific audit |
| `run_audit` | Trigger an audit to run immediately |
| `get_journey_statuses` | Get web journey run statuses |
| `list_journeys` | List all configured journeys |
| `run_journey` | Trigger a journey to run immediately |
| `get_tag_inventory` | Get tag inventory across sites |
| `get_tags_by_category` | Get tags grouped by category |
| `get_cookie_inventory` | Get cookie inventory for compliance |
| `get_popular_cookies` | Get most common cookies |
| `get_accessibility_issues` | Get accessibility issues by severity |
| `get_rule_results` | Get validation rule results |
| `get_triggered_alerts` | Get triggered alerts |
| `get_audited_pages` | Get audited page information |
| `get_network_requests` | Get captured network requests |
| `list_folders` | List organization folders |
| `get_account_usage` | Get account usage statistics |
| `query_grid` | Execute custom Grid API queries |
| `get_grid_schema` | Get available columns for an entity |

---

## Architecture

```
┌─────────────────┐     ┌──────────────────┐     ┌─────────────────┐
│                 │     │                  │     │                 │
│  Chatbot UI     │────▶│  OpenAI GPT-5    │────▶│  ObservePoint   │
│  (Next.js)      │     │  (Function Call) │     │  API            │
│                 │     │                  │     │                 │
└─────────────────┘     └──────────────────┘     └─────────────────┘

┌─────────────────┐     ┌──────────────────┐     ┌─────────────────┐
│                 │     │                  │     │                 │
│  IDE (Windsurf) │────▶│  MCP Server      │────▶│  ObservePoint   │
│                 │     │  (stdio)         │     │  API            │
│                 │     │                  │     │                 │
└─────────────────┘     └──────────────────┘     └─────────────────┘
```

---

## API Reference

This project uses the ObservePoint API:
- **Grid API** (v3) - Flexible data retrieval with filtering and sorting
- **Management API** (v3) - Audit and journey configuration
- **Legacy API** (v2) - Running audits and journeys

See https://api-docs.observepoint.com/ for full documentation.

---

## Troubleshooting

### "API key not configured"
Make sure you've set both `OPENAI_API_KEY` and `OBSERVEPOINT_API_KEY` in your `.env.local` file.

### "No results found"
- Verify your ObservePoint API key has access to the data you're querying
- Check that you have audits configured and that they have run at least once

### MCP Server not connecting
- Ensure the path in your MCP config is absolute
- Check that you've run `npm run build` in the mcp-server directory
- Verify the `OBSERVEPOINT_API_KEY` environment variable is set correctly

---

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

MIT
