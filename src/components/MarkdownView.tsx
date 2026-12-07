import {recordTool,downloadToolResult} from '../utils/toolHistory';
import {auditTable, correctTable} from '../../verification.mjs';
import {downloadXlsx} from '../utils/xlsx';
import React, { useState, useEffect } from 'react';
import { Copy, Check, Table as TableIcon, FileSpreadsheet, Play, Terminal, Sparkles, AlertCircle } from 'lucide-react';
import katex from 'katex';
import MermaidView from './MermaidView';
import {parseCsv, parseJsonTable} from '../utils/smartTables';
import {splitResponse, classifyBlock} from '../utils/responseBlocks';

interface MarkdownViewProps {
  content: string;
  className?: string;
  onCodeSelfCorrect?: (code: string, error: string, language: string) => void;
}

interface InteractiveCodeBlockProps {
  language: string;
  code: string;
  index: number;
  copiedIndex: number | null;
  onCopy: (code: string, index: number) => void;
  onSelfCorrect?: (code: string, error: string, language: string) => void;
}

const InteractiveCodeBlock: React.FC<InteractiveCodeBlockProps> = ({
  language,
  code,
  index,
  copiedIndex,
  onCopy,
  onSelfCorrect,
}) => {
  const [isRunning, setIsRunning] = useState(false);
  const [executionResult, setExecutionResult] = useState<{
    stdout: string[];
    result?: string;
    error?: string;
    durationMs?: number;
    provenance?: {id:string;status:string};
  } | null>(null);

  const cleanLang = language.toLowerCase();
  const localMode = ['python','py'].includes(cleanLang)?'python':cleanLang==='sql'?'sql':null;
  const engine = localMode==='python'?'Python restringido':localMode==='sql'?'SQLite temporal':'JavaScript aislado';
  const consoleText = executionResult ? [...executionResult.stdout, executionResult.result ?? '', executionResult.error ?? ''].filter(Boolean).join('\n') : '';
  useEffect(()=>{if(executionResult)recordTool(engine,consoleText,executionResult.error,executionResult.durationMs);},[executionResult]);
  const isExecutable = Boolean(localMode) ||
    cleanLang === 'javascript' ||
    cleanLang === 'js' ||
    cleanLang === 'typescript' ||
    cleanLang === 'ts' ||
    cleanLang === 'node';

  const handleRunCode = async () => {
    if(localMode){if(!window.confirm(`Ejecutar ${localMode} restringido localmente?`))return;setIsRunning(true);setExecutionResult(null);try{const r=await fetch('/api/local-tools',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mode:localMode,source:code})});const d=await r.json();setExecutionResult({stdout:[d.text||'',...(d.tables||[]).map((t:any)=>JSON.stringify(t,null,2))],error:d.error,durationMs:d.elapsedMs,provenance:d.provenance});}catch(e){setExecutionResult({stdout:[],error:String(e)});}finally{setIsRunning(false);}return;}
    setIsRunning(true);
    setExecutionResult(null);

    const startTime = performance.now();

    // Clean simple types for JS execution
    const cleanedCode = code
      .replace(/:\s*(string|number|boolean|any|void|unknown|never|Record<[^>]+>|[A-Z][a-zA-Z0-9]*(\[\])?)\b/g, '')
      .replace(/\binterface\s+[A-Za-z0-9_]+\s*\{[^}]*\}/g, '')
      .replace(/\btype\s+[A-Za-z0-9_]+\s*=[^;]+;/g, '');

    // Execute inside a sandboxed iframe with opaque origin (no access to window, localStorage, or cookies)
    const iframe = document.createElement('iframe');
    iframe.style.display = 'none';
    iframe.sandbox.add('allow-scripts'); // Without allow-same-origin, iframe origin is 'null'

    const executionId = `exec_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    let hasFinished = false;

    const cleanup = () => {
      window.removeEventListener('message', handleIframeMessage);
      if (iframe.parentNode) {
        iframe.parentNode.removeChild(iframe);
      }
      setIsRunning(false);
    };

    const timeoutId = window.setTimeout(() => {
      if (!hasFinished) {
        hasFinished = true;
        setExecutionResult({
          stdout: [],
          error: 'Tiempo de ejecución excedido (Timeout de seguridad: 4s)',
          durationMs: Math.round(performance.now() - startTime),
        });
        cleanup();
      }
    }, 4000);

    const handleIframeMessage = (event: MessageEvent) => {
      if (!event.data || event.data.__execId !== executionId) return;
      if (hasFinished) return;
      hasFinished = true;
      clearTimeout(timeoutId);

      const endTime = performance.now();
      setExecutionResult({
        stdout: event.data.stdout || [],
        result: event.data.result,
        error: event.data.error,
        durationMs: Math.round(endTime - startTime),
      });
      cleanup();
    };

    window.addEventListener('message', handleIframeMessage);

    // Escape script tag closing to prevent HTML breakout
    const escapedCode = cleanedCode.replace(/<\/script>/gi, '<\\/script>');

    iframe.srcdoc = `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body>
<script>
  (function() {
    var logs = [];
    var originalLog = console.log;
    var originalWarn = console.warn;
    var originalError = console.error;

    console.log = function() {
      var args = Array.prototype.slice.call(arguments);
      logs.push(args.map(function(a) { return typeof a === 'object' ? JSON.stringify(a, null, 2) : String(a); }).join(' '));
    };
    console.warn = function() {
      var args = Array.prototype.slice.call(arguments);
      logs.push('[WARN] ' + args.map(function(a) { return typeof a === 'object' ? JSON.stringify(a, null, 2) : String(a); }).join(' '));
    };
    console.error = function() {
      var args = Array.prototype.slice.call(arguments);
      logs.push('[ERROR] ' + args.map(function(a) { return typeof a === 'object' ? JSON.stringify(a, null, 2) : String(a); }).join(' '));
    };

    try {
      var evalResult = (function() {
        ${escapedCode}
      })();
      window.parent.postMessage({
        __execId: '${executionId}',
        stdout: logs,
        result: evalResult !== undefined ? String(evalResult) : undefined
      }, '*');
    } catch(err) {
      window.parent.postMessage({
        __execId: '${executionId}',
        stdout: logs,
        error: err && err.message ? err.message : String(err)
      }, '*');
    }
  })();
</script>
</body>
</html>`;

    document.body.appendChild(iframe);
  };

  return (
    <div className="my-3 rounded-xl overflow-hidden border border-slate-800 bg-slate-900/90 shadow-sm">
      <div className="flex items-center justify-between px-3.5 py-1.5 bg-slate-950/80 border-b border-slate-800/80 text-xs text-slate-400">
        <div className="flex items-center gap-2">
          <span className="font-mono text-[11px] font-semibold text-indigo-400 uppercase tracking-wider">
            {language}
          </span>
          {isExecutable && (
            <span className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-mono">
              {localMode ? "Herramienta local restringida" : "Sandbox JS Aislado"}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          {isExecutable && (
            <button
              type="button"
              onClick={handleRunCode}
              disabled={isRunning}
              className="flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[11px] font-semibold bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/25 hover:text-emerald-200 transition-colors shadow-sm"
              title="Ejecutar código con restricciones"
            >
              <Play className="w-3 h-3 fill-emerald-400 text-emerald-400" />
              <span>{isRunning ? 'Ejecutando...' : 'Ejecutar'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onCopy(code, index)}
            className="flex items-center gap-1 px-2 py-0.5 rounded text-[11px] hover:text-slate-200 hover:bg-slate-800/60 transition-colors"
          >
            {copiedIndex === index ? (
              <>
                <Check className="w-3 h-3 text-emerald-400" />
                <span className="text-emerald-400 font-medium">Copiado</span>
              </>
            ) : (
              <>
                <Copy className="w-3 h-3" />
                <span>Copiar</span>
              </>
            )}
          </button>
        </div>
      </div>

      <pre className="p-3.5 text-xs font-mono text-slate-200 overflow-x-auto leading-normal">
        <code>{code}</code>
      </pre>

      {/* Execution Output Drawer */}
      {executionResult && (
        <div className="border-t border-slate-800 bg-slate-950/95 p-3 space-y-2">
          <div className="flex items-center justify-between text-[11px]">
            <span className="flex items-center gap-1.5 font-mono font-bold text-slate-300">
              <Terminal className="w-3.5 h-3.5 text-indigo-400" />
              Consola de Ejecución ({executionResult.durationMs ?? 0} ms) · {engine} · 0 tokens IA {executionResult.provenance && `· ${executionResult.provenance.status} · ${executionResult.provenance.id}`}
            </span>
            {executionResult.error && onSelfCorrect && (
              <button
                type="button"
                onClick={() => onSelfCorrect(code, executionResult.error!, language)}
                className="flex items-center gap-1 px-2 py-0.5 rounded bg-indigo-600/30 border border-indigo-500/50 text-indigo-200 hover:bg-indigo-600/50 text-[10px] font-semibold transition-all shadow-sm"
                title="Enviar error a la IA para auto-corrección autónoma"
              >
                <Sparkles className="w-3 h-3 text-amber-300" />
                <span>Auto-corregir con IA</span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-3 text-xs"><span className={executionResult.error?"text-rose-400":"text-emerald-400"}>{executionResult.error?"Error":"Ejecución correcta"}</span><button onClick={()=>onCopy(consoleText,index)}>Copiar resultado</button><button onClick={()=>downloadToolResult(consoleText)}>Descargar TXT</button></div>
          {executionResult.stdout.some(Boolean) && (
            <div className="font-mono text-xs text-slate-300 bg-slate-900/80 p-2 rounded-lg border border-slate-800/80 space-y-0.5">
              {executionResult.stdout.map((line, lIdx) => (
                <div key={lIdx} className="leading-relaxed whitespace-pre-wrap">
                  {line}
                </div>
              ))}
            </div>
          )}

          {executionResult.result !== undefined && (
            <div className="font-mono text-xs text-emerald-400 bg-emerald-950/20 p-2 rounded-lg border border-emerald-900/40">
              <span className="text-slate-500 mr-2">&lt;= Retorno:</span>
              {executionResult.result}
            </div>
          )}

          {executionResult.error && (
            <div className="font-mono text-xs text-rose-400 bg-rose-950/30 p-2.5 rounded-lg border border-rose-900/50 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <span className="font-bold block text-rose-300">Error de ejecución:</span>
                <span className="whitespace-pre-wrap">{executionResult.error}</span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

function MathFormula({ formula, displayMode = false }: { formula: string; displayMode?: boolean }) {
  try {
    const html = katex.renderToString(formula.trim(), {
      displayMode,
      throwOnError: true,
      trust: false,
      maxExpand: 1000,
      maxSize: 20,
    });

    if (displayMode) {
      return (
        <div
          className="my-3 py-3 px-4 overflow-x-auto rounded-xl bg-slate-900/90 border border-slate-800 text-center text-indigo-100 shadow-inner"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      );
    }

    return (
      <span
        className="inline-block px-1 font-serif text-indigo-200 align-baseline"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  } catch {
    return <span className="font-mono text-xs text-rose-300">${formula}$</span>;
  }
}

// Helper to safely split markdown table row by '|' while respecting escaped pipes '\|'
function splitTableRow(line: string): string[] {
  let cleaned = line.trim();
  if (cleaned.startsWith('|')) cleaned = cleaned.slice(1);
  if (cleaned.endsWith('|')) cleaned = cleaned.slice(0, -1);

  // Preserve escaped pipes
  const placeholder = '___ESCAPED_PIPE___';
  const protectedLine = cleaned.replace(/\\\|/g, placeholder);
  return protectedLine
    .split('|')
    .map((cell) => cell.replace(new RegExp(placeholder, 'g'), '|').trim());
}

// Helper to check if a line is a markdown table separator (e.g. |:---|:---:|---:| or |---|---| or ---|---)
function isTableSeparator(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.includes('-') || !trimmed.includes('|')) return false;
  // A table separator line consists exclusively of pipes '|', dashes '-', colons ':', and whitespace
  if (!/^[\s|:\-]+$/.test(trimmed)) return false;
  // It must contain at least two dashes
  const dashCount = (trimmed.match(/-/g) || []).length;
  return dashCount >= 2;
}

// Helper to determine text alignment for each column
function parseAlignment(cell: string): 'left' | 'center' | 'right' {
  const trimmed = cell.trim();
  const startsWithColon = trimmed.startsWith(':');
  const endsWithColon = trimmed.endsWith(':');
  if (startsWithColon && endsWithColon) return 'center';
  if (endsWithColon) return 'right';
  return 'left';
}

interface ParsedTable {
  headers: string[];
  alignments: ('left' | 'center' | 'right')[];
  rows: string[][];
}

// Interactive Table component with clear cell borders, column headers, zebra rows and CSV copy
const FormattedTable: React.FC<{ table: ParsedTable; literal?: boolean }> = ({ table, literal = false }) => {
  const [copied, setCopied] = useState(false);
  const [applied, setApplied] = useState(false);
  const correction = correctTable(table.headers,table.rows);
  const activeRows = applied && correction ? correction.rows : table.rows;
  const issues = auditTable(table.headers,activeRows);
  const changes = correction?.changes || [];

  const csvText = () => {
    const csvContent = [
      table.headers.map((h) => `"${h.replace(/"/g, '""')}"`).join(','),
      ...activeRows.map((row) =>
        row.map((cell) => `"${(cell || '').replace(/"/g, '""')}"`).join(',')
      ),
    ].join('\n');

    return csvContent;
  };
  const handleCopyAsCsv = async () => {
    try { await navigator.clipboard.writeText(csvText()); } catch { return; }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getAlignmentClass = (align: 'left' | 'center' | 'right') => {
    switch (align) {
      case 'center':
        return 'text-center';
      case 'right':
        return 'text-right';
      default:
        return 'text-left';
    }
  };

  return (
    <div className="my-4 rounded-xl border border-slate-700/80 bg-slate-900/90 shadow-md overflow-hidden animate-in fade-in">
      {/* Table utility bar */}
      <div className="flex items-center justify-between px-3.5 py-2 bg-slate-950/80 border-b border-slate-800 text-xs text-slate-400">
        <div className="flex items-center gap-2">
          <TableIcon className="w-3.5 h-3.5 text-indigo-400" />
          <span className="font-semibold text-slate-300">Tabla de Datos</span>
          <span className="text-[10px] text-slate-500 font-mono">
            ({table.headers.length} columnas · {table.rows.length} filas)
          </span>
        </div>
        <button
          type="button"
          onClick={handleCopyAsCsv}
          className="flex items-center gap-1 px-2 py-1 rounded-md bg-slate-800 hover:bg-slate-750 text-[11px] text-slate-300 hover:text-white border border-slate-700/70 transition-colors shadow-xs"
          title="Copiar contenido de la tabla en formato CSV (compatible con Excel y Google Sheets)"
        >
          {copied ? (
            <>
              <Check className="w-3 h-3 text-emerald-400" />
              <span className="text-emerald-400 font-medium">¡Copiado!</span>
            </>
          ) : (
            <>
              <FileSpreadsheet className="w-3 h-3 text-indigo-400" />
              <span>Copiar CSV</span>
            </>
          )}
        </button>
      </div>

      {issues.length>0&&<div className="p-3 text-amber-300 text-xs">Verificación local: {issues.join(" · ")}</div>}
      <div className="px-3 py-1 text-xs"><button onClick={()=>{const url=URL.createObjectURL(new Blob(["\uFEFF",csvText()],{type:"text/csv;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download="tabla.csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}}>Descargar CSV</button> <button className="ml-3" onClick={()=>downloadXlsx([table.headers,...activeRows]).catch(e=>alert(String(e)))}>Descargar XLSX</button></div>
      {changes.length>0 && <div className="px-3 py-2 text-xs space-y-2"><div className={applied?'text-emerald-400':'text-amber-300'}>{applied?'Correcciones locales aplicadas (original conservado)':'Correcciones locales disponibles'}</div>{changes.map(c=><div key={`${c.row}-${c.col}`}>{table.headers[c.col]}: {c.before} → {c.after}</div>)}<button className="rounded bg-indigo-700 px-3 py-2" onClick={()=>setApplied(v=>!v)}>{applied?'Restaurar original':'Aplicar correcciones locales'}</button></div>}
      {/* Grid Table */}
      <div className="overflow-x-auto max-w-full">
        <table className="w-full text-xs text-left border-collapse">
          {/* Column Headers */}
          <thead>
            <tr className="bg-slate-800/95 border-b-2 border-slate-700 text-slate-100 font-bold uppercase tracking-wider text-[11px]">
              {table.headers.map((header, idx) => (
                <th
                  key={idx}
                  className={`px-4 py-3 border-r border-slate-700/70 last:border-r-0 whitespace-nowrap ${getAlignmentClass(
                    table.alignments[idx] || 'left'
                  )}`}
                >
                  {literal ? header : renderInlineFormatting(header)}
                </th>
              ))}
            </tr>
          </thead>

          {/* Table Body Cells */}
          <tbody className="divide-y divide-slate-800/80">
            {activeRows.map((row, rIdx) => (
              <tr
                key={rIdx}
                className="even:bg-slate-900/40 odd:bg-slate-950/70 hover:bg-indigo-950/25 transition-colors border-b border-slate-800/80 last:border-b-0"
              >
                {table.headers.map((_, cIdx) => {
                  const cellValue = row[cIdx] || '';
                  return (
                    <td
                      key={cIdx}
                      className={`px-4 py-2.5 border-r border-slate-800/80 last:border-r-0 text-slate-200 leading-relaxed ${changes.some(c=>c.row===rIdx&&c.col===cIdx)?(applied?'bg-emerald-900/40':'bg-red-900/40'):''} ${getAlignmentClass(
                        table.alignments[cIdx] || 'left'
                      )}`}
                    >
                      {literal ? cellValue : renderInlineFormatting(cellValue)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const MarkdownView = React.memo(function MarkdownView({ content, className = '', onCodeSelfCorrect }: MarkdownViewProps) {
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const handleCopyCode = (code: string, index: number) => {
    navigator.clipboard.writeText(code);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  // 1. Split by code blocks ```...```
  const listState = {next: 1, continuing: false};
  const codeParts = splitResponse(content);
  return (
    <div className={`text-sm leading-relaxed space-y-3 ${className}`} data-renderer-version="3.0.6">
      {codeParts.map((block, index) => {
        const part = block.content;
        if (block.kind === 'code') {
          const language = block.language || 'code';
          const codeContent = part;
          const result = classifyBlock(language, codeContent);
          const fallback = (
            <InteractiveCodeBlock
              key={index}
              language={language}
              code={codeContent}
              index={index}
              copiedIndex={copiedIndex}
              onCopy={handleCopyCode}
              onSelfCorrect={onCodeSelfCorrect}
            />
          );
          if (result.kind === 'math') return <div key={index}><MathFormula formula={result.formula} displayMode/><details><summary className="text-xs text-slate-400">Ver código original</summary>{fallback}</details></div>;
          if (result.kind === 'mermaid') return <MermaidView key={index} code={codeContent} fallback={fallback}/>;
          if (result.kind === 'markdown') return <details open key={index}><summary className="text-xs text-indigo-300">Markdown · tabla detectada</summary>{renderMarkdownBlocks(codeContent,`fence-${index}`)}<details><summary className="text-xs">Ver código original</summary>{fallback}</details></details>;
          if (result.kind === 'table') return <div key={index}><div className="text-xs text-indigo-300">{language.toUpperCase()} · tabla detectada</div><FormattedTable literal table={{headers:result.data[0],rows:result.data.slice(1),alignments:[]}}/><details><summary className="text-xs">Ver código original</summary>{fallback}</details></div>;
          if (language === 'json') {
            try {
              const obj = JSON.parse(codeContent);
              if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
                const entries = Object.entries(obj);
                if (entries.length > 0 && entries.length <= 40 && entries.every(([,v]) => v === null || ['number','string','boolean'].includes(typeof v))) return <div key={index} className="space-y-2"><p className="text-xs text-indigo-300">JSON · indicadores</p><div className="grid grid-cols-1 sm:grid-cols-2 gap-2">{entries.map(([k,v])=><div key={k} className="border border-slate-700 rounded p-3"><p className="text-xs text-slate-400">{k.replace(/_/g,' ')}</p><p className="text-lg break-words">{String(v)}</p></div>)}</div><details><summary className="text-xs">Ver código original</summary>{fallback}</details></div>;
              }
              return <div key={index}><p className="text-xs text-slate-400">JSON válido · vista de código</p>{fallback}</div>;
            } catch { return <div key={index}><p className="text-xs text-amber-300">JSON inválido; se conserva el original.</p>{fallback}</div>; }
          }
          if (['csv','json','markdown','md'].includes(language)) return <div key={index}><p className="text-xs text-amber-300">Formato no tabular, ambiguo o inválido; se conserva el original.</p>{fallback}</div>;
          return fallback;
        }
        const trimmedPart = part.trim();
        if (/^(?:graph|flowchart)\s+(?:TD|TB|BT|LR|RL)\b/.test(trimmedPart)) return <MermaidView key={index} code={trimmedPart} fallback={<pre className="overflow-auto">{trimmedPart}</pre>}/>;
        const rawData = /^[\[{]/.test(trimmedPart) ? parseJsonTable(trimmedPart) : (trimmedPart.startsWith('"') || trimmedPart.split("\n").length >= 3) ? parseCsv(trimmedPart) : null;
        if(rawData) return <FormattedTable key={index} literal table={{headers:rawData[0],rows:rawData.slice(1),alignments:[]}}/>;

        // 2. Split non-code part by block math ($$...$$ or \[...\])
        const mathBlocks = part.split(/(\$\$[\s\S]*?\$\$|\\\[[\s\S]*?\\\])/g);

        return (
          <React.Fragment key={index}>
            {mathBlocks.map((mathPart, mIdx) => {
              if (mathPart.startsWith('$$') && mathPart.endsWith('$$') && mathPart.length > 4) {
                return (
                  <MathFormula
                    key={`math-${mIdx}`}
                    formula={mathPart.slice(2, -2)}
                    displayMode={true}
                  />
                );
              }
              if (mathPart.startsWith('\\[') && mathPart.endsWith('\\]') && mathPart.length > 4) {
                return (
                  <MathFormula
                    key={`math-${mIdx}`}
                    formula={mathPart.slice(2, -2)}
                    displayMode={true}
                  />
                );
              }

              // Parse block level markdown lines (paragraphs, tables, lists, headers, quotes)
              return (
                <React.Fragment key={`text-${mIdx}`}>
                  {renderMarkdownBlocks(mathPart, `blk-${index}-${mIdx}`, listState)}
                </React.Fragment>
              );
            })}
          </React.Fragment>
        );
      })}
    </div>
  );
});

// Line-by-line scanner that extracts tables, lists, blockquotes, headers and paragraphs
function renderMarkdownBlocks(rawText: string, keyPrefix: string, listState = {next: 1, continuing: false}): React.ReactNode[] {
  const lines = rawText.split('\n');
  const nodes: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    // Skip empty lines
    if (!trimmed) {
      i++;
      continue;
    }

    if (!/^\d+\.\s+/.test(trimmed)) listState.continuing = false;
    // 1. Table Detection:
    // Check if current line contains '|' and next line is a markdown table separator
    if (i + 1 < lines.length && line.includes('|') && isTableSeparator(lines[i + 1])) {
      const headerLine = lines[i];
      const separatorLine = lines[i + 1];

      const headers = splitTableRow(headerLine);
      const separatorCells = splitTableRow(separatorLine);
      const alignments = separatorCells.map(parseAlignment);

      // Collect all contiguous table row lines
      const rows: string[][] = [];
      let rowIdx = i + 2;

      while (rowIdx < lines.length) {
        const rowLine = lines[rowIdx].trim();
        // A table row must contain '|' and not be a separator
        if (rowLine && rowLine.includes('|') && !isTableSeparator(rowLine)) {
          rows.push(splitTableRow(rowLine));
          rowIdx++;
        } else {
          break;
        }
      }

      if (headers.length > 0 && rows.length > 0) {
        nodes.push(
          <FormattedTable
            key={`${keyPrefix}-table-${i}`}
            table={{ headers, alignments, rows }}
          />
        );
        i = rowIdx;
        continue;
      }
    }

    // 2. Headers
    if (trimmed.startsWith('#### ')) {
      nodes.push(
        <h4 key={`${keyPrefix}-h4-${i}`} className="text-sm font-bold text-slate-200 mt-3 mb-1.5">
          {renderInlineFormatting(trimmed.slice(5))}
        </h4>
      );
      i++;
      continue;
    }
    if (trimmed.startsWith('### ')) {
      nodes.push(
        <h3 key={`${keyPrefix}-h3-${i}`} className="text-base font-bold text-slate-100 mt-4 mb-2">
          {renderInlineFormatting(trimmed.slice(4))}
        </h3>
      );
      i++;
      continue;
    }
    if (trimmed.startsWith('## ')) {
      nodes.push(
        <h2 key={`${keyPrefix}-h2-${i}`} className="text-lg font-bold text-slate-100 mt-5 mb-2.5">
          {renderInlineFormatting(trimmed.slice(3))}
        </h2>
      );
      i++;
      continue;
    }
    if (trimmed.startsWith('# ')) {
      nodes.push(
        <h1 key={`${keyPrefix}-h1-${i}`} className="text-xl font-extrabold text-slate-100 mt-6 mb-3">
          {renderInlineFormatting(trimmed.slice(2))}
        </h1>
      );
      i++;
      continue;
    }

    // 3. Horizontal Rule
    if (/^(\*{3,}|-{3,}|_{3,})$/.test(trimmed)) {
      nodes.push(
        <hr key={`${keyPrefix}-hr-${i}`} className="my-4 border-t border-slate-800" />
      );
      i++;
      continue;
    }

    // 4. Blockquotes
    if (trimmed.startsWith('> ')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s*/, ''));
        i++;
      }
      nodes.push(
        <blockquote
          key={`${keyPrefix}-quote-${i}`}
          className="border-l-3 border-indigo-500/70 pl-3 py-1 my-2 bg-indigo-950/20 text-slate-300 italic rounded-r-lg"
        >
          {quoteLines.map((ql, qIdx) => (
            <p key={qIdx}>{renderInlineFormatting(ql)}</p>
          ))}
        </blockquote>
      );
      continue;
    }

    // 5. Unordered List
    if (/^[-*+]\s+/.test(trimmed)) {
      const listItems: string[] = [];
      while (i < lines.length && /^[-*+]\s+/.test(lines[i].trim())) {
        listItems.push(lines[i].trim().replace(/^[-*+]\s+/, ''));
        i++;
      }
      nodes.push(
        <ul
          key={`${keyPrefix}-ul-${i}`}
          className="list-disc list-inside space-y-1.5 my-2.5 text-slate-200 pl-1 leading-relaxed"
        >
          {listItems.map((item, itIdx) => (
            <li key={itIdx} className="text-slate-200">
              {renderInlineFormatting(item)}
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // 6. Ordered List
    if (/^\d+\.\s+/.test(trimmed)) {
      const explicit = Number(trimmed.match(/^\d+/)?.[0] || 1);
      const start = listState.continuing && explicit === 1 ? listState.next : explicit;
      const listItems: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        listItems.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i++;
      }
      listState.next = start + listItems.length; listState.continuing = true;
      nodes.push(
        <ol start={start}
          key={`${keyPrefix}-ol-${i}`}
          className="list-decimal list-inside space-y-1.5 my-2.5 text-slate-200 pl-1 leading-relaxed"
        >
          {listItems.map((item, itIdx) => (
            <li key={itIdx} className="text-slate-200">
              {renderInlineFormatting(item)}
            </li>
          ))}
        </ol>
      );
      continue;
    }

    // 7. Regular Paragraph (group consecutive non-empty lines)
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].trim().startsWith('#') &&
      !lines[i].trim().startsWith('>') &&
      !/^[-*+]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim()) &&
      !(i + 1 < lines.length && lines[i].includes('|') && isTableSeparator(lines[i + 1]))
    ) {
      paraLines.push(lines[i]);
      i++;
    }

    if (paraLines.length === 0) {
      // Unsupported or incomplete Markdown must always advance the scanner.
      nodes.push(<p key={`${keyPrefix}-fallback-${i}`} className="whitespace-pre-wrap">{lines[i]}</p>);
      i++;
      continue;
    }
    if (paraLines.length > 0) {
      nodes.push(
        <p key={`${keyPrefix}-p-${i}`} className="text-slate-200 leading-relaxed whitespace-pre-wrap">
          {renderInlineFormatting(paraLines.join('\n'))}
        </p>
      );
    }
  }

  return nodes;
}

function renderInlineFormatting(text: string): React.ReactNode {
  // Regex token parser for:
  // 1. Inline code: `...`
  // 2. Inline LaTeX Math: $...$ or \(...\)
  // 3. Bold: **...**
  // 4. Italic: *...*
  // 5. Links: [text](url)
  const tokenRegex =
    /(`[^`]+`|\$(?!\d|\s)(?:\\.|[^\$\n])+?(?<!\s)\$|\\\([\s\S]*?\\\)|\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/g;
  const tokens = text.split(tokenRegex);

  return tokens.map((token, i) => {
    if (!token) return null;

    // Inline code
    if (token.startsWith('`') && token.endsWith('`') && token.length > 2) {
      return (
        <code
          key={i}
          className="px-1.5 py-0.5 mx-0.5 rounded bg-slate-800/80 text-indigo-300 font-mono text-[12px] border border-slate-700/60"
        >
          {token.slice(1, -1)}
        </code>
      );
    }

    // Inline LaTeX Math $...$
    if (token.startsWith('$') && token.endsWith('$') && token.length > 2) {
      return (
        <MathFormula
          key={i}
          formula={token.slice(1, -1)}
          displayMode={false}
        />
      );
    }

    // Inline LaTeX Math \(...\)
    if (token.startsWith('\\(') && token.endsWith('\\)') && token.length > 4) {
      return (
        <MathFormula
          key={i}
          formula={token.slice(2, -2)}
          displayMode={false}
        />
      );
    }

    // Bold
    if (token.startsWith('**') && token.endsWith('**') && token.length > 4) {
      return (
        <strong key={i} className="font-semibold text-slate-100">
          {token.slice(2, -2)}
        </strong>
      );
    }

    // Italic
    if (token.startsWith('*') && token.endsWith('*') && token.length > 2) {
      return (
        <em key={i} className="italic text-slate-300">
          {token.slice(1, -1)}
        </em>
      );
    }

    // Link
    const linkMatch = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (linkMatch) {
      return (
        <a
          key={i}
          href={linkMatch[2]}
          target="_blank"
          rel="noopener noreferrer"
          className="text-indigo-400 hover:text-indigo-300 underline underline-offset-2 transition-colors"
        >
          {linkMatch[1]}
        </a>
      );
    }

    return token;
  });
}
