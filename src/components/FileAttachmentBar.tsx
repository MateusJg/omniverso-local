import React, { useRef } from 'react';
import {
  Paperclip,
  X,
  FileText,
  Image as ImageIcon,
  Video as VideoIcon,
  Music,
  Code,
  File,
  AlertCircle,
  Archive
} from 'lucide-react';
import { AttachedFile } from '../types/models';
import { fileToAttachedFile, formatFileSize } from '../utils/fileUtils';

interface FileAttachmentBarProps {
  attachments: AttachedFile[];
  onAddAttachments: (files: AttachedFile[]) => void;
  onRemoveAttachment: (id: string) => void;
  disabled?: boolean;
}

export const FileAttachmentBar: React.FC<FileAttachmentBarProps> = ({
  attachments,
  onAddAttachments,
  onRemoveAttachment,
  disabled = false,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;

    const filesArray = Array.from(e.target.files);
    const convertedList: AttachedFile[] = [];

    for (const f of filesArray) {
      try {
        const att = await fileToAttachedFile(f);
        convertedList.push(att);
      } catch (err: any) {
        alert(err?.message || 'Error al procesar el archivo adjunto.');
      }
    }

    if (convertedList.length > 0) {
      onAddAttachments(convertedList);
    }

    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const getCategoryIcon = (category: AttachedFile['category']) => {
    switch (category) {
      case 'archive':
        return <Archive className="w-3.5 h-3.5 text-amber-400" />;
      case 'image':
        return <ImageIcon className="w-3.5 h-3.5 text-emerald-400" />;
      case 'video':
        return <VideoIcon className="w-3.5 h-3.5 text-rose-400" />;
      case 'audio':
        return <Music className="w-3.5 h-3.5 text-amber-400" />;
      case 'code':
        return <Code className="w-3.5 h-3.5 text-cyan-400" />;
      case 'document':
        return <FileText className="w-3.5 h-3.5 text-indigo-400" />;
      default:
        return <File className="w-3.5 h-3.5 text-slate-400" />;
    }
  };

  return (
    <>
      {/* Hidden file input supporting images, docs, videos, audio, code, and zip archives */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        multiple
        accept="image/*,video/*,audio/*,application/pdf,text/*,.doc,.docx,.xls,.xlsx,.csv,.json,.py,.ts,.tsx,.js,.jsx,.md,.sql,.zip,.tar,.gz,.7z,.rar,application/zip,application/x-zip-compressed,multipart/x-zip"
        className="hidden"
        disabled={disabled}
      />

      {/* Row of currently attached files (thumbnails + badges) */}
      {attachments.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 px-3 py-2 bg-slate-900/90 border-b border-slate-800 animate-in fade-in">
          {attachments.map((att) => (
            <div
              key={att.id}
              className="flex items-center gap-2 pl-2 pr-1.5 py-1 rounded-xl bg-slate-950 border border-slate-750 group hover:border-slate-650 transition-colors"
            >
              {/* Thumbnail preview if image */}
              {att.category === 'image' && att.previewUrl ? (
                <img
                  src={att.previewUrl}
                  alt={att.name}
                  className="w-5 h-5 rounded-md object-cover border border-slate-700"
                />
              ) : (
                getCategoryIcon(att.category)
              )}

              <span className="text-xs text-slate-200 font-medium max-w-[130px] truncate" title={att.name}>
                {att.name}
              </span>

              {att.category === 'archive' && att.archiveEntries && att.archiveEntries.length > 0 && (
                <span className="px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 text-[9px] font-mono border border-amber-500/30">
                  {att.archiveEntries.filter(e => !e.isDirectory).length} archivos
                </span>
              )}

              <span className="text-[10px] text-slate-500 font-mono">
                {formatFileSize(att.size)}
              </span>

              <button
                type="button"
                onClick={() => onRemoveAttachment(att.id)}
                className="p-0.5 rounded-md hover:bg-rose-950/60 text-slate-400 hover:text-rose-400 transition-colors ml-0.5"
                title="Quitar archivo"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}

          <span className="text-[11px] text-slate-500 ml-auto hidden sm:inline">
            {attachments.length} archivo{attachments.length > 1 ? 's' : ''} listo{attachments.length > 1 ? 's' : ''} para analizar
          </span>
        </div>
      )}
    </>
  );
};
