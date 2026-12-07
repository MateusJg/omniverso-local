import sys,json,io,base64,csv
from pathlib import PurePath

def extract(name, raw):
    ext=PurePath(name).suffix.lower(); f=io.BytesIO(raw)
    if ext=='.pdf':
        from pypdf import PdfReader
        return [(f'Página {i+1}',p.extract_text() or '') for i,p in enumerate(PdfReader(f).pages)]
    if ext=='.docx':
        from docx import Document
        d=Document(f); return [('Párrafos', '\n'.join(p.text for p in d.paragraphs))]+[(f'Tabla {i+1}', '\n'.join(' | '.join(c.text for c in r.cells) for r in t.rows)) for i,t in enumerate(d.tables)]
    if ext=='.xlsx':
        from openpyxl import load_workbook
        w=load_workbook(f,read_only=True,data_only=True); out=[]
        for s in w:
            for i,r in enumerate(s.values,1):
                if i>10000: raise ValueError('Máximo 10000 filas por hoja')
                out.append((f'{s.title}, fila {i}', ' | '.join('' if c is None else str(c) for c in r)))
        w.close(); return out
    if ext not in ('.txt','.md','.csv','.json'): raise ValueError('Formato no admitido')
    t=raw.decode('utf-8-sig')
    if ext=='.json': t=json.dumps(json.loads(t),ensure_ascii=False,indent=2)
    return [('Texto',t)]
if __name__=='__main__':
    try:
        d=json.load(sys.stdin); sections=extract(d['name'],base64.b64decode(d['data'],validate=True)); print(json.dumps({'sections':sections},ensure_ascii=False))
    except Exception as e: print(json.dumps({'error':str(e)}))
