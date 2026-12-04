import { clone } from "../core/types";
let db: Promise<IDBDatabase> | undefined;
function open() {
  return (db ??= new Promise((resolve, reject) => {
    const r = indexedDB.open("prompt-studio", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("state");
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  }));
}
export async function readState() {
  const conn = await open();
  return new Promise<unknown>((resolve, reject) => {
    const r = conn.transaction("state").objectStore("state").get("workspace");
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}
export async function writeState(data: unknown) {
  const conn = await open();
  return new Promise<void>((resolve, reject) => {
    const t = conn.transaction("state", "readwrite");
    t.objectStore("state").put(clone(data), "workspace");
    t.oncomplete = () => resolve();
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error);
  });
}
export function download(
  name: string,
  content: string | Blob,
  type = "application/json",
) {
  const b =
    typeof content === "string" ? new Blob([content], { type }) : content;
  const url = URL.createObjectURL(b);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function readImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (
      !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
      file.size > 2_000_000
    )
      return reject(Error("仅支持 2MB 内 PNG/JPEG/WebP"));
    const r = new FileReader();
    r.onload = () => {
      const url = String(r.result);
      const img = new Image();
      img.onload = () =>
        img.width <= 4096 && img.height <= 4096
          ? resolve(url)
          : reject(Error("图片最大 4096×4096"));
      img.onerror = () => reject(Error("图片无法解码"));
      img.src = url;
    };
    r.onerror = () => reject(r.error);
    r.readAsDataURL(file);
  });
}
