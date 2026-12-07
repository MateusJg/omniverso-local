"""Data-only advanced document rendering; no evaluation of user code."""
import re,io,csv,math
from xml.sax.saxutils import escape
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

def node(tag,*children):
    e=OxmlElement('m:'+tag)
    for c in children:e.append(c)
    return e

def run(s):
    t=node('t');t.text=s;return node('r',t)

def equation(s):
    # Recursive bounded subset of LaTeX, native OMML.
    tokens=re.findall(r'\\[A-Za-z]+|\\\\|[{}_^&]|[^{}_^&\\]',s)
    if len(tokens)>2000:raise ValueError('Ecuación demasiado larga')
    i=0
    symbols={'int':'∫','sum':'∑','infty':'∞','alpha':'α','beta':'β','theta':'θ','pi':'π','cdot':'·','times':'×','le':'≤','ge':'≥','neq':'≠','pm':'±','sqrt':'√','lambda':'λ','Delta':'Δ','left':'','right':''}
    def atom(depth):
        nonlocal i
        if depth>40:raise ValueError('Ecuación demasiado anidada')
        if i>=len(tokens):raise ValueError('Ecuación incompleta')
        t=tokens[i];i+=1
        if t=='{':
            a=seq(depth+1)
            if i>=len(tokens) or tokens[i]!='}':raise ValueError('Llaves incompletas')
            i+=1;return a
        if t=='\\frac':return [node('f',node('num',*atom(depth+1)),node('den',*atom(depth+1)))]
        if t=='\\sqrt':return [node('rad',node('deg'),node('e',*atom(depth+1)))]
        return [run(symbols.get(t[1:],t) if t.startswith('\\') else t)]
    def seq(depth):
        nonlocal i
        a=[]
        while i<len(tokens) and tokens[i]!='}':
            if tokens[i] in ('^','_') and a:
                op=tokens[i];i+=1;base=a.pop();arg=atom(depth+1)
                a.append(node('sSup' if op=='^' else 'sSub',node('e',base),node('sup' if op=='^' else 'sub',*arg)))
            else:a.extend(atom(depth))
        return a
    return node('oMath',*seq(0))

def blocks(text):
    lines=text.splitlines();i=0
    while i<len(lines):
        l=lines[i];i+=1
        if l.strip().startswith('```'):
            kind=l.strip()[3:].strip();a=[]
            while i<len(lines) and not lines[i].strip().startswith('```'):a.append(lines[i]);i+=1
            if i<len(lines):i+=1
            yield kind if kind in ('mermaid','chart','latex') else 'text','\n'.join(a);continue
        if l.strip().startswith('$$'):
            a=l.strip()[2:]
            if a.endswith('$$'):yield 'latex',a[:-2];continue
            while i<len(lines) and not lines[i].strip().endswith('$$'):a+='\n'+lines[i];i+=1
            if i<len(lines):a+='\n'+lines[i].strip()[:-2];i+=1
            yield 'latex',a.strip();continue
        if '|' in l and i<len(lines) and re.fullmatch(r'[| :\-]+',lines[i]) and '-' in lines[i]:
            rows=[[x.strip() for x in l.strip().strip('|').split('|')]];i+=1
            while i<len(lines) and '|' in lines[i]:rows.append([x.strip() for x in lines[i].strip().strip('|').split('|')]);i+=1
            if len(rows)>1000 or len(rows[0])>30 or any(len(r)!=len(rows[0]) for r in rows):raise ValueError('Tabla irregular o demasiado grande')
            yield 'table',rows;continue
        m=re.match(r'^(#{1,6})\s+(.*)',l)
        yield ('h'+str(min(len(m[1]),3)),m[2]) if m else ('bullet',l[2:]) if l.startswith(('- ','* ')) else ('text',l)

def picture(kind,value):
    import matplotlib
    matplotlib.use('Agg')
    import matplotlib.pyplot as plt
    fig,ax=plt.subplots(figsize=(6,3))
    try:
        if kind=='latex':
            ax.axis('off');ax.text(.5,.5,'$'+value.replace('\n',' ')+'$',ha='center',va='center',fontsize=16)
        elif kind=='chart':
            rows=list(csv.reader(io.StringIO(value))); pairs=[(r[0],float(r[1])) for r in rows if len(r)==2]
            if not pairs or len(pairs)>30 or any(not math.isfinite(v) for _,v in pairs):raise ValueError('Gráfica inválida')
            ax.bar([x for x,_ in pairs],[v for _,v in pairs]);ax.tick_params(axis='x',labelrotation=25)
        else:
            # Safe subset of Mermaid: simple directed edges, no external renderer.
            edges=[]
            for l in value.splitlines():
                if re.match(r'^\s*(graph|flowchart)\s+',l):continue
                m=re.fullmatch(r'\s*(\w+)(?:\[([^\]]+)\])?\s*-->\s*(\w+)(?:\[([^\]]+)\])?\s*;?\s*',l)
                if not m:raise ValueError('Mermaid: solo aristas A[texto] --> B[texto]')
                edges.append(m.groups())
            if not edges or len(edges)>15:raise ValueError('Diagrama inválido')
            ax.axis('off');labels={}
            for a,b,c,d in edges:labels[a]=b or labels.get(a,a);labels[c]=d or labels.get(c,c)
            pos={k:(.5,1-(j+1)/(len(labels)+1)) for j,k in enumerate(labels)}
            for a,b,c,d in edges:ax.annotate('',xy=pos[c],xytext=pos[a],arrowprops={'arrowstyle':'->','shrinkA':15,'shrinkB':15})
            for k,p in pos.items():ax.text(*p,labels[k],ha='center',va='center',bbox={'boxstyle':'round','fc':'white'})
        out=io.BytesIO();fig.savefig(out,format='png',dpi=150,bbox_inches='tight');out.seek(0);return out
    finally:plt.close(fig)

def word(d,out):
    from docx import Document
    from docx.shared import Pt,Inches
    from docx.oxml import OxmlElement
    doc=Document();apa=d.get('template')=='apa';style=doc.styles['Normal'];style.font.name='Times New Roman' if apa else 'Calibri';style.font.size=Pt(12 if apa else 11)
    if apa:style.paragraph_format.line_spacing=2
    sec=doc.sections[0];sec.top_margin=sec.bottom_margin=sec.left_margin=sec.right_margin=Inches(1)
    def field(p,code):
        f=OxmlElement('w:fldSimple');f.set(qn('w:instr'),code);p._p.append(f)
    if d.get('header'):sec.header.paragraphs[0].text=str(d['header'])[:150]
    if d.get('pages') or apa:field(sec.footer.paragraphs[0],'PAGE')
    doc.add_heading(d['title'],0)
    if d.get('cover'):
        doc.add_paragraph(str(d.get('author',''))[:200]);doc.add_page_break()
    if d.get('toc'):doc.add_heading('Contenido',1);field(doc.add_paragraph(),'TOC \\o "1-3" \\h \\z \\u');doc.add_page_break()
    for k,v in blocks(d['content']):
        if k.startswith('h'):doc.add_heading(v,int(k[1]))
        elif k=='table':
            t=doc.add_table(rows=0,cols=len(v[0]));t.style='Light Shading Accent 1'
            for r in v:
                for c,x in zip(t.add_row().cells,r):c.text=x
        elif k=='latex':doc.add_paragraph()._p.append(equation(v))
        elif k in ('chart','mermaid'):doc.add_picture(picture(k,v),width=Inches(5.5))
        else:doc.add_paragraph(v,style='List Bullet' if k=='bullet' else None)
    doc.save(out)

def slides(d,out):
    from pptx import Presentation
    from pptx.util import Inches,Pt
    p=Presentation();s=p.slides.add_slide(p.slide_layouts[0]);s.shapes.title.text=d['title'];s.placeholders[1].text=str(d.get('author',''))[:200]
    s=None;count=0
    def new(title):
        z=p.slides.add_slide(p.slide_layouts[5]);z.shapes.title.text=title;return z
    for k,v in blocks(d['content']):
        if len(p.slides)>=100:raise ValueError('Máximo 100 diapositivas')
        if k.startswith('h'):s=new(v);count=0;continue
        if not v:continue
        if k in ('latex','chart','mermaid','table'):
            s=new('Tabla' if k=='table' else 'Figura');count=6
            if k=='table':
                if len(v)>12 or len(v[0])>8:raise ValueError('Tabla demasiado grande para diapositiva')
                t=s.shapes.add_table(len(v),len(v[0]),Inches(.5),Inches(1.5),Inches(9),Inches(4)).table
                for i,r in enumerate(v):
                    for j,x in enumerate(r):t.cell(i,j).text=x
            else:s.shapes.add_picture(picture(k,v),Inches(1),Inches(1.5),width=Inches(8))
        else:
            if len(v)>500:raise ValueError('Párrafo de diapositiva demasiado largo (500 caracteres)')
            if s is None or count>=5:s=new('Contenido');count=0
            box=s.shapes.add_textbox(Inches(.7),Inches(1.5+count*.95),Inches(8.6),Inches(.95));box.text_frame.word_wrap=True;box.text_frame.text=v;box.text_frame.paragraphs[0].font.size=Pt(18);count+=1
    p.save(out)
