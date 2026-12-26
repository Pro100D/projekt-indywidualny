import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectsCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

let client;

function s3() {
  if (!client) client = new S3Client({ region: process.env.AWS_REGION });
  return client;
}

const bucket = () => process.env.AWS_S3_BUCKET;

export function uploadFile(key, buffer, mimeType) {
  return s3().send(new PutObjectCommand({ Bucket: bucket(), Key: key, Body: buffer, ContentType: mimeType }));
}

export function fileUrl(key, { fileName, mimeType, download = false, expiresIn = 900 }) {
  const ascii = fileName.replace(/[^\x20-\x7e]/g, '_').replace(/["\\]/g, '_');
  const disposition = `${download ? 'attachment' : 'inline'}; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(fileName)}`;
  const command = new GetObjectCommand({
    Bucket: bucket(),
    Key: key,
    ResponseContentDisposition: disposition,
    ResponseContentType: mimeType,
  });
  return getSignedUrl(s3(), command, { expiresIn });
}

export async function deleteFiles(keys) {
  const list = keys.filter(Boolean);
  for (let i = 0; i < list.length; i += 1000) {
    const part = list.slice(i, i + 1000);
    const result = await s3().send(
      new DeleteObjectsCommand({ Bucket: bucket(), Delete: { Objects: part.map((Key) => ({ Key })), Quiet: true } }),
    );
    if (result.Errors?.length) throw new Error(`${result.Errors[0].Code}: ${result.Errors[0].Message}`);
  }
}

export async function deleteFilesQuietly(keys) {
  try {
    await deleteFiles(keys);
  } catch (err) {
    console.error('Nie udało się usunąć plików z S3:', err.message);
  }
}
