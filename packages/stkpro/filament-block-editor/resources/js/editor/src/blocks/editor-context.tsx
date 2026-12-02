"use client";

import { createContext, useContext } from "react";

import type { BlockMessages } from "./messages";

/**
 * What block editor views need from the editor around them: texts in the
 * admin language and a way to pick an image (the admin's media picker).
 * Provided by the admin's block editor; blocks never import the admin.
 */
export interface PickedImage {
  id: string;
  src: string;
  alt: string;
  width: number | null;
  height: number | null;
}

export interface BlockEditorEnv {
  m: BlockMessages;
  pickImage: (onPicked: (image: PickedImage) => void) => void;
}

export const BlockEditorContext = createContext<BlockEditorEnv | null>(null);

export function useBlockEditor(): BlockEditorEnv {
  const value = useContext(BlockEditorContext);
  if (!value) throw new Error("Block views need <BlockEditorContext>.");
  return value;
}
