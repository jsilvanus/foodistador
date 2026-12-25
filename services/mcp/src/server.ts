import { generatedMcp } from "./generated-tools.js";

type JsonObject = Record<string, unknown>;

interface DispatchTool {
  name: string;
  operationId: string;
  description: string;
  readOnly: boolean;
  confirmation: string;
  method: string;
  pathTemplate: string;
  parameters: Array<{
    name: string;
    operationParameter: string;
    location: "path" | "query" | "header" | "body";
  }>;
  inputSchema: JsonObject;
}

interface DispatchResource {
  name: string;
  uriTemplate: string;
  operationId: string;
  description: string;
  method: string;
  pathTemplate: string;
}

export interface MpcApiOptions {
  baseUrl?: string;
  fetchImpl?: typeof fetch;
}

function safeArgs(tool: DispatchTool, argumentsValue: unknown): JsonObject {
  if (
    argumentsValue === undefined ||
    argumentsValue === null ||
    typeof argumentsValue !== "object" ||
    Array.isArray(argumentsValue)
  ) {
    return {};
  }
  const input = argumentsValue as JsonObject;
  const output: JsonObject = {};
  const properties =
    typeof tool.inputSchema.properties === "object" && tool.inputSchema.properties !== null
      ? (tool.inputSchema.properties as JsonObject)
      : {};
  for (const [name, schemaValue] of Object.entries(properties)) {
    if (Object.prototype.hasOwnProperty.call(input, name)) {
      output[name] = input[name];
    } else if (
      typeof schemaValue === "object" &&
      schemaValue !== null &&
      "default" in (schemaValue as JsonObject)
    ) {
      output[name] = (schemaValue as JsonObject).default;
    }
  }
  return output;
}

export function findTool(operationId: string): DispatchTool | undefined {
  return (generatedMcp.tools as unknown as readonly DispatchTool[]).find(
    (tool) => tool.operationId === operationId,
  );
}

export function dispatchOperation(
  operationId: string,
  argumentsValue: unknown = {},
): {
  method: string;
  urlPath: string;
  headers: Record<string, string>;
  body?: unknown;
} {
  const tool = findTool(operationId);
  if (!tool) {
    throw new Error(`Unknown operationId: ${operationId}`);
  }
  if ((tool.confirmation as string) === "required") {
    const args = argumentsValue as JsonObject;
    if (args?.confirm !== true) {
      throw new Error(`Explicit confirmation is required for destructive operation ${operationId}`);
    }
  }

  const args = safeArgs(tool, argumentsValue);
  let urlPath = tool.pathTemplate;
  const headers: Record<string, string> = {};
  const query = new URLSearchParams();
  let body: unknown;
  let bodyProperties: JsonObject | undefined;

  for (const parameter of tool.parameters) {
    const value = args[parameter.name];
    if (value === undefined || value === null) continue;
    if (parameter.location === "path") {
      urlPath = urlPath.replace(
        `{${parameter.operationParameter}}`,
        encodeURIComponent(String(value)),
      );
    } else if (parameter.location === "query") {
      if (Array.isArray(value)) {
        for (const item of value) query.append(parameter.operationParameter, String(item));
      } else {
        query.set(parameter.operationParameter, String(value));
      }
    } else if (parameter.location === "header") {
      headers[parameter.operationParameter] = String(value);
    } else if (parameter.location === "body") {
      if (parameter.operationParameter === "body") {
        body = value;
      } else {
        bodyProperties ??= {};
        bodyProperties[parameter.operationParameter] = value;
      }
    }
  }

  if (bodyProperties) body = bodyProperties;
  const suffix = query.toString();
  if (suffix) urlPath = `${urlPath}?${suffix}`;

  return {
    method: tool.method,
    urlPath,
    headers,
    ...(body !== undefined ? { body } : {}),
  };
}

export async function callApplicationApi(
  operationId: string,
  argumentsValue: unknown = {},
  options: MpcApiOptions = {},
): Promise<unknown> {
  const dispatch = dispatchOperation(operationId, argumentsValue);
  const baseUrl =
    options.baseUrl ??
    process.env.FOODISTADOR_API_BASE_URL ??
    process.env.FOODISTADOR_API_URL ??
    "http://127.0.0.1:3000/api/v1";
  const fetchImpl = options.fetchImpl ?? fetch;
  const headers: Record<string, string> = {
    Accept: "application/json",
    ...dispatch.headers,
  };
  const init: RequestInit = {
    method: dispatch.method,
    headers,
  };
  if (dispatch.body !== undefined) {
    headers["Content-Type"] =
      dispatch.method === "PATCH" ? "application/merge-patch+json" : "application/json";
    init.body = JSON.stringify(dispatch.body);
  }
  const response = await fetchImpl(`${baseUrl.replace(/\/$/, "")}${dispatch.urlPath}`, init);
  const text = await response.text();
  let parsed: unknown = text;
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = text;
    }
  }
  if (!response.ok) {
    throw new Error(
      `Application API ${dispatch.method} ${dispatch.urlPath} failed (${response.status}): ${text}`,
    );
  }
  return parsed;
}

export function toolsList() {
  return (generatedMcp.tools as unknown as readonly DispatchTool[]).map((tool) => ({
    name: tool.name,
    description: tool.description,
    inputSchema: tool.inputSchema,
  }));
}

export function resourcesList() {
  return (generatedMcp.resources as unknown as readonly DispatchResource[]).map((resource) => ({
    uriTemplate: resource.uriTemplate,
    name: resource.name,
    description: resource.description,
    mimeType: "application/json",
  }));
}

export function resourceArguments(
  uri: string,
): { resource: DispatchResource; arguments: JsonObject } | undefined {
  for (const resource of generatedMcp.resources as unknown as readonly DispatchResource[]) {
    const escaped = resource.uriTemplate.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const names = [...resource.uriTemplate.matchAll(/\{([^}]+)\}/g)]
      .map((match) => match[1])
      .filter((name): name is string => Boolean(name));
    let pattern = escaped;
    for (const name of names) {
      pattern = pattern.replace(`\\{${name}\\}`, `([^/]+)`);
    }
    const match = new RegExp(`^${pattern}$`).exec(uri);
    if (!match) continue;
    const args: JsonObject = {};
    names.forEach((name, index) => {
      const value = match[index + 1];
      args[name] = decodeURIComponent(value === undefined ? "" : value);
    });
    return { resource, arguments: args };
  }
  return undefined;
}

export async function readResource(
  uri: string,
  options: MpcApiOptions = {},
): Promise<{ uri: string; mimeType: string; text: string }> {
  const resolved = resourceArguments(uri);
  if (!resolved) throw new Error(`Unknown MCP resource URI: ${uri}`);
  const data = await callApplicationApi(resolved.resource.operationId, resolved.arguments, options);
  return {
    uri,
    mimeType: "application/json",
    text: JSON.stringify(data, null, 2),
  };
}

export interface JsonRpcRequest {
  jsonrpc?: string;
  id?: string | number | null;
  method: string;
  params?: JsonObject;
}

export function createJsonRpcHandlers(options: MpcApiOptions = {}) {
  return {
    async handle(request: JsonRpcRequest): Promise<JsonObject | undefined> {
      const { id, method, params } = request;
      if (method === "notifications/initialized") return undefined;
      if (method === "initialize") {
        return {
          jsonrpc: "2.0",
          ...(id !== undefined ? { id } : {}),
          result: {
            protocolVersion:
              typeof params?.protocolVersion === "string" ? params.protocolVersion : "2024-11-05",
            capabilities: { tools: {}, resources: {} },
            serverInfo: {
              name: "foodistador-mcp",
              version: "0.1.0",
            },
          },
        };
      }
      if (method === "ping") {
        return {
          jsonrpc: "2.0",
          ...(id !== undefined ? { id } : {}),
          result: {},
        };
      }
      if (method === "tools/list") {
        return {
          jsonrpc: "2.0",
          ...(id !== undefined ? { id } : {}),
          result: { tools: toolsList() },
        };
      }
      if (method === "resources/list") {
        return {
          jsonrpc: "2.0",
          ...(id !== undefined ? { id } : {}),
          result: { resources: resourcesList() },
        };
      }
      if (method === "tools/call") {
        const name = typeof params?.name === "string" ? params.name : undefined;
        const tool = (generatedMcp.tools as unknown as readonly DispatchTool[]).find(
          (candidate) => candidate.name === name,
        );
        if (!tool) {
          return {
            jsonrpc: "2.0",
            ...(id !== undefined ? { id } : {}),
            error: { code: -32602, message: `Unknown MCP tool: ${name ?? ""}` },
          };
        }
        try {
          const data = await callApplicationApi(tool.operationId, params?.arguments, options);
          return {
            jsonrpc: "2.0",
            ...(id !== undefined ? { id } : {}),
            result: {
              content: [
                {
                  type: "text",
                  text: typeof data === "string" ? data : JSON.stringify(data, null, 2),
                },
              ],
            },
          };
        } catch (error) {
          return {
            jsonrpc: "2.0",
            ...(id !== undefined ? { id } : {}),
            result: {
              isError: true,
              content: [
                {
                  type: "text",
                  text: error instanceof Error ? error.message : String(error),
                },
              ],
            },
          };
        }
      }
      if (method === "resources/read") {
        const uri = typeof params?.uri === "string" ? params.uri : "";
        try {
          const resource = await readResource(uri, options);
          return {
            jsonrpc: "2.0",
            ...(id !== undefined ? { id } : {}),
            result: { contents: [resource] },
          };
        } catch (error) {
          return {
            jsonrpc: "2.0",
            ...(id !== undefined ? { id } : {}),
            error: {
              code: -32602,
              message: error instanceof Error ? error.message : String(error),
            },
          };
        }
      }
      return {
        jsonrpc: "2.0",
        ...(id !== undefined ? { id } : {}),
        error: { code: -32601, message: `Method not found: ${method}` },
      };
    },
  };
}
