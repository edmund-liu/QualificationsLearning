import type { IntegrationConfig } from "../config";

/**
 * Integrations framework — extension point.
 *
 * Integrations are configured and stored today (admin panel → Integrations),
 * and enabled ones are already surfaced to the AI in its system prompt.
 * The next step is executing them as tools during a conversation:
 *
 *   1. Implement IntegrationExecutor for each IntegrationConfig["type"]
 *      (e.g. a REST executor that calls `${baseUrl}${path}` with the stored
 *      API key, a database executor behind a read-only query allowlist).
 *   2. In app/api/chat, advertise enabled integrations to the model as tools
 *      (Claude tool-use / OpenAI function-calling) and loop: model requests a
 *      tool call → executor runs it → result goes back to the model.
 *
 * This is how the AI employee looks up orders, checks stock, books
 * appointments, or queries internal systems.
 */

export interface IntegrationCall {
  integration: IntegrationConfig;
  /** Operation requested by the model, e.g. "GET /orders/123" */
  operation: string;
  args: Record<string, unknown>;
}

export interface IntegrationExecutor {
  type: IntegrationConfig["type"];
  execute(call: IntegrationCall): Promise<unknown>;
}
