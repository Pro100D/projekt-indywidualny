import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import multer from 'multer';
import Purchase from '../models/Purchase.js';
import { uploadFile, fileUrl, deleteFiles } from '../config/s3.js';

const router = Router({ mergeParams: true });

const MAX_SIZE = 10 * 1024 * 1024;
const MAX_DOCUMENTS = 20;
const TYPES = ['receipt', 'invoice', 'warranty_card', 'photo', 'other'];

const FORMATS = {
  'application/pdf': { ext: '.pdf', starts: [[0x25, 0x50, 0x44, 0x46]] },
  'image/jpeg': { ext: '.jpg', starts: [[0xff, 0xd8, 0xff]] },
  'image/png': { ext: '.png', starts: [[0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]] },
};

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_SIZE, files: 1 },
});

function fail(res, status, code, message) {
  return res.status(status).json({ error: { code, message } });
}

function receiveFile(req, res) {
  return new Promise((resolve) => {
    upload.single('file')(req, res, (err) => {
      if (!err) return resolve(true);
      if (err.code === 'LIMIT_FILE_SIZE') fail(res, 400, 'FILE_TOO_LARGE', 'Plik jest za duży — maksymalnie 10 MB');
      else fail(res, 400, 'UPLOAD_ERROR', 'Nie udało się odebrać pliku');
      resolve(false);
    });
  });
}

function detectFormat(buffer) {
  return Object.entries(FORMATS).find(([, f]) =>
    f.starts.some((bytes) => bytes.every((b, i) => buffer[i] === b)),
  )?.[0];
}

function cleanFileName(name, ext) {
  const raw = name || '';
  const decoded = /[^\x00-\xff]/.test(raw) ? raw : Buffer.from(raw, 'latin1').toString('utf8');
  const base = (decoded.includes('\ufffd') ? raw : decoded).replace(/[\\/:*?"<>|\x00-\x1f]/g, '_').trim().slice(0, 120);
  return base || `dokument${ext}`;
}

function publicDoc(doc) {
  const { s3Key, ...rest } = doc.toObject ? doc.toObject() : doc;
  return rest;
}

async function findOwn(req) {
  if (!mongoose.isValidObjectId(req.params.id)) return null;
  return Purchase.findOne({ _id: req.params.id, userId: req.userId });
}

function purchaseNotFound(res) {
  return fail(res, 404, 'NOT_FOUND', 'Nie ma takiego zakupu');
}

function docNotFound(res) {
  return fail(res, 404, 'NOT_FOUND', 'Nie ma takiego dokumentu');
}

router.get('/', async (req, res) => {
  const purchase = await findOwn(req);
  if (!purchase) return purchaseNotFound(res);

  const documents = await Promise.all(
    purchase.documents.map(async (doc) => ({
      ...publicDoc(doc),
      previewUrl: doc.mimeType?.startsWith('image/')
        ? await fileUrl(doc.s3Key, { fileName: doc.fileName, mimeType: doc.mimeType, expiresIn: 3600 })
        : null,
    })),
  );
  res.json({ documents });
});

router.post('/', async (req, res) => {
  const purchase = await findOwn(req);
  if (!purchase) return purchaseNotFound(res);
  if (purchase.documents.length >= MAX_DOCUMENTS) {
    return fail(res, 400, 'TOO_MANY_DOCUMENTS', `Do jednego zakupu można dodać najwyżej ${MAX_DOCUMENTS} plików`);
  }

  if (!(await receiveFile(req, res))) return;
  if (!req.file) return fail(res, 400, 'NO_FILE', 'Wybierz plik');

  const mimeType = detectFormat(req.file.buffer);
  if (!mimeType) return fail(res, 400, 'WRONG_FILE_TYPE', 'Dozwolone są tylko pliki PDF, JPG i PNG');

  const type = TYPES.includes(req.body?.type) ? req.body.type : 'other';
  const { ext } = FORMATS[mimeType];
  const s3Key = `users/${req.userId}/purchases/${purchase._id}/${randomUUID()}${ext}`;

  await uploadFile(s3Key, req.file.buffer, mimeType);

  purchase.documents.push({
    type,
    fileName: cleanFileName(req.file.originalname, ext),
    s3Key,
    mimeType,
    size: req.file.size,
  });
  try {
    await purchase.save();
  } catch (err) {
    await deleteFiles([s3Key]).catch(() => {});
    throw err;
  }

  const doc = purchase.documents.at(-1);
  res.status(201).json({
    document: {
      ...publicDoc(doc),
      previewUrl: mimeType.startsWith('image/')
        ? await fileUrl(s3Key, { fileName: doc.fileName, mimeType, expiresIn: 3600 })
        : null,
    },
  });
});

router.get('/:docId', async (req, res) => {
  const purchase = await findOwn(req);
  if (!purchase) return purchaseNotFound(res);
  const doc = mongoose.isValidObjectId(req.params.docId) ? purchase.documents.id(req.params.docId) : null;
  if (!doc) return docNotFound(res);

  const url = await fileUrl(doc.s3Key, {
    fileName: doc.fileName,
    mimeType: doc.mimeType,
    download: req.query.download === 'true',
    expiresIn: 300,
  });
  res.json({ url });
});

router.delete('/:docId', async (req, res) => {
  const purchase = await findOwn(req);
  if (!purchase) return purchaseNotFound(res);
  const doc = mongoose.isValidObjectId(req.params.docId) ? purchase.documents.id(req.params.docId) : null;
  if (!doc) return docNotFound(res);

  await deleteFiles([doc.s3Key]);
  doc.deleteOne();
  await purchase.save();
  res.status(204).end();
});

export default router;
