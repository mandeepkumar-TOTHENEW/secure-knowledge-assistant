export const openApiDocument = {
  openapi: "3.0.3",
  info: {
    title: "Secure Knowledge Assistant API",
    version: "1.0.0",
    description:
      "Team-scoped policy Q&A. The client's Bearer token (API_KEY_HR, API_KEY_FINANCE, or API_KEY_ENGINEERING) is sent on each POST /ask and POST /mcp request; the server does not pick an MCP identity from environment variables.",
  },
  servers: [{ url: "/", description: "Current host" }],
  components: {
    securitySchemes: {
      bearerApiKey: {
        type: "http",
        scheme: "bearer",
        description:
          "Client-provided team API key (must match API_KEY_HR, API_KEY_FINANCE, or API_KEY_ENGINEERING configured on the server)",
      },
    },
    schemas: {
      Citation: {
        type: "object",
        properties: {
          doc_id: { type: "string", example: "all-code-of-conduct" },
          title: { type: "string", example: "Code of Conduct" },
          section: { type: "string", example: "Gifts and Hospitality" },
          version: { type: "string", example: "3.0" },
        },
        required: ["doc_id", "title", "section", "version"],
      },
      AskRequest: {
        type: "object",
        properties: {
          question: {
            type: "string",
            maxLength: 4000,
            example: "What is the daily meal allowance for domestic travel?",
          },
        },
        required: ["question"],
      },
      AskResult: {
        type: "object",
        properties: {
          answer: { type: "string" },
          citations: {
            type: "array",
            items: { $ref: "#/components/schemas/Citation" },
          },
          refused: {
            type: "boolean",
            description: "True when no grounded answer was produced",
          },
        },
        required: ["answer", "citations", "refused"],
      },
      SuccessAskResponse: {
        type: "object",
        properties: {
          success: { type: "boolean", example: true },
          data: { $ref: "#/components/schemas/AskResult" },
        },
      },
      ErrorResponse: {
        type: "object",
        properties: {
          success: { type: "boolean", example: false },
          message: { type: "string" },
        },
      },
    },
  },
  paths: {
    "/health": {
      get: {
        tags: ["System"],
        summary: "Health check",
        security: [],
        responses: {
          "200": {
            description: "Service is up",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean" },
                    status: { type: "string", example: "ok" },
                  },
                },
              },
            },
          },
        },
      },
    },
    "/ask": {
      post: {
        tags: ["Knowledge"],
        summary: "Ask a question",
        description:
          "Runs the LangGraph retrieval pipeline and returns an answer with citations from documents visible to the caller's team.",
        security: [{ bearerApiKey: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/AskRequest" },
            },
          },
        },
        responses: {
          "200": {
            description: "Answer generated",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/SuccessAskResponse" },
              },
            },
          },
          "400": {
            description: "Invalid body",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
          "401": {
            description: "Invalid or missing API key",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
          "500": {
            description: "Server error",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
        },
      },
    },
    "/mcp": {
      post: {
        tags: ["MCP"],
        summary: "MCP Streamable HTTP",
        description:
          "Model Context Protocol (streamable HTTP). Send Authorization: Bearer on every MCP request. Tools: search_knowledge, get_document_section, list_sources.",
        security: [{ bearerApiKey: [] }],
        requestBody: {
          description: "MCP JSON-RPC payload",
          content: {
            "application/json": { schema: { type: "object" } },
          },
        },
        responses: {
          "200": { description: "MCP response" },
          "401": {
            description: "Invalid or missing API key",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
        },
      },
    },
  },
} as const;
