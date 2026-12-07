import { ChatMessage, ExportOptions } from '../types/models';
import { AI_MODELS } from '../data/models';

function getModelName(modelId?: string): string {
  if (!modelId) return 'Asistente IA';
  const found = AI_MODELS.find((m) => m.id === modelId);
  return found ? `${found.name} (${found.provider})` : modelId;
}

export function generateExportContent(
  messages: ChatMessage[],
  options: ExportOptions
): string {
  if (options.format === 'json') {
    const exportData = messages.map((m) => ({
      id: m.id,
      role: m.role,
      model: options.includeModelName ? getModelName(m.modelId) : undefined,
      content: m.content,
      timestamp: options.includeTimestamp ? new Date(m.timestamp).toISOString() : undefined,
      latencyMs: options.includeStats ? m.latencyMs : undefined,
      tokensEstimate: options.includeStats ? m.tokensEstimate : undefined,
      thinking: options.includeThinking ? m.thinking : undefined,
      isWinner: m.isWinner,
    }));
    return JSON.stringify(exportData, null, 2);
  }

  if (options.format === 'markdown') {
    let md = `# Reporte de Consultas y Respuestas IA - OmniVerso\n`;
    md += `*Exportado el: ${new Date().toLocaleString('es-ES')}*\n`;
    md += `*Total de elementos seleccionados: ${messages.length}*\n\n---\n\n`;

    messages.forEach((m, idx) => {
      const isUser = m.role === 'user';
      const speakerName = isUser ? '👤 Consulta del Usuario' : `🤖 Respuesta: ${getModelName(m.modelId)}`;
      
      md += `### ${idx + 1}. ${speakerName}\n`;
      
      const metaItems: string[] = [];
      if (options.includeTimestamp) {
        metaItems.push(`**Fecha:** ${new Date(m.timestamp).toLocaleTimeString('es-ES')}`);
      }
      if (!isUser && options.includeStats) {
        if (m.latencyMs) metaItems.push(`**Latencia:** ${m.latencyMs} ms`);
        if (m.tokensEstimate) metaItems.push(`**Tokens est.:** ~${m.tokensEstimate}`);
      }
      if (m.isWinner) {
        metaItems.push(`⭐ **Respuesta Ganadora**`);
      }
      
      if (metaItems.length > 0) {
        md += `${metaItems.join(' · ')}\n\n`;
      }

      if (options.includeThinking && m.thinking) {
        md += `> **Cadena de razonamiento (CoT):**\n`;
        md += `> ${m.thinking.replace(/\n/g, '\n> ')}\n\n`;
      }

      md += `${m.content}\n\n---\n\n`;
    });

    return md;
  }

  if (options.format === 'txt') {
    let txt = `====================================================\n`;
    txt += `OMNIVERSO - EXPORTACIÓN DE RESPUESTAS MULTIMODELO\n`;
    txt += `Fecha: ${new Date().toLocaleString('es-ES')}\n`;
    txt += `====================================================\n\n`;

    messages.forEach((m, idx) => {
      const isUser = m.role === 'user';
      const speaker = isUser ? 'USUARIO' : getModelName(m.modelId).toUpperCase();
      txt += `[${idx + 1}] ${speaker}\n`;
      if (!isUser && options.includeStats && m.latencyMs) {
        txt += `Latencia: ${m.latencyMs}ms | Tokens est.: ${m.tokensEstimate || '-'}\n`;
      }
      txt += `----------------------------------------------------\n`;
      if (options.includeThinking && m.thinking) {
        txt += `[Razonamiento previo]:\n${m.thinking}\n\n[Respuesta final]:\n`;
      }
      txt += `${m.content}\n\n\n`;
    });

    return txt;
  }

  if (options.format === 'html') {
    let html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <title>OmniVerso - Exportación</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; line-height: 1.6; max-width: 800px; margin: 40px auto; padding: 20px; color: #1e293b; background: #f8fafc; }
    .card { background: white; border: 1px solid #e2e8f0; border-radius: 8px; padding: 20px; margin-bottom: 24px; box-shadow: 0 1px 3px rgba(0,0,0,0.05); }
    .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #f1f5f9; padding-bottom: 12px; margin-bottom: 12px; }
    .model { font-weight: 700; color: #3b82f6; font-size: 1.1em; }
    .meta { color: #64748b; font-size: 0.85em; }
    .thinking { background: #f1f5f9; border-left: 3px solid #6366f1; padding: 12px; margin-bottom: 16px; font-size: 0.9em; font-family: monospace; white-space: pre-wrap; }
    .content { white-space: pre-wrap; }
    .winner { display: inline-block; background: #fef08a; color: #854d0e; padding: 2px 8px; border-radius: 4px; font-size: 0.8em; font-weight: 600; margin-left: 8px; }
  </style>
</head>
<body>
  <h1>Reporte de Comparación OmniVerso</h1>
  <p style="color: #64748b;">Generado el ${new Date().toLocaleString('es-ES')}</p>`;

    messages.forEach((m) => {
      const isUser = m.role === 'user';
      html += `
  <div class="card">
    <div class="header">
      <span class="model">${isUser ? 'Usuario' : getModelName(m.modelId)} ${m.isWinner ? '<span class="winner">⭐ Ganadora</span>' : ''}</span>
      <span class="meta">${options.includeTimestamp ? new Date(m.timestamp).toLocaleTimeString('es-ES') : ''} ${!isUser && options.includeStats && m.latencyMs ? `· ${m.latencyMs}ms` : ''}</span>
    </div>`;

      if (options.includeThinking && m.thinking) {
        html += `\n    <div class="thinking"><strong>Cadena de pensamiento:</strong><br>${m.thinking}</div>`;
      }

      html += `\n    <div class="content">${m.content.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</div>
  </div>`;
    });

    html += `\n</body>\n</html>`;
    return html;
  }

  return '';
}

export function downloadFile(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
