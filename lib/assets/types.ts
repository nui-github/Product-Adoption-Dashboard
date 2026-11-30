/** An uploaded image used by a text box. Widgets keep only `id`; the bytes live in the asset store. */
export interface StoredAsset {
  id: string;
  /** Original file name, for display. */
  name: string;
  type: "image/jpeg" | "image/png" | "image/svg+xml";
  /** `data:` URL. A real backend would return a normal URL instead (see docs/API-CONTRACT.md, Assets). */
  dataUrl: string;
  width: number;
  height: number;
}

export type NewAsset = Omit<StoredAsset, "id">;

/**
 * Why an image was refused. The UI turns each code into a message (strings `text.err.*`).
 *  type    not a JPG, PNG or SVG
 *  size    too big to accept
 *  svg     the SVG has scripts or embedded/external content
 *  read    the file couldn't be decoded
 *  storage the browser's storage is full
 */
export type ImageErrorCode = "type" | "size" | "svg" | "read" | "storage";

export class ImageError extends Error {
  constructor(public code: ImageErrorCode) {
    super(code);
    this.name = "ImageError";
  }
}
