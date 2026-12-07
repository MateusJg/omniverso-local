"""Bounded data-only document generation. No user-supplied paths or code."""
import sys,json,io,csv,re,os
sys.path.insert(0,os.path.dirname(__file__))
from advanced_export import word,slides,blocks,picture
from xml.sax.saxutils import escape

def generate(d):
    fmt=d['format']; title=d['title']; text=d['content']
    if fmt not in ('docx','pdf','xlsx','pptx') or not isinstance(title,str) or not isinstance(text,str) or len(title)>150 or len(text)>200000 or not text.strip(): raise ValueError('Entrada inválida')
    if any(ord(c)<32 and c not in '\n\r\t' for c in title+text): raise ValueError('Caracteres de control no permitidos')
    out=io.BytesIO()
    if fmt=='docx':
        word(d,out)
    elif fmt=='pptx':
        slides(d,out)
    elif fmt=='pdf':
        from reportlab.platypus import SimpleDocTemplate,Paragraph,Spacer
        from reportlab.lib.styles import getSampleStyleSheet
        from reportlab.lib.pagesizes import A4
        styles=getSampleStyleSheet(); story=[Paragraph(escape(title),styles['Title'])]
        from reportlab.platypus import Table,TableStyle,Image
        from reportlab.lib import colors
        for k,v in blocks(text):
            if k=='table':
                t=Table([[Paragraph(escape(x),styles['BodyText']) for x in r] for r in v],repeatRows=1,colWidths=[480/len(v[0])]*len(v[0]));t.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,0),colors.lightgrey),('GRID',(0,0),(-1,-1),.5,colors.grey)]));story.append(t)
            elif k in ('latex','chart','mermaid'):story.append(Image(picture(k,v),width=420,height=210))
            else:story.append(Paragraph(escape(v) or '&#160;',styles['Heading2' if k.startswith('h') else 'BodyText']))
            story.append(Spacer(1,4))
        SimpleDocTemplate(out,pagesize=A4,title=title).build(story)
    else:
        from openpyxl import Workbook
        from openpyxl.styles import Font,PatternFill,Alignment
        from openpyxl.utils import get_column_letter
        wb=Workbook(); ws=wb.active; ws.title='Datos'
        rows=list(csv.reader(io.StringIO(text),strict=True)) if d.get('table') else [[line] for line in text.splitlines()]
        if not rows or len(rows)>10000 or max(map(len,rows))>100: raise ValueError('Máximo 10000 filas y 100 columnas')
        for i,row in enumerate(rows,1):
            for j,value in enumerate(row,1):
                if len(value)>32767: raise ValueError('Celda demasiado larga')
                cell=ws.cell(i,j,value); cell.data_type='s'
                if d.get('numeric') and i>1 and re.fullmatch(r'-?(?:0|[1-9]\d{0,13})(?:\.\d{1,10})?',value):cell.value=float(value) if '.' in value else int(value)
                if d.get('formulas') and i>1 and re.fullmatch(r'=(?:SUM|AVERAGE|MIN|MAX)\([A-Z]{1,2}[1-9]\d{0,3}:[A-Z]{1,2}[1-9]\d{0,3}\)',value):cell.value=value
                cell.alignment=Alignment(wrap_text=True,vertical='top')
                if i==1 and d.get('table'): cell.font=Font(bold=True,color='FFFFFF'); cell.fill=PatternFill('solid',fgColor='334155')
        if d.get('table'): ws.freeze_panes='A2'; ws.auto_filter.ref=ws.dimensions
        for j in range(1,ws.max_column+1): ws.column_dimensions[get_column_letter(j)].width=min(65,max(15,max((len(str(ws.cell(i,j).value or '')) for i in range(1,min(ws.max_row,100)+1)),default=15)+2))
        wb.properties.title=title; wb.save(out)
    return out.getvalue()

if __name__=='__main__':
    try: sys.stdout.buffer.write(generate(json.load(sys.stdin)))
    except Exception as e: print(str(e),file=sys.stderr); sys.exit(1)
