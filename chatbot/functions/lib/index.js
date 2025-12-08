"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.api = void 0;
const https_1 = require("firebase-functions/v2/https");
const openai_1 = __importDefault(require("openai"));
const API_BASE_URL = 'https://api.observepoint.com';
// Create request function with dynamic API key
function createObservePointRequest(apiKey) {
    return async function observePointRequest(endpoint, options = {}) {
        const url = `${API_BASE_URL}${endpoint}`;
        const headers = {
            'Authorization': `api_key ${apiKey}`,
            'Content-Type': 'application/json',
            ...(options.headers || {}),
        };
        const response = await fetch(url, { ...options, headers });
        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`ObservePoint API error: ${response.status} - ${errorText}`);
        }
        return response.json();
    };
}
function createQueryGrid(observePointRequest) {
    return async function queryGrid(entity, columns, filters, sortBy, page = 0, size = 50) {
        const body = {
            columns: columns.map(columnId => ({ columnId })),
            page,
            size,
        };
        if (filters?.conditions?.length) {
            body.filters = filters;
        }
        if (sortBy?.length) {
            body.sortBy = sortBy;
        }
        return observePointRequest(`/v3/reports/grid/${entity}`, {
            method: 'POST',
            body: JSON.stringify(body),
        });
    };
}
function formatGridResponse(response) {
    const headers = response.metadata.headers.map(h => h.column.columnId);
    const rows = response.rows;
    if (rows.length === 0) {
        return 'No results found.';
    }
    let output = `Found ${response.metadata.pagination.totalCount} total results (showing ${rows.length}):\n\n`;
    rows.slice(0, 20).forEach((row, index) => {
        output += `**Result ${index + 1}:**\n`;
        headers.forEach((header, i) => {
            const value = row[i];
            const displayValue = value === null || value === undefined
                ? 'N/A'
                : Array.isArray(value)
                    ? JSON.stringify(value)
                    : String(value);
            const friendlyHeader = header.replace(/_/g, ' ').toLowerCase();
            output += `- ${friendlyHeader}: ${displayValue}\n`;
        });
        output += '\n';
    });
    if (rows.length > 20) {
        output += `\n... and ${rows.length - 20} more results.`;
    }
    return output;
}
// Define the tools/functions available to the AI for GPT-5.1 Responses API
const tools = [
    {
        type: 'function',
        name: 'get_recent_audit_runs',
        description: 'Get the most recent audit runs across all audits. Shows audit name, status, score, pages audited, and timing.',
        parameters: {
            type: 'object',
            properties: {
                limit: {
                    type: 'number',
                    description: 'Maximum number of results to return (default: 10)',
                },
            },
        },
    },
    {
        type: 'function',
        name: 'get_journey_statuses',
        description: 'Get the status of recent web journey runs. Shows journey name, status, action count, and any failures.',
        parameters: {
            type: 'object',
            properties: {
                limit: {
                    type: 'number',
                    description: 'Maximum number of results to return (default: 10)',
                },
            },
        },
    },
    {
        type: 'function',
        name: 'get_tag_inventory',
        description: 'Get an inventory of all tags (like Google Analytics, Adobe Analytics, GTM, Facebook Pixel, etc.) found across audited pages.',
        parameters: {
            type: 'object',
            properties: {
                limit: {
                    type: 'number',
                    description: 'Maximum number of results to return (default: 50)',
                },
                domain: {
                    type: 'string',
                    description: 'Optional domain to filter results (e.g., "example.com")',
                },
            },
        },
    },
    {
        type: 'function',
        name: 'get_cookie_inventory',
        description: 'Get an inventory of all cookies found across audited pages. Shows cookie name, domain, security settings, and expiration. Useful for privacy compliance audits (GDPR, CCPA).',
        parameters: {
            type: 'object',
            properties: {
                limit: {
                    type: 'number',
                    description: 'Maximum number of results to return (default: 50)',
                },
                domain: {
                    type: 'string',
                    description: 'Optional domain to filter results',
                },
            },
        },
    },
    {
        type: 'function',
        name: 'get_accessibility_issues',
        description: 'Get accessibility issues found during audits. Can filter by severity. Useful for WCAG compliance.',
        parameters: {
            type: 'object',
            properties: {
                limit: {
                    type: 'number',
                    description: 'Maximum number of results to return (default: 50)',
                },
                severity: {
                    type: 'string',
                    description: 'Optional severity filter: "critical", "serious", "moderate", or "minor"',
                },
            },
        },
    },
    {
        type: 'function',
        name: 'get_rule_results',
        description: 'Get results from tag and variable validation rules. Can filter by status (pass/fail). Use this to check if analytics implementation meets standards.',
        parameters: {
            type: 'object',
            properties: {
                limit: {
                    type: 'number',
                    description: 'Maximum number of results to return (default: 50)',
                },
                status: {
                    type: 'string',
                    description: 'Optional status filter: "pass" or "fail"',
                },
            },
        },
    },
    {
        type: 'function',
        name: 'get_audited_pages',
        description: 'Get information about pages that have been audited, including page title, URL, load time, and tag/cookie counts.',
        parameters: {
            type: 'object',
            properties: {
                limit: {
                    type: 'number',
                    description: 'Maximum number of results to return (default: 50)',
                },
                domain: {
                    type: 'string',
                    description: 'Optional domain to filter results',
                },
            },
        },
    },
    {
        type: 'function',
        name: 'list_audits',
        description: 'List all configured web audits in the ObservePoint account.',
        parameters: {
            type: 'object',
            properties: {},
        },
    },
    {
        type: 'function',
        name: 'list_journeys',
        description: 'List all configured web journeys in the ObservePoint account.',
        parameters: {
            type: 'object',
            properties: {},
        },
    },
    {
        type: 'function',
        name: 'get_account_usage',
        description: 'Get account usage statistics, including page credits used and remaining.',
        parameters: {
            type: 'object',
            properties: {},
        },
    },
];
// Create execute tool function with API clients
function createExecuteTool(queryGrid, observePointRequest) {
    return async function executeTool(name, args) {
        try {
            switch (name) {
                case 'get_recent_audit_runs': {
                    const limit = args?.limit || 10;
                    const response = await queryGrid('web-audit-runs', ['AUDIT_RUN_ID', 'AUDIT_NAME', 'AUDIT_RUN_COMPLETION_STATUS', 'RUN_STARTED_AT', 'RUN_COMPLETED_AT', 'AUDIT_PAGES_SCANNED', 'RUN_DURATION'], undefined, [{ columnIndex: 3, sortDesc: true }], 0, limit);
                    return formatGridResponse(response);
                }
                case 'get_journey_statuses': {
                    const limit = args?.limit || 10;
                    const response = await queryGrid('web-journey-runs', ['WEB_JOURNEY_RUN_ID', 'WEB_JOURNEY_NAME', 'WJ_RUN_STATUS', 'RUN_STARTED_AT', 'RUN_COMPLETED_AT', 'ACTIONS_EXECUTED_COUNT', 'HAS_ACTIONS_FAILURE', 'FAILED_ACTION_NAME', 'FAILED_ACTION_ERROR'], undefined, [{ columnIndex: 3, sortDesc: true }], 0, limit);
                    return formatGridResponse(response);
                }
                case 'get_tag_inventory': {
                    const limit = args?.limit || 50;
                    const domain = args?.domain;
                    const filters = domain ? {
                        conditionsMatchMode: 'all',
                        conditions: [{
                                filteredColumn: { columnId: 'FINAL_PAGE_URL_BASE_DOMAIN' },
                                operator: 'string_contains',
                                arg: domain,
                                wildcardStart: true,
                                wildcardEnd: true,
                            }],
                    } : undefined;
                    const response = await queryGrid('tags', ['TAG_VENDOR_NAME', 'TAG_CATEGORY_NAME', 'TAG_ACCOUNT', 'FINAL_PAGE_URL', 'AUDIT_NAME', 'RUN_STARTED_AT'], filters, undefined, 0, limit);
                    return formatGridResponse(response);
                }
                case 'get_cookie_inventory': {
                    const limit = args?.limit || 50;
                    const domain = args?.domain;
                    const filters = domain ? {
                        conditionsMatchMode: 'all',
                        conditions: [{
                                filteredColumn: { columnId: 'COOKIE_DOMAIN' },
                                operator: 'string_contains',
                                arg: domain,
                                wildcardStart: true,
                                wildcardEnd: true,
                            }],
                    } : undefined;
                    const response = await queryGrid('cookies', ['COOKIE_NAME', 'COOKIE_DOMAIN', 'COOKIE_PATH', 'COOKIE_SECURE', 'COOKIE_HTTP_ONLY', 'COOKIE_SAME_SITE', 'COOKIE_DURATION', 'COOKIE_PARTY_TYPE', 'FINAL_PAGE_URL', 'AUDIT_NAME'], filters, undefined, 0, limit);
                    return formatGridResponse(response);
                }
                case 'get_accessibility_issues': {
                    const limit = args?.limit || 50;
                    const severity = args?.severity;
                    const filters = severity ? {
                        conditionsMatchMode: 'all',
                        conditions: [{
                                filteredColumn: { columnId: 'ACCESSIBILITY_ISSUE_IMPACT' },
                                operator: 'string_contains',
                                arg: severity,
                                wildcardStart: false,
                                wildcardEnd: false,
                            }],
                    } : undefined;
                    const response = await queryGrid('accessibility-issues', ['ACCESSIBILITY_ISSUE_TYPE', 'ACCESSIBILITY_ISSUE_IMPACT', 'ACCESSIBILITY_ISSUE_DESCRIPTION', 'WCAG_CRITERIA', 'FINAL_PAGE_URL', 'AUDIT_NAME', 'RUN_STARTED_AT'], filters, undefined, 0, limit);
                    return formatGridResponse(response);
                }
                case 'get_rule_results': {
                    const limit = args?.limit || 50;
                    const status = args?.status;
                    const filters = status ? {
                        conditionsMatchMode: 'all',
                        conditions: [{
                                filteredColumn: { columnId: 'RULE_RESULT' },
                                operator: 'string_contains',
                                arg: status,
                                wildcardStart: false,
                                wildcardEnd: false,
                            }],
                    } : undefined;
                    const response = await queryGrid('rules', ['RULE_NAME', 'RULE_RESULT', 'CONFIGURED_TAGS', 'AUDIT_NAME', 'RUN_STARTED_AT'], filters, undefined, 0, limit);
                    return formatGridResponse(response);
                }
                case 'get_audited_pages': {
                    const limit = args?.limit || 50;
                    const domain = args?.domain;
                    const filters = domain ? {
                        conditionsMatchMode: 'all',
                        conditions: [{
                                filteredColumn: { columnId: 'FINAL_PAGE_URL_BASE_DOMAIN' },
                                operator: 'string_contains',
                                arg: domain,
                                wildcardStart: true,
                                wildcardEnd: true,
                            }],
                    } : undefined;
                    const response = await queryGrid('pages', ['PAGE_TITLE', 'FINAL_PAGE_URL', 'PAGE_LOAD_TIME', 'PAGE_SIZE', 'FINAL_PAGE_STATUS_CODE', 'AUDIT_NAME', 'RUN_STARTED_AT'], filters, undefined, 0, limit);
                    return formatGridResponse(response);
                }
                case 'list_audits': {
                    const response = await observePointRequest('/v3/web-audits?page=0&size=50');
                    return JSON.stringify(response, null, 2);
                }
                case 'list_journeys': {
                    const response = await observePointRequest('/v3/web-journeys?page=0&size=50');
                    return JSON.stringify(response, null, 2);
                }
                case 'get_account_usage': {
                    const response = await observePointRequest('/v3/account-usage');
                    return JSON.stringify(response, null, 2);
                }
                default:
                    return `Unknown tool: ${name}`;
            }
        }
        catch (error) {
            return `Error executing ${name}: ${error instanceof Error ? error.message : 'Unknown error'}`;
        }
    };
}
const SYSTEM_PROMPT = `You are an expert analytics assistant for ObservePoint, a platform that helps organizations ensure their web analytics, tag management, and data collection are working correctly.

You help analytics professionals by:
1. Checking the status of their web audits and journeys
2. Analyzing tag deployments (Google Analytics, Adobe Analytics, GTM, Facebook Pixel, etc.)
3. Reviewing cookie compliance for GDPR/CCPA
4. Identifying accessibility issues (WCAG compliance)
5. Checking if validation rules are passing or failing
6. Providing insights about their analytics implementation

When responding:
- Be concise but thorough
- Use markdown formatting for better readability
- Highlight important findings (issues, failures, etc.)
- Provide actionable recommendations when appropriate
- If data shows problems, explain what they mean and suggest next steps

You have access to the user's ObservePoint data through various tools. Use them to answer questions about their analytics implementation.`;
// Firebase Function for chat API
exports.api = (0, https_1.onRequest)({ cors: true }, async (req, res) => {
    if (req.method !== 'POST') {
        res.status(405).json({ error: 'Method not allowed' });
        return;
    }
    // Check if this is the chat endpoint
    if (!req.path.includes('/chat')) {
        res.status(404).json({ error: 'Not found' });
        return;
    }
    try {
        const { messages, openaiKey, observepointKey } = req.body;
        if (!openaiKey) {
            res.status(400).json({ error: 'OpenAI API key not provided. Please enter your API key in the settings.' });
            return;
        }
        if (!observepointKey) {
            res.status(400).json({ error: 'ObservePoint API key not provided. Please enter your API key in the settings.' });
            return;
        }
        // Create OpenAI client with user's key
        const openai = new openai_1.default({ apiKey: openaiKey });
        // Create ObservePoint API functions with user's key
        const observePointRequest = createObservePointRequest(observepointKey);
        const queryGrid = createQueryGrid(observePointRequest);
        const executeTool = createExecuteTool(queryGrid, observePointRequest);
        // Build input for GPT-5.1 Responses API
        const userMessage = messages[messages.length - 1]?.content || '';
        // Initial call to OpenAI using the Responses API for GPT-5.1
        let response = await openai.responses.create({
            model: 'gpt-5.1',
            input: `${SYSTEM_PROMPT}\n\nUser question: ${userMessage}`,
            tools,
            reasoning: { effort: 'medium' },
        });
        // Handle tool calls in a loop
        while (response.output && Array.isArray(response.output)) {
            const toolCalls = response.output.filter((item) => item.type === 'function_call');
            if (toolCalls.length === 0)
                break;
            const toolResults = [];
            // Execute all tool calls
            for (const toolCall of toolCalls) {
                const args = JSON.parse(toolCall.arguments || '{}');
                const result = await executeTool(toolCall.name, args);
                toolResults.push({
                    type: 'function_call_output',
                    call_id: toolCall.call_id,
                    output: result,
                });
            }
            // Get the next response with tool results
            response = await openai.responses.create({
                model: 'gpt-5.1',
                input: toolResults,
                previous_response_id: response.id,
                tools,
                reasoning: { effort: 'medium' },
            });
        }
        // Extract the text output
        let outputText = '';
        if (response.output_text) {
            outputText = response.output_text;
        }
        else if (response.output && Array.isArray(response.output)) {
            const textOutput = response.output.find((item) => item.type === 'message' || item.type === 'text');
            outputText = textOutput?.content || textOutput?.text || 'I was unable to generate a response.';
        }
        res.json({
            content: outputText || 'I was unable to generate a response.',
        });
    }
    catch (error) {
        console.error('Chat API error:', error);
        // Provide specific error messages based on the error type
        let errorMessage = 'Unknown error';
        if (error instanceof Error) {
            errorMessage = error.message;
            // Check for OpenAI-specific errors
            if (error.message.includes('401') || error.message.includes('Incorrect API key') || error.message.includes('invalid_api_key')) {
                errorMessage = 'OpenAI API key is invalid. Please check your OpenAI API key and try again.';
            }
            else if (error.message.includes('429')) {
                errorMessage = 'OpenAI rate limit exceeded. Please wait a moment and try again.';
            }
            else if (error.message.includes('ObservePoint API error: 401') || error.message.includes('ObservePoint API error: 403')) {
                errorMessage = 'ObservePoint API key is invalid. Please check your ObservePoint API key and try again.';
            }
            else if (error.message.includes('ObservePoint API error')) {
                errorMessage = `ObservePoint API error: ${error.message}`;
            }
        }
        // Check for error status/code properties (OpenAI SDK errors)
        if (error?.status === 401 || error?.code === 'invalid_api_key') {
            errorMessage = 'OpenAI API key is invalid. Please check your OpenAI API key and try again.';
        }
        res.status(500).json({ error: errorMessage });
    }
});
//# sourceMappingURL=index.js.map