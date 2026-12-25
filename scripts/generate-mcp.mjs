import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import YAML from "yaml";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const openapiPath = path.join(repoRoot, "openapi", "openapi.yaml");
const mappingPath = path.join(repoRoot, "openapi", "mcp", "tools.yaml");
const jsonOutput = path.join(repoRoot, "openapi", "mcp", "generated-tools.json");
const tsOutput = path.join(repoRoot, "services", "mcp", "src", "generated-tools.ts");

export function readYaml(filePath) {
  return YAML.parse(fs.readFileSync(filePath, "utf8"));
}

function localRef(document, ref) {
  if (typeof ref !== "string" || !ref.startsWith("#/")) {
    throw new Error(`Unsupported non-local $ref: ${String(ref)}`);
  }
  let value = document;
  for (const segment of ref.slice(2).split("/")) {
    value = value?.[segment.replaceAll("~1", "/").replaceAll("~0", "~")];
  }
  if (value === undefined) throw new Error(`Unresolved $ref: ${ref}`);
  return value;
}

function resolveObject(document, value) {
  if (!value || typeof value !== "object") return value;
  if ("$ref" in value) {
    const resolved = localRef(document, value.$ref);
    return resolveObject(document, resolved);
  }
  return value;
}

function cloneSchema(document, schema) {
  if (Array.isArray(schema)) {
    return schema.map((item) => cloneSchema(document, item));
  }
  if (!schema || typeof schema !== "object") return schema;
  if ("$ref" in schema) {
    const resolved = localRef(document, schema.$ref);
    return cloneSchema(document, resolved);
  }
  const cloned = {};
  for (const [key, value] of Object.entries(schema)) {
    if (key === "example" || key === "examples") continue;
    cloned[key] = cloneSchema(document, value);
  }
  return cloned;
}

export function buildOperationIndex(openapi) {
  const operations = new Map();
  for (const [route, pathItem] of Object.entries(openapi.paths ?? {})) {
    for (const method of ["get", "post", "put", "patch", "delete", "options", "head"]) {
      const operation = pathItem[method];
      if (!operation) continue;
      if (!operation.operationId) {
        throw new Error(
          `Unsupported operation without operationId: ${method.toUpperCase()} ${route}`,
        );
      }
      if (operations.has(operation.operationId)) {
        throw new Error(`Duplicate operationId: ${operation.operationId}`);
      }
      operations.set(operation.operationId, {
        operationId: operation.operationId,
        method,
        path: route,
        pathItem,
        operation,
      });
    }
  }
  return operations;
}

function parameterDefinition(document, binding, operation) {
  const combined = [
    ...(operation.pathItem.parameters ?? []),
    ...(operation.operation.parameters ?? []),
  ];
  const match = combined.find((parameter) => {
    const resolved = resolveObject(document, parameter);
    return resolved.name === binding.operationParameter && resolved.in === binding.location;
  });
  if (!match) {
    throw new Error(
      `Ambiguous or unknown parameter mapping ${binding.operationParameter} (${binding.location}) for ${operation.operationId}`,
    );
  }
  const resolved = resolveObject(document, match);
  return {
    ...cloneSchema(document, resolved.schema ?? {}),
    ...(binding.description ? { description: binding.description } : {}),
    ...(binding.default !== undefined ? { default: binding.default } : {}),
  };
}

function bodySchema(document, operation, binding) {
  const content = operation.operation.requestBody?.content;
  if (!content) {
    throw new Error(
      `Unsupported body mapping for ${operation.operationId}: operation has no requestBody`,
    );
  }
  const mediaType =
    content["application/json"] ??
    content["application/merge-patch+json"] ??
    Object.values(content)[0];
  if (!mediaType?.schema) {
    throw new Error(`Unsupported body schema for ${operation.operationId}`);
  }
  const schema = resolveObject(document, mediaType.schema);
  if (binding.operationParameter === "body") {
    return cloneSchema(document, schema);
  }
  const properties = schema.properties ?? {};
  if (!Object.prototype.hasOwnProperty.call(properties, binding.operationParameter)) {
    throw new Error(
      `Unknown body property ${binding.operationParameter} for ${operation.operationId}`,
    );
  }
  return cloneSchema(document, properties[binding.operationParameter]);
}

export function generateMcpProjection(openapi, mapping) {
  if (!mapping || mapping.version !== 1) {
    throw new Error("Unsupported MCP tools mapping version");
  }
  const operations = buildOperationIndex(openapi);
  const toolNames = new Set();
  const toolBindings = [];

  for (const [groupName, group] of Object.entries(mapping.groups ?? {})) {
    if (!Array.isArray(group.tools)) {
      throw new Error(`MCP group ${groupName} must contain a tools array`);
    }
    for (const tool of group.tools) {
      if (!tool.name || !tool.operationId) {
        throw new Error(`Incomplete MCP tool mapping in group ${groupName}`);
      }
      if (toolNames.has(tool.name)) {
        throw new Error(`Ambiguous duplicate MCP tool name: ${tool.name}`);
      }
      toolNames.add(tool.name);
      if (!operations.has(tool.operationId)) {
        throw new Error(`Unknown operationId in MCP mapping: ${tool.operationId}`);
      }
      const operation = operations.get(tool.operationId);
      const properties = {};
      const required = [];
      const dispatchParameters = [];
      const parameterNames = new Set();

      for (const binding of tool.parameters ?? []) {
        if (!binding.name || !binding.operationParameter || !binding.location) {
          throw new Error(`Incomplete parameter mapping for MCP tool ${tool.name}`);
        }
        if (parameterNames.has(binding.name)) {
          throw new Error(`Ambiguous duplicate MCP parameter ${binding.name} for ${tool.name}`);
        }
        parameterNames.add(binding.name);
        if (!["path", "query", "header", "body"].includes(binding.location)) {
          throw new Error(`Unsupported parameter location ${binding.location} for ${tool.name}`);
        }

        let schema;
        if (binding.location === "body") {
          schema = bodySchema(openapi, operation, binding);
        } else {
          schema = parameterDefinition(openapi, binding, operation);
        }
        if (binding.description) {
          schema.description = binding.description;
        }
        if (binding.default !== undefined) {
          schema.default = binding.default;
        }
        properties[binding.name] = schema;
        if (
          binding.required ||
          (binding.location === "body" &&
            binding.operationParameter === "body" &&
            operation.operation.requestBody?.required)
        ) {
          required.push(binding.name);
        }

        dispatchParameters.push({
          name: binding.name,
          operationParameter: binding.operationParameter,
          location: binding.location,
        });
      }

      // Strictly reject mappings that omit OpenAPI path/query/header parameters.
      const combinedParameters = [
        ...(operation.pathItem.parameters ?? []),
        ...(operation.operation.parameters ?? []),
      ];
      for (const parameterValue of combinedParameters) {
        const parameter = resolveObject(openapi, parameterValue);
        if (
          !dispatchParameters.some(
            (binding) =>
              binding.location === parameter.in && binding.operationParameter === parameter.name,
          )
        ) {
          throw new Error(
            `MCP tool ${tool.name} omits OpenAPI parameter ${parameter.in}.${parameter.name}`,
          );
        }
      }

      // Whole-body mappings are explicit and supported. Property mappings must
      // cover every required body property.
      const wholeBody = dispatchParameters.some(
        (binding) => binding.location === "body" && binding.operationParameter === "body",
      );
      if (!wholeBody && operation.operation.requestBody) {
        const content = operation.operation.requestBody.content;
        const mediaType =
          content["application/json"] ??
          content["application/merge-patch+json"] ??
          Object.values(content)[0];
        const bodySchemaValue = resolveObject(openapi, mediaType?.schema);
        if (bodySchemaValue?.properties) {
          for (const requiredProperty of bodySchemaValue.required ?? []) {
            if (
              !dispatchParameters.some(
                (binding) =>
                  binding.location === "body" && binding.operationParameter === requiredProperty,
              )
            ) {
              throw new Error(
                `MCP tool ${tool.name} omits required body property ${requiredProperty}`,
              );
            }
          }
        } else if (bodySchemaValue) {
          throw new Error(
            `Ambiguous or unsupported body mapping for MCP tool ${tool.name}: use operationParameter: body`,
          );
        }
      }

      if (tool.confirmation === "required") {
        properties.confirm = {
          type: "boolean",
          const: true,
          description: "Explicit confirmation is required for this destructive operation.",
        };
        required.push("confirm");
      }

      toolBindings.push({
        name: tool.name,
        operationId: tool.operationId,
        group: groupName,
        description:
          tool.description ??
          operation.operation.description ??
          operation.operation.summary ??
          tool.name,
        readOnly: group.readOnly === true,
        confirmation: tool.confirmation ?? (group.readOnly ? "none" : "none"),
        method: operation.method.toUpperCase(),
        pathTemplate: operation.path,
        parameters: dispatchParameters,
        inputSchema: {
          $schema: "https://json-schema.org/draft/2020-12/schema",
          type: "object",
          properties,
          ...(required.length ? { required: [...new Set(required)] } : {}),
          additionalProperties: false,
        },
      });
    }
  }

  const resources = (mapping.resources ?? []).map((resource) => {
    if (!operations.has(resource.operationId)) {
      throw new Error(`Unknown operationId in MCP resource mapping: ${resource.operationId}`);
    }
    const operation = operations.get(resource.operationId);
    return {
      name: resource.name,
      uriTemplate: resource.uriTemplate,
      operationId: resource.operationId,
      description: resource.description ?? "",
      method: operation.method.toUpperCase(),
      pathTemplate: operation.path,
    };
  });

  return {
    version: mapping.version,
    defaults: mapping.defaults ?? {},
    readWriteSeparation: mapping.readWriteSeparation ?? {},
    tools: toolBindings,
    resources,
  };
}

function writeGeneratedFiles(projection) {
  fs.mkdirSync(path.dirname(jsonOutput), { recursive: true });
  fs.mkdirSync(path.dirname(tsOutput), { recursive: true });
  fs.writeFileSync(jsonOutput, `${JSON.stringify(projection, null, 2)}\n`);
  fs.writeFileSync(
    tsOutput,
    `// Generated by scripts/generate-mcp.mjs. Do not edit manually.\n\nexport const generatedMcp = ${JSON.stringify(projection, null, 2)} as const;\n`,
  );
  const prettier = path.join(repoRoot, "node_modules", ".bin", "prettier");
  const result = spawnSync(prettier, ["--write", jsonOutput, tsOutput], {
    cwd: repoRoot,
    stdio: "inherit",
    shell: process.platform === "win32",
  });
  if (result.status !== 0) {
    throw new Error("Failed to format generated MCP artifacts");
  }
}

export function generateFromFiles(openapiFile = openapiPath, mappingFile = mappingPath) {
  const openapi = readYaml(openapiFile);
  const mapping = readYaml(mappingFile);
  const projection = generateMcpProjection(openapi, mapping);
  writeGeneratedFiles(projection);
  return projection;
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  try {
    generateFromFiles();
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}
