/**
 * @typedef {Object} PhotoAsset
 * @property {string} id
 * @property {string} dataUrl
 * @property {number} width
 * @property {number} height
 */

/**
 * @typedef {Object} FramingSettings
 * @property {number} zoom
 * @property {number} offsetX
 * @property {number} offsetY
 * @property {number} brightness
 * @property {number} contrast
 */

export const DEFAULT_FRAMING = {
  zoom: 1,
  offsetX: 0,
  offsetY: 0,
  brightness: 100,
  contrast: 100,
};