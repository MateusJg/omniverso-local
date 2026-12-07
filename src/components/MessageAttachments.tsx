import React, { useState } from 'react';
import {
  FileText,
  Image as ImageIcon,
  Video as VideoIcon,
  Music,
  Code,
  File,
  Download,
  Eye,
  X,
  Archive,
  Folder,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { AttachedFile } from '../types/models';
import { formatFileSize } from '../utils/fileUtils';

interface MessageAttachmentsProps {
  attachments: AttachedFile[];
}

export const MessageAttachments: React.FC<MessageAttachmentsProps> = ({ attachments }) => {
  const [selectedImage, setSelectedImage] = useState<AttachedFile | null>(null);
  const [expandedZipId, setExpandedZipId] = useState<string | null>(null);

  if (!attachments || attachments.length === 0) return null;

  const getCategoryIcon = (category: AttachedFile['category']) => {
    switch (category) {
      case 'archive':
        return <Archive className="w-4 h-4 text-amber-400" />;
      case 'image':
        return <ImageIcon className="w-4 h-4 text-emerald-400" />;
      case 'video':
        return <VideoIcon className="w-4 h-4 text-rose-400" />;
      case 'audio':
        return <Music className="w-4 h-4 text-amber-400" />;
      case 'code':
        return <Code className="w-4 h-4 text-cyan-400" />;
      case 'document':
        return <FileText className="w-4 h-4 text-indigo-400" />;
      default:
        return <File className="w-4 h-4 text-slate-400" />;
    }
  };

  const images = attachments.filter((a) => a.category === 'image');
  const nonImages = attachments.filter((a) => a.category !== 'image');

  const handleDownload = (att: AttachedFile) => {
    const link = document.createElement('a');
    link.href = att.previewUrl || `data:${att.type};base64,${att.base64Data}`;
    link.download = att.name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-2 mt-2">
      {/* Grid of Images if any */}
      {images.length > 0 && (
        <div className={`grid gap-2 ${images.length === 1 ? 'grid-cols-1 max-w-sm' : 'grid-cols-2 sm:grid-cols-3'}`}>
          {images.map((img) => (
            <div
              key={img.id}
              className="relative group rounded-xl overflow-hidden border border-slate-750 bg-slate-900 aspect-video sm:aspect-square flex items-center justify-center cursor-pointer shadow-sm hover:border-indigo-500/60 transition-all"
              onClick={() => setSelectedImage(img)}
            >
              <img
                src={img.previewUrl || `data:${img.type};base64,${img.base64Data}`}
                alt={img.name}
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                <span className="p-1.5 rounded-lg bg-black/60 text-white text-xs flex items-center gap-1 backdrop-blur-sm">
                  <Eye className="w-3.5 h-3.5" />
                  <span>Ver</span>
                </span>
              </div>
              <div className="absolute bottom-0 inset-x-0 p-1.5 bg-gradient-to-t from-black/80 via-black/40 to-transparent">
                <p className="text-[10px] text-slate-200 truncate">{img.name}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Videos, Audios, Documents, Code, Archives */}
      {nonImages.length > 0 && (
        <div className="flex flex-col gap-2">
          {nonImages.map((att) => {
            if (att.category === 'video' && att.previewUrl) {
              return (
                <div key={att.id} className="rounded-xl overflow-hidden border border-slate-800 bg-slate-950 max-w-md">
                  <video
                    src={att.previewUrl || `data:${att.type};base64,${att.base64Data}`}
                    controls
                    className="w-full max-h-56 object-contain bg-black"
                  />
                  <div className="p-2 flex items-center justify-between text-xs bg-slate-900/80">
                    <span className="text-slate-300 font-medium truncate max-w-[200px]">{att.name}</span>
                    <span className="text-[10px] text-slate-500 font-mono">{formatFileSize(att.size)}</span>
                  </div>
                </div>
              );
            }

            if (att.category === 'audio' && att.previewUrl) {
              return (
                <div key={att.id} className="p-2.5 rounded-xl border border-slate-800 bg-slate-900/90 flex flex-col gap-1.5 max-w-sm">
                  <div className="flex items-center gap-2">
                    <Music className="w-4 h-4 text-amber-400" />
                    <span className="text-xs text-slate-200 font-medium truncate">{att.name}</span>
                  </div>
                  <audio
                    src={att.previewUrl || `data:${att.type};base64,${att.base64Data}`}
                    controls
                    className="w-full h-8"
                  />
                </div>
              );
            }

            // ZIP / Compressed Archive card
            if (att.category === 'archive') {
              const isExpanded = expandedZipId === att.id;
              const entriesCount = att.archiveEntries ? att.archiveEntries.filter(e => !e.isDirectory).length : 0;

              return (
                <div
                  key={att.id}
                  className="rounded-xl bg-slate-900/90 border border-amber-500/30 hover:border-amber-500/50 transition-all max-w-lg overflow-hidden shadow-sm"
                >
                  <div className="flex items-center justify-between p-3">
                    <div className="flex items-center gap-2.5 overflow-hidden">
                      <div className="p-2 rounded-lg bg-amber-500/10 border border-amber-500/20 shrink-0">
                        <Archive className="w-4 h-4 text-amber-400" />
                      </div>
                      <div className="overflow-hidden">
                        <p className="text-xs font-semibold text-slate-200 truncate">{att.name}</p>
                        <p className="text-[10px] text-slate-400 font-mono flex items-center gap-1.5">
                          <span className="text-amber-400 font-semibold">PAQUETE ZIP</span>
                          <span>·</span>
                          <span>{formatFileSize(att.size)}</span>
                          {entriesCount > 0 && (
                            <>
                              <span>·</span>
                              <span className="text-amber-300/90">{entriesCount} archivo{entriesCount > 1 ? 's' : ''}</span>
                            </>
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0 ml-2">
                      {att.archiveEntries && att.archiveEntries.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setExpandedZipId(isExpanded ? null : att.id)}
                          className="flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-medium transition-colors"
                          title="Explorar contenido del archivo ZIP"
                        >
                          <span>{isExpanded ? 'Ocultar' : 'Explorar'}</span>
                          {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleDownload(att)}
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-slate-200 transition-colors"
                        title="Descargar archivo ZIP"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Expandable internal file list */}
                  {isExpanded && att.archiveEntries && (
                    <div className="border-t border-slate-800 bg-slate-950/70 p-3 space-y-1.5 text-xs animate-in slide-in-from-top-1 max-h-56 overflow-y-auto">
                      <div className="flex items-center justify-between text-[11px] text-slate-400 font-medium pb-1 border-b border-slate-800">
                        <span>Estructura de archivos extraída:</span>
                        <span>{att.archiveEntries.length} entradas</span>
                      </div>
                      <div className="space-y-1 font-mono text-[11px]">
                        {att.archiveEntries.slice(0, 40).map((entry, idx) => (
                          <div
                            key={idx}
                            className="flex items-center justify-between py-0.5 px-1.5 rounded hover:bg-slate-900/80 text-slate-300"
                          >
                            <span className="flex items-center gap-1.5 truncate">
                              {entry.isDirectory ? (
                                <Folder className="w-3 h-3 text-amber-400 shrink-0" />
                              ) : (
                                <File className="w-3 h-3 text-slate-400 shrink-0" />
                              )}
                              <span className="truncate">{entry.name}</span>
                            </span>
                            {!entry.isDirectory && (
                              <span className="text-[10px] text-slate-500 shrink-0 ml-2">
                                {formatFileSize(entry.size)}
                              </span>
                            )}
                          </div>
                        ))}
                        {att.archiveEntries.length > 40 && (
                          <div className="text-[10px] text-slate-500 italic pt-1 text-center">
                            + {att.archiveEntries.length - 40} elementos más en el paquete
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            }

            // Documents, PDFs, code files
            return (
              <div
                key={att.id}
                className="flex items-center justify-between p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 hover:border-slate-700 transition-colors max-w-md group"
              >
                <div className="flex items-center gap-2.5 overflow-hidden">
                  <div className="p-2 rounded-lg bg-slate-800 border border-slate-700">
                    {getCategoryIcon(att.category)}
                  </div>
                  <div className="overflow-hidden">
                    <p className="text-xs font-semibold text-slate-200 truncate">{att.name}</p>
                    <p className="text-[10px] text-slate-400 font-mono">
                      {att.category.toUpperCase()} · {formatFileSize(att.size)}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleDownload(att)}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-slate-200 transition-colors shrink-0"
                  title="Descargar archivo"
                >
                  <Download className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Lightbox Modal for Full Image Zoom */}
      {selectedImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md animate-in fade-in"
          onClick={() => setSelectedImage(null)}
        >
          <div className="relative max-w-4xl max-h-[90vh] flex flex-col items-center" onClick={(e) => e.stopPropagation()}>
            <div className="absolute top-3 right-3 flex items-center gap-2 z-10">
              <button
                type="button"
                onClick={() => handleDownload(selectedImage)}
                className="p-2 rounded-full bg-black/60 hover:bg-black/80 text-white border border-white/20 transition-all"
                title="Descargar"
              >
                <Download className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setSelectedImage(null)}
                className="p-2 rounded-full bg-black/60 hover:bg-black/80 text-white border border-white/20 transition-all"
                title="Cerrar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={selectedImage.previewUrl || `data:${selectedImage.type};base64,${selectedImage.base64Data}`}
              alt={selectedImage.name}
              className="max-h-[80vh] w-auto max-w-full rounded-2xl object-contain shadow-2xl border border-slate-800"
            />
            <p className="text-xs text-slate-300 mt-2 font-mono">{selectedImage.name} ({formatFileSize(selectedImage.size)})</p>
          </div>
        </div>
      )}
    </div>
  );
};
