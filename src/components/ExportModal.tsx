import React, { useState, useMemo } from 'react';
import { Download, Copy, Check, FileText, Code2, FileCode, CheckSquare, Square, Trash2, X } from 'lucide-react';
import { ChatMessage, ExportFormat, ExportOptions } from '../types/models';
import { generateExportContent, downloadFile } from '../utils/export';
import { AI_MODELS } from '../data/models';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  messages: ChatMessage[];
  onToggleSelectMessage: (id: string) => void;
  onSelectAll: (select: boolean) => void;
  onDeleteMessage?: (id: string) => void;
  onDeleteSelected?: () => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  onClose,
  messages,
  onToggleSelectMessage,
  onSelectAll,
  onDeleteMessage,
  onDeleteSelected,
}) => {
  const [copied, setCopied] = useState(false);
  const [options, setOptions] = useState<ExportOptions>({
    format: 'markdown',
    includeModelName: true,
    includeTimestamp: true,
    includeStats: true,
    includeThinking: true,
  });

  const selectedMessages = useMemo(() => {
    return messages.filter((m) => m.selectedForExport);
  }, [messages]);

  // Preview content based on current options
  const previewContent = useMemo(() => {
    if (selectedMessages.length === 0) return 'No hay respuestas seleccionadas para exportar.';
    return generateExportContent(selectedMessages, options);
  }, [selectedMessages, options]);

  if (!isOpen) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(previewContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const timestamp = new Date().toISOString().slice(0, 10);
    const mimeTypes: Record<ExportFormat, string> = {
      markdown: 'text/markdown;charset=utf-8',
      json: 'application/json;charset=utf-8',
      txt: 'text/plain;charset=utf-8',
      html: 'text/html;charset=utf-8',
      clipboard: 'text/plain;charset=utf-8',
    };
    const extensions: Record<ExportFormat, string> = {
      markdown: 'md',
      json: 'json',
      txt: 'txt',
      html: 'html',
      clipboard: 'txt',
    };

    downloadFile(
      previewContent,
      `omniverso-export-${timestamp}.${extensions[options.format]}`,
      mimeTypes[options.format]
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
      <div className="relative w-full max-w-4xl max-h-[90vh] flex flex-col bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/60">
          <div>
            <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
              <Download className="w-5 h-5 text-indigo-400" />
              <span>Exportar Respuestas Seleccionadas</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {selectedMessages.length} de {messages.length} mensajes seleccionados para exportación
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content body */}
        <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Controls column */}
          <div className="lg:col-span-5 space-y-5">
            {/* Format Selector */}
            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-2">
                Formato de Exportación
              </label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'markdown', label: 'Markdown (.md)', icon: FileText },
                  { id: 'json', label: 'JSON (.json)', icon: Code2 },
                  { id: 'txt', label: 'Texto Plano (.txt)', icon: FileCode },
                  { id: 'html', label: 'Documento HTML (.html)', icon: FileCode },
                ].map((fmt) => {
                  const Icon = fmt.icon;
                  const isSelected = options.format === fmt.id;
                  return (
                    <button
                      key={fmt.id}
                      type="button"
                      onClick={() => setOptions({ ...options, format: fmt.id as ExportFormat })}
                      className={`flex items-center gap-2 p-2.5 rounded-xl text-xs font-medium border text-left transition-all ${
                        isSelected
                          ? 'bg-indigo-600/20 border-indigo-500 text-indigo-200 shadow-sm'
                          : 'bg-slate-950/50 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0 text-indigo-400" />
                      <span>{fmt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Inclusions Checkboxes */}
            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-2">
                Campos y Metadatos a Incluir
              </label>
              <div className="space-y-2 p-3 bg-slate-950/60 rounded-xl border border-slate-800 text-xs">
                <label className="flex items-center gap-2.5 text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={options.includeModelName}
                    onChange={(e) => setOptions({ ...options, includeModelName: e.target.checked })}
                    className="rounded border-slate-700 text-indigo-600 focus:ring-indigo-500 bg-slate-900"
                  />
                  <span>Nombre del modelo y proveedor</span>
                </label>
                <label className="flex items-center gap-2.5 text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={options.includeTimestamp}
                    onChange={(e) => setOptions({ ...options, includeTimestamp: e.target.checked })}
                    className="rounded border-slate-700 text-indigo-600 focus:ring-indigo-500 bg-slate-900"
                  />
                  <span>Fecha y marca temporal</span>
                </label>
                <label className="flex items-center gap-2.5 text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={options.includeStats}
                    onChange={(e) => setOptions({ ...options, includeStats: e.target.checked })}
                    className="rounded border-slate-700 text-indigo-600 focus:ring-indigo-500 bg-slate-900"
                  />
                  <span>Métricas técnicas (latencia ms y tokens)</span>
                </label>
                <label className="flex items-center gap-2.5 text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={options.includeThinking}
                    onChange={(e) => setOptions({ ...options, includeThinking: e.target.checked })}
                    className="rounded border-slate-700 text-indigo-600 focus:ring-indigo-500 bg-slate-900"
                  />
                  <span>Cadena de pensamiento previa (CoT / Thinking)</span>
                </label>
              </div>
            </div>

            {/* Quick selection actions */}
            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-2">
                Gestión de Selección Rápida & Memoria
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onSelectAll(true)}
                  className="flex-1 py-1.5 px-3 rounded-lg bg-slate-800 hover:bg-slate-750 text-slate-200 text-xs font-medium transition-colors"
                >
                  Seleccionar Todo ({messages.length})
                </button>
                <button
                  type="button"
                  onClick={() => onSelectAll(false)}
                  className="flex-1 py-1.5 px-3 rounded-lg bg-slate-800/60 hover:bg-slate-800 text-slate-400 hover:text-slate-200 text-xs font-medium transition-colors"
                >
                  Deseleccionar
                </button>
                {onDeleteSelected && selectedMessages.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteSelected();
                      if (selectedMessages.length >= messages.length) onClose();
                    }}
                    className="w-full flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-500/40 text-xs font-semibold transition-colors"
                    title="Eliminar elementos seleccionados del historial para liberar memoria"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                    <span>Borrar Seleccionados del Historial ({selectedMessages.length})</span>
                  </button>
                )}
              </div>
            </div>

            {/* Mini message list selector */}
            <div className="max-h-52 overflow-y-auto space-y-1.5 pr-1">
              <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1">
                <span>Seleccionar o eliminar del historial:</span>
                <span>{selectedMessages.length} marcados</span>
              </div>
              {messages.map((m) => {
                const model = AI_MODELS.find((mod) => mod.id === m.modelId);
                const isUser = m.role === 'user';
                return (
                  <div
                    key={m.id}
                    onClick={() => onToggleSelectMessage(m.id)}
                    className={`flex items-center justify-between p-2 rounded-lg text-xs cursor-pointer border transition-colors group ${
                      m.selectedForExport
                        ? 'bg-indigo-950/40 border-indigo-700 text-slate-200'
                        : 'bg-slate-950/40 border-slate-800/80 text-slate-400 hover:bg-slate-800/40'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      {m.selectedForExport ? (
                        <CheckSquare className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                      ) : (
                        <Square className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                      )}
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0 ${
                        isUser
                          ? 'bg-indigo-600/30 text-indigo-300 border border-indigo-500/40'
                          : 'bg-slate-800 text-slate-300 border border-slate-700'
                      }`}>
                        {isUser ? '👤 Consulta' : `🤖 ${model?.shortName || 'IA'}`}
                      </span>
                      <span className="truncate text-slate-300">{m.content.slice(0, 40)}...</span>
                    </div>

                    {onDeleteMessage && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteMessage(m.id);
                        }}
                        className="p-1 rounded text-slate-500 hover:text-rose-400 hover:bg-rose-950/40 opacity-0 group-hover:opacity-100 transition-opacity ml-2"
                        title="Borrar este elemento del historial"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Live Preview column */}
          <div className="lg:col-span-7 flex flex-col min-h-[300px]">
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold text-slate-300">
                Vista Previa del Archivo ({options.format.toUpperCase()})
              </label>
              <span className="text-[11px] text-slate-500 font-mono">
                {previewContent.length} caracteres
              </span>
            </div>
            <div className="flex-1 rounded-xl bg-slate-950 border border-slate-800 p-4 font-mono text-xs text-slate-300 overflow-y-auto max-h-[420px] whitespace-pre-wrap leading-relaxed shadow-inner">
              {previewContent}
            </div>
          </div>
        </div>

        {/* Footer actions */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-slate-800 bg-slate-950/60">
          <div className="text-xs text-slate-400">
            {selectedMessages.length === 0 ? (
              <span className="text-amber-400">Selecciona al menos una respuesta para exportar</span>
            ) : (
              <span>Listo para descargar o copiar</span>
            )}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              disabled={selectedMessages.length === 0}
              onClick={handleCopy}
              className="flex items-center gap-1.5 py-2 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-200 text-xs font-semibold transition-all shadow-sm"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span className="text-emerald-400">¡Copiado con Éxito!</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>Copiar al Portapapeles</span>
                </>
              )}
            </button>

            <button
              type="button"
              disabled={selectedMessages.length === 0}
              onClick={handleDownload}
              className="flex items-center gap-1.5 py-2 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-semibold transition-all shadow-md"
            >
              <Download className="w-4 h-4" />
              <span>Descargar Archivo</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
