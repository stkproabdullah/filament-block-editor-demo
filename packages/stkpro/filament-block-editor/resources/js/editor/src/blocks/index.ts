/**
 * Public interface of the block system. Importing it registers the core
 * blocks (once per server or browser bundle).
 */
import "./core";

export {
  documentToEditor,
  editorToDocument,
  newBlockId,
  UNKNOWN_NODE,
} from "./convert";
export { inlineText } from "./inline";
export {
  blockCatalogs,
  blockMessages,
  BLOCK_LOCALES,
  type BlockMessages,
} from "./messages";
export {
  getBlock,
  getBlockByNode,
  listBlocks,
  registerBlock,
} from "./registry";
export type {
  BlockCategory,
  BlockDefinition,
  BlockSettingsProps,
} from "./types";
