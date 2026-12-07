import unittest,io
from document_export import generate
from docx import Document
from openpyxl import load_workbook
from pypdf import PdfReader
class ExportTests(unittest.TestCase):
 def make(self,fmt,content='Bogotá, año y solución',**kw): return generate(dict(format=fmt,title='Prueba',content=content,**kw))
 def test_docx(self): self.assertIn('Bogotá',Document(io.BytesIO(self.make('docx'))).paragraphs[1].text)
 def test_pdf(self): self.assertIn('Bogotá',PdfReader(io.BytesIO(self.make('pdf'))).pages[0].extract_text())
 def test_xlsx(self):
  ws=load_workbook(io.BytesIO(self.make('xlsx','Ciudad,Valor\nBogotá,=1+1',table=True))).active
  self.assertEqual(ws['A2'].value,'Bogotá'); self.assertEqual(ws['B2'].data_type,'s'); self.assertEqual(ws['B2'].value,'=1+1')
 def test_invalid(self):
  for fmt,content in [('exe','x'),('pdf',''),('docx','\x00')]:
   with self.assertRaises(ValueError): self.make(fmt,content)
