import { blockSpecs } from "@/core/blocks/registry";

import type { BlockDefinition } from "./types";

/**
 * The block registry (definitions with their React parts). Registering a
 * definition also registers its spec with the core, so saving validates
 * it. Plugins will call registerBlock through the plugin API (phase 5).
 */

const definitions = new Map<string, BlockDefinition>();
const byNode = new Map<string, BlockDefinition>();

export function registerBlock<A extends Record<string, unknown>>(
  definition: BlockDefinition<A>,
): void {
  const { type } = definition.spec;
  if (definitions.has(type)) return; // module re-evaluated (dev reload)
  // The core spec registry may outlive this module during a dev reload.
  if (!blockSpecs.has(type)) {
    blockSpecs.register({ ...definition.spec, source: definition.source });
  }
  const general = definition as unknown as BlockDefinition;
  definitions.set(type, general);
  for (const node of definition.editor?.nodes ?? []) {
    if (byNode.has(node)) {
      throw new Error(
        `Editor node "${node}" is already used by another block.`,
      );
    }
    byNode.set(node, general);
  }
}

export function getBlock(type: string): BlockDefinition | undefined {
  return definitions.get(type);
}

export function getBlockByNode(node: string): BlockDefinition | undefined {
  return byNode.get(node);
}

export function listBlocks(): BlockDefinition[] {
  return [...definitions.values()];
}
