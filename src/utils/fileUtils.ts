import JSZip from 'jszip';
import { AttachedFile, ZipEntryItem } from '../types/models';

export function formatFileSize(bytes: number): string {
  if (!bytes || bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

export function getFileCategory(file: File): AttachedFile['category'] {
  const mime = file.type.toLowerCase();
  const ext = file.name.slice(file.name.lastIndexOf('.')).toLowerCase();

  const archiveExtensions = ['.zip', '.tar', '.gz', '.tgz', '.7z', '.rar'];
  if (
    archiveExtensions.includes(ext) ||
    mime.includes('zip') ||
    mime.includes('compressed') ||
    mime.includes('tar') ||
    mime.includes('archive')
  ) {
    return 'archive';
  }

  if (mime.startsWith('image/')) return 'image';
  if (mime.startsWith('video/')) return 'video';
  if (mime.startsWith('audio/')) return 'audio';

  const codeExtensions = [
    '.ts', '.tsx', '.js', '.jsx', '.py', '.json', '.html', '.css',
    '.cpp', '.c', '.h', '.rs', '.go', '.java', '.sql', '.yaml', '.yml',
    '.xml', '.sh', '.bash', '.toml', '.env', '.dockerfile'
  ];
  if (
    codeExtensions.includes(ext) ||
    mime === 'application/json' ||
    mime === 'text/javascript' ||
    mime === 'application/javascript'
  ) {
    return 'code';
  }

  const docExtensions = [
    '.pdf', '.txt', '.csv', '.md', '.doc', '.docx', '.rtf',
    '.xls', '.xlsx', '.ppt', '.pptx', '.log'
  ];
  if (docExtensions.includes(ext) || mime === 'application/pdf' || mime.startsWith('text/')) {
    return 'document';
  }

  return 'other';
}

// Inspect and extract safe contents of a .zip archive
async function inspectZipArchive(file: File): Promise<{
  entries: ZipEntryItem[];
  summary: string;
}> {
  try {
    const zip = await JSZip.loadAsync(file);
    const entries: ZipEntryItem[] = [];
    const filesToExtract: { name: string; zipObject: JSZip.JSZipObject }[] = [];

    zip.forEach((relativePath, zipEntry) => {
      // Ignore OS junk files
      if (
        relativePath.includes('__MACOSX/') ||
        relativePath.includes('.DS_Store') ||
        relativePath.includes('Thumbs.db')
      ) {
        return;
      }

      entries.push({
        name: relativePath,
        size: (zipEntry as any)._data?.uncompressedSize || 0,
        isDirectory: zipEntry.dir,
      });

      if (!zipEntry.dir) {
        const ext = relativePath.slice(relativePath.lastIndexOf('.')).toLowerCase();
        const readableExtensions = [
          '.txt', '.md', '.json', '.js', '.jsx', '.ts', '.tsx', '.py',
          '.html', '.css', '.csv', '.sql', '.yml', '.yaml', '.toml',
          '.xml', '.sh', '.env', '.c', '.cpp', '.h', '.java', '.rs', '.go'
        ];
        if (readableExtensions.includes(ext)) {
          filesToExtract.push({ name: relativePath, zipObject: zipEntry });
        }
      }
    });

    // Extract text content of up to 25 code/text files, max 80KB each, max total 800KB
    let totalExtractedBytes = 0;
    const maxFiles = 25;
    const maxPerFile = 80 * 1024;
    const maxTotal = 800 * 1024;

    const extractedFiles: { name: string; content: string }[] = [];

    for (let i = 0; i < Math.min(filesToExtract.length, maxFiles); i++) {
      if (totalExtractedBytes >= maxTotal) break;
      const target = filesToExtract[i];
      try {
        const text = await target.zipObject.async('string');
        const truncated = text.length > maxPerFile ? text.slice(0, maxPerFile) + '\n... [truncado]' : text;
        totalExtractedBytes += truncated.length;

        // Store in entry preview
        const entryMatch = entries.find((e) => e.name === target.name);
        if (entryMatch) {
          entryMatch.previewSnippet = truncated.slice(0, 300);
        }

        extractedFiles.push({ name: target.name, content: truncated });
      } catch (err) {
        console.warn(`Could not extract file ${target.name} from zip`, err);
      }
    }

    // Build structured archive summary for LLM ingestion
    const totalFiles = entries.filter((e) => !e.isDirectory).length;
    const totalDirs = entries.filter((e) => e.isDirectory).length;

    let summary = `Resumen del archivo ZIP "${file.name}" (${formatFileSize(file.size)}):\n`;
    summary += `- Contiene ${totalFiles} archivos y ${totalDirs} carpetas.\n`;
    summary += `- Estructura del directorio:\n`;
    summary += entries
      .slice(0, 50)
      .map((e) => `  ${e.isDirectory ? '📁' : '📄'} ${e.name} (${e.isDirectory ? 'dir' : formatFileSize(e.size)})`)
      .join('\n');
    if (entries.length > 50) {
      summary += `\n  ... y ${entries.length - 50} elementos adicionales.`;
    }

    if (extractedFiles.length > 0) {
      summary += `\n\n--- CONTENIDO EXTRAÍDO DE LOS ARCHIVOS DEL PROYECTO (${extractedFiles.length} archivos legibles) ---\n`;
      for (const ef of extractedFiles) {
        summary += `\n### Archivo: ${ef.name}\n\`\`\`\n${ef.content}\n\`\`\`\n`;
      }
      summary += `\n--- FIN DEL CONTENIDO EXTRAÍDO DEL ZIP ---\n`;
    }

    return { entries, summary };
  } catch (error: any) {
    console.warn('Error inspectZipArchive:', error);
    return {
      entries: [],
      summary: `Archivo comprimido ZIP: ${file.name} (${formatFileSize(file.size)}).`,
    };
  }
}

export function fileToAttachedFile(file: File): Promise<AttachedFile> {
  return new Promise(async (resolve, reject) => {
    // Max 35MB per file for zip archives / media
    if (file.size > 35 * 1024 * 1024) {
      reject(new Error(`El archivo ${file.name} supera el límite de 35 MB.`));
      return;
    }

    const category = getFileCategory(file);

    let archiveEntries: ZipEntryItem[] | undefined = undefined;
    let archiveSummary: string | undefined = undefined;

    if (category === 'archive') {
      const ext = file.name.slice(file.name.lastIndexOf('.')).toLowerCase();
      if (ext === '.zip' || file.type.includes('zip')) {
        const inspected = await inspectZipArchive(file);
        archiveEntries = inspected.entries;
        archiveSummary = inspected.summary;
      }
    }

    const reader = new FileReader();

    reader.onload = () => {
      const dataUrl = reader.result as string;
      const commaIndex = dataUrl.indexOf(',');
      const base64Data = commaIndex !== -1 ? dataUrl.slice(commaIndex + 1) : dataUrl;

      resolve({
        id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: file.name,
        size: file.size,
        type: file.type || (category === 'archive' ? 'application/zip' : 'application/octet-stream'),
        base64Data,
        previewUrl: dataUrl,
        category,
        archiveEntries,
        archiveSummary,
      });
    };

    reader.onerror = () => {
      reject(new Error(`Error al leer el archivo ${file.name}`));
    };

    reader.readAsDataURL(file);
  });
}
