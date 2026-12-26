import { getToken } from '../api/client.js';

export const MAX_SIZE = 10 * 1024 * 1024;
export const ACCEPT = '.pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png';

const ALLOWED = {
  'application/pdf': ['pdf'],
  'image/jpeg': ['jpg', 'jpeg'],
  'image/png': ['png'],
};

export const DOC_TYPES = [
  { value: 'receipt', label: 'Paragon' },
  { value: 'invoice', label: 'Faktura' },
  { value: 'warranty_card', label: 'Karta gwarancyjna' },
  { value: 'photo', label: 'Zdjęcie' },
  { value: 'other', label: 'Inny' },
];

export const typeLabel = (value) => DOC_TYPES.find((t) => t.value === value)?.label || 'Inny';

export function checkFile(file) {
  const ext = file.name.split('.').pop().toLowerCase();
  const okType = ALLOWED[file.type]?.includes(ext) || (!file.type && Object.values(ALLOWED).flat().includes(ext));
  if (!okType) return `„${file.name}” — dozwolone są tylko pliki PDF, JPG i PNG`;
  if (file.size > MAX_SIZE) return `„${file.name}” jest za duży (${formatSize(file.size)}) — maksymalnie 10 MB`;
  if (file.size === 0) return `„${file.name}” jest pusty`;
  return null;
}

export function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1).replace('.', ',')} MB`;
}

export function uploadDocument(purchaseId, file, type, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `/api/purchases/${purchaseId}/documents`);
    const token = getToken();
    if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => {
      let data = null;
      try {
        data = JSON.parse(xhr.responseText);
      } catch {
        data = null;
      }
      if (xhr.status >= 200 && xhr.status < 300) resolve(data.document);
      else reject(new Error(data?.error?.message || `Błąd ${xhr.status}`));
    };
    xhr.onerror = () => reject(new Error('Brak połączenia z serwerem'));

    const form = new FormData();
    form.append('type', type);
    form.append('file', file);
    xhr.send(form);
  });
}
