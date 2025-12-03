/**
 * ObservePoint API Client
 * Handles all HTTP requests to the ObservePoint API
 */

const API_BASE_URL = "https://api.observepoint.com";

export interface ObservePointConfig {
  apiKey: string;
}

export interface PaginationInfo {
  totalCount: number;
  totalPageCount: number;
  pageSize: number;
  currentPageSize: number;
  currentPageNumber: number;
}

export interface GridResponse {
  metadata: {
    headers: Array<{ column: { columnId: string } }>;
    pagination: PaginationInfo;
  };
  rows: any[][];
}

export interface AuditRun {
  id: number;
  auditId: number;
  auditName: string;
  status: string;
  startedAt: string;
  completedAt: string;
  pagesAudited: number;
  score: number;
}

export interface WebAudit {
  id: number;
  name: string;
  folderId: number;
  startingUrl: string;
  schedule: any;
  createdAt: string;
  updatedAt: string;
}

export interface WebJourney {
  id: number;
  name: string;
  folderId: number;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export class ObservePointClient {
  private apiKey: string;

  constructor(config: ObservePointConfig) {
    this.apiKey = config.apiKey;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${API_BASE_URL}${endpoint}`;
    const headers: Record<string, string> = {
      Authorization: `api_key ${this.apiKey}`,
      "Content-Type": "application/json",
      ...((options.headers as Record<string, string>) || {}),
    };

    const response = await fetch(url, {
      ...options,
      headers,
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(
        `ObservePoint API error: ${response.status} ${response.statusText} - ${errorText}`
      );
    }

    return response.json();
  }

  // ============ GRID API METHODS ============

  /**
   * Query the Grid API for flexible data retrieval
   */
  async queryGrid(
    entity: string,
    columns: string[],
    filters?: {
      conditionsMatchMode?: "all" | "any";
      conditions?: Array<{
        columnId: string;
        operator: string;
        arg?: any;
        wildcardStart?: boolean;
        wildcardEnd?: boolean;
      }>;
    },
    sortBy?: Array<{ columnIndex: number; sortDesc: boolean }>,
    page: number = 0,
    size: number = 100
  ): Promise<GridResponse> {
    const body: any = {
      columns: columns.map((columnId) => ({ columnId })),
      page,
      size,
    };

    if (filters?.conditions?.length) {
      body.filters = {
        conditionsMatchMode: filters.conditionsMatchMode || "all",
        conditions: filters.conditions.map((c) => ({
          filteredColumn: { columnId: c.columnId },
          operator: c.operator,
          arg: c.arg,
          wildcardStart: c.wildcardStart,
          wildcardEnd: c.wildcardEnd,
        })),
      };
    }

    if (sortBy?.length) {
      body.sortBy = sortBy;
    }

    return this.request<GridResponse>(`/v3/reports/grid/${entity}`, {
      method: "POST",
      body: JSON.stringify(body),
    });
  }

  /**
   * Get schema for a grid entity
   */
  async getGridSchema(entity: string): Promise<any> {
    return this.request(`/v3/reports/grid/${entity}/schema`);
  }

  // ============ AUDIT METHODS ============

  /**
   * List all web audits
   */
  async listAudits(page: number = 0, size: number = 50): Promise<any> {
    return this.request(`/v3/web-audits?page=${page}&size=${size}`);
  }

  /**
   * Get a specific audit by ID
   */
  async getAudit(auditId: number): Promise<any> {
    return this.request(`/v3/web-audits/${auditId}`);
  }

  /**
   * Get audit runs for a specific audit
   */
  async getAuditRuns(
    auditId: number,
    page: number = 0,
    size: number = 20
  ): Promise<any> {
    return this.request(
      `/v3/web-audits/${auditId}/runs?page=${page}&size=${size}`
    );
  }

  /**
   * Get recent audit runs across all audits using Grid API
   */
  async getRecentAuditRuns(limit: number = 20): Promise<GridResponse> {
    return this.queryGrid(
      "web-audit-runs",
      [
        "AUDIT_RUN_ID",
        "AUDIT_NAME",
        "AUDIT_RUN_STATUS",
        "AUDIT_RUN_STARTED_AT",
        "AUDIT_RUN_COMPLETED_AT",
        "AUDIT_RUN_PAGE_COUNT",
        "AUDIT_RUN_SCORE",
      ],
      undefined,
      [{ columnIndex: 3, sortDesc: true }], // Sort by started_at desc
      0,
      limit
    );
  }

  /**
   * Run an audit immediately
   */
  async runAudit(auditId: number): Promise<any> {
    return this.request(`/v2/web-audits/${auditId}/runs`, {
      method: "POST",
    });
  }

  // ============ JOURNEY METHODS ============

  /**
   * List all web journeys
   */
  async listJourneys(page: number = 0, size: number = 50): Promise<any> {
    return this.request(`/v3/web-journeys?page=${page}&size=${size}`);
  }

  /**
   * Get journey run statuses using Grid API
   */
  async getJourneyStatuses(limit: number = 20): Promise<GridResponse> {
    return this.queryGrid(
      "web-journey-runs",
      [
        "WEB_JOURNEY_RUN_ID",
        "WEB_JOURNEY_NAME",
        "WEB_JOURNEY_RUN_STATUS",
        "WEB_JOURNEY_RUN_STARTED_AT",
        "WEB_JOURNEY_RUN_COMPLETED_AT",
        "WEB_JOURNEY_RUN_ACTION_COUNT",
        "WEB_JOURNEY_RUN_FAILURE_COUNT",
      ],
      undefined,
      [{ columnIndex: 3, sortDesc: true }],
      0,
      limit
    );
  }

  /**
   * Run a journey immediately
   */
  async runJourney(journeyId: number): Promise<any> {
    return this.request(`/v2/web-journeys/${journeyId}/runs`, {
      method: "POST",
    });
  }

  // ============ TAG METHODS ============

  /**
   * Get tag inventory across all audits
   */
  async getTagInventory(
    limit: number = 100,
    domain?: string
  ): Promise<GridResponse> {
    const filters = domain
      ? {
          conditionsMatchMode: "all" as const,
          conditions: [
            {
              columnId: "FINAL_PAGE_URL_BASE_DOMAIN",
              operator: "string_contains",
              arg: domain,
              wildcardStart: true,
              wildcardEnd: true,
            },
          ],
        }
      : undefined;

    return this.queryGrid(
      "tags",
      [
        "TAG_VENDOR_NAME",
        "TAG_CATEGORY",
        "TAG_ACCOUNT_ID",
        "FINAL_PAGE_URL",
        "AUDIT_NAME",
        "AUDIT_RUN_STARTED_AT",
      ],
      filters,
      undefined,
      0,
      limit
    );
  }

  /**
   * Get tags grouped by category
   */
  async getTagsByCategory(limit: number = 100): Promise<GridResponse> {
    return this.queryGrid(
      "tags",
      ["TAG_CATEGORY", "TAG_VENDOR_NAME", "TAG_COUNT"],
      undefined,
      undefined,
      0,
      limit
    );
  }

  // ============ COOKIE METHODS ============

  /**
   * Get cookie inventory
   */
  async getCookieInventory(
    limit: number = 100,
    domain?: string
  ): Promise<GridResponse> {
    const filters = domain
      ? {
          conditionsMatchMode: "all" as const,
          conditions: [
            {
              columnId: "COOKIE_DOMAIN",
              operator: "string_contains",
              arg: domain,
              wildcardStart: true,
              wildcardEnd: true,
            },
          ],
        }
      : undefined;

    return this.queryGrid(
      "cookies",
      [
        "COOKIE_NAME",
        "COOKIE_DOMAIN",
        "COOKIE_PATH",
        "COOKIE_SECURE",
        "COOKIE_HTTP_ONLY",
        "COOKIE_SAME_SITE",
        "COOKIE_EXPIRATION_DAYS",
        "FINAL_PAGE_URL",
        "AUDIT_NAME",
      ],
      filters,
      undefined,
      0,
      limit
    );
  }

  /**
   * Get most common cookies
   */
  async getPopularCookies(limit: number = 50): Promise<GridResponse> {
    return this.queryGrid(
      "cookies",
      ["COOKIE_NAME", "COOKIE_DOMAIN", "COOKIE_PAGE_COUNT"],
      undefined,
      [{ columnIndex: 2, sortDesc: true }],
      0,
      limit
    );
  }

  // ============ ACCESSIBILITY METHODS ============

  /**
   * Get accessibility issues
   */
  async getAccessibilityIssues(
    limit: number = 100,
    severity?: string
  ): Promise<GridResponse> {
    const filters = severity
      ? {
          conditionsMatchMode: "all" as const,
          conditions: [
            {
              columnId: "ACCESSIBILITY_ISSUE_SEVERITY",
              operator: "string_contains",
              arg: severity,
              wildcardStart: false,
              wildcardEnd: false,
            },
          ],
        }
      : undefined;

    return this.queryGrid(
      "accessibility-issues",
      [
        "ACCESSIBILITY_ISSUE_CODE",
        "ACCESSIBILITY_ISSUE_SEVERITY",
        "ACCESSIBILITY_ISSUE_MESSAGE",
        "FINAL_PAGE_URL",
        "AUDIT_NAME",
        "AUDIT_RUN_STARTED_AT",
      ],
      filters,
      undefined,
      0,
      limit
    );
  }

  // ============ RULE METHODS ============

  /**
   * Get rule results
   */
  async getRuleResults(
    limit: number = 100,
    status?: "pass" | "fail"
  ): Promise<GridResponse> {
    const filters = status
      ? {
          conditionsMatchMode: "all" as const,
          conditions: [
            {
              columnId: "RULE_RESULT_STATUS",
              operator: "string_contains",
              arg: status,
              wildcardStart: false,
              wildcardEnd: false,
            },
          ],
        }
      : undefined;

    return this.queryGrid(
      "rule-results",
      [
        "RULE_NAME",
        "RULE_RESULT_STATUS",
        "RULE_RESULT_MESSAGE",
        "FINAL_PAGE_URL",
        "AUDIT_NAME",
        "AUDIT_RUN_STARTED_AT",
      ],
      filters,
      undefined,
      0,
      limit
    );
  }

  // ============ ALERT METHODS ============

  /**
   * Get triggered alerts
   */
  async getTriggeredAlerts(page: number = 0, size: number = 50): Promise<any> {
    return this.request(`/v3/triggered-alerts?page=${page}&size=${size}`);
  }

  // ============ PAGE METHODS ============

  /**
   * Get audited pages
   */
  async getAuditedPages(
    limit: number = 100,
    domain?: string
  ): Promise<GridResponse> {
    const filters = domain
      ? {
          conditionsMatchMode: "all" as const,
          conditions: [
            {
              columnId: "FINAL_PAGE_URL_BASE_DOMAIN",
              operator: "string_contains",
              arg: domain,
              wildcardStart: true,
              wildcardEnd: true,
            },
          ],
        }
      : undefined;

    return this.queryGrid(
      "pages",
      [
        "PAGE_TITLE",
        "FINAL_PAGE_URL",
        "PAGE_LOAD_TIME_MS",
        "PAGE_TAG_COUNT",
        "PAGE_COOKIE_COUNT",
        "AUDIT_NAME",
        "AUDIT_RUN_STARTED_AT",
      ],
      filters,
      undefined,
      0,
      limit
    );
  }

  // ============ NETWORK REQUESTS ============

  /**
   * Get network requests
   */
  async getNetworkRequests(
    limit: number = 100,
    domain?: string
  ): Promise<GridResponse> {
    const filters = domain
      ? {
          conditionsMatchMode: "all" as const,
          conditions: [
            {
              columnId: "NETWORK_REQUEST_URL_DOMAIN",
              operator: "string_contains",
              arg: domain,
              wildcardStart: true,
              wildcardEnd: true,
            },
          ],
        }
      : undefined;

    return this.queryGrid(
      "network-requests",
      [
        "NETWORK_REQUEST_URL",
        "NETWORK_REQUEST_METHOD",
        "NETWORK_REQUEST_STATUS_CODE",
        "NETWORK_REQUEST_CONTENT_TYPE",
        "FINAL_PAGE_URL",
        "AUDIT_NAME",
      ],
      filters,
      undefined,
      0,
      limit
    );
  }

  // ============ FOLDERS ============

  /**
   * List folders
   */
  async listFolders(): Promise<any> {
    return this.request(`/v2/folders`);
  }

  // ============ ACCOUNT ============

  /**
   * Get account usage
   */
  async getAccountUsage(): Promise<any> {
    return this.request(`/v3/account-usage`);
  }
}
