import unittest,io,zipfile
from document_export import generate
from docx import Document
from pptx import Presentation
from openpyxl import load_workbook
from pypdf import PdfReader
class Advanced(unittest.TestCase):
 def make(self,f,c,**kw):return generate(dict(format=f,title='Prueba',content=c,**kw))
 def test_word(self):
  b=self.make('docx','$$\\frac{8}{3}$$\n| A | B |\n|---|---|\n|1|2|',template='apa',cover=True,toc=True,pages=True)
  self.assertEqual(len(Document(io.BytesIO(b)).tables),1)
  with zipfile.ZipFile(io.BytesIO(b)) as z:
   x=z.read('word/document.xml');self.assertIn(b'<m:f>',x);self.assertIn(b'TOC',x)
 def test_pptx(self):self.assertEqual(len(Presentation(io.BytesIO(self.make('pptx','# Resultados\n- Bogotá'))).slides),2)
 def test_numeric(self):
  w=load_workbook(io.BytesIO(self.make('xlsx','A,B\n12,=SUM(A2:A3)\n3,=HYPERLINK(""x"")',table=True,numeric=True,formulas=True))).active
  self.assertEqual(w['A2'].value,12);self.assertEqual(w['B2'].data_type,'f');self.assertEqual(w['B3'].data_type,'s')
 def test_pdf(self):self.assertTrue(PdfReader(io.BytesIO(self.make('pdf','$$\\frac{8}{3}$$\n```chart\nA,2\nB,3\n```'))).pages)
 def test_mermaid(self):self.assertEqual(len(Document(io.BytesIO(self.make('docx','```mermaid\ngraph TD\nA[Inicio] --> B[Fin]\n```'))).inline_shapes),1)
