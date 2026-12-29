import { describe, expect, it } from "vitest";
import {
  DATA_OPERATION_TOOLS,
  dataOperationToolByName,
  dataOperationToolsForAnthropic,
  dataOperationToolsForCohere,
  dataOperationToolsForGemini,
  dataOperationToolsForOpenAI,
} from "./tools";

describe("data operation tool projections", () => {
  it("projects every data operation with lookup by tool or canonical name", () => {
    expect(DATA_OPERATION_TOOLS).toHaveLength(5);
    expect(dataOperationToolByName("identity.resolve")?.name).toBe(
      "ctcg_data_identity_resolve",
    );
    expect(dataOperationToolByName("ctcg_data_datasets_list")?.operation).toBe(
      "datasets.list",
    );
  });

  it("flattens oneOf into top-level object schemas across Anthropic, OpenAI, Gemini, and Cohere", () => {
    const anthropic = dataOperationToolsForAnthropic();
    const openai = dataOperationToolsForOpenAI();
    const gemini = dataOperationToolsForGemini();
    const cohere = dataOperationToolsForCohere();

    expect(anthropic).toHaveLength(5);
    expect(openai).toHaveLength(5);
    expect(gemini).toHaveLength(5);
    expect(cohere).toHaveLength(5);

    for (const tool of anthropic) {
      expect(tool.input_schema.type).toBe("object");
    }
    for (const tool of openai) {
      expect(tool.type).toBe("function");
      expect(tool.function.parameters.type).toBe("object");
    }
    for (const tool of gemini) {
      expect(tool.parameters.type).toBe("object");
      expect(tool.parameters).not.toHaveProperty("additionalProperties");
    }
    const readCohere = cohere.find(
      (t) => t.name === "ctcg_data_observations_read",
    )!;
    expect(readCohere.parameter_definitions.limit.type).toBe("int");
    expect(cohere.find((t) => t.name === "ctcg_data_key_end")!.parameter_definitions.confirm).toMatchObject({ type: "bool", required: false });
  });
});
