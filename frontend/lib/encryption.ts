const encoder = new TextEncoder();

function ensureCrypto() {
  if (typeof window === "undefined" || !window.crypto || !window.crypto.subtle) {
    throw new Error("浏览器不支持 Web Crypto，无法执行加密");
  }
}

function arrayBufferToUint8(buffer: ArrayBuffer): Uint8Array {
  return new Uint8Array(buffer);
}

export function textToUint8(text: string): Uint8Array {
  return encoder.encode(text);
}

export function uint8ToBase64(uint8: Uint8Array): string {
  if (typeof window === "undefined") {
    return Buffer.from(uint8).toString("base64");
  }
  let binary = "";
  const len = uint8.byteLength;
  for (let i = 0; i < len; i += 1) {
    binary += String.fromCharCode(uint8[i]);
  }
  return btoa(binary);
}

export function base64ToUint8(base64: string): Uint8Array {
  if (typeof window === "undefined") {
    return new Uint8Array(Buffer.from(base64, "base64"));
  }
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function uint8ToHex(uint8: Uint8Array): string {
  return `0x${Array.from(uint8)
    .map((value) => value.toString(16).padStart(2, "0"))
    .join("")}`;
}

export interface EncryptedPayload {
  ciphertext: Uint8Array;
  ivHex: string;
  keyHex: string;
}

export async function encryptNote(note: string): Promise<EncryptedPayload> {
  ensureCrypto();
  const key = await window.crypto.subtle.generateKey(
    { name: "AES-GCM", length: 256 },
    true,
    ["encrypt", "decrypt"]
  );

  const rawKey = await window.crypto.subtle.exportKey("raw", key);
  const iv = window.crypto.getRandomValues(new Uint8Array(12));
  const encoded = encoder.encode(note);
  const ciphertext = await window.crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, encoded);

  return {
    ciphertext: arrayBufferToUint8(ciphertext),
    ivHex: uint8ToHex(iv),
    keyHex: uint8ToHex(arrayBufferToUint8(rawKey))
  };
}
