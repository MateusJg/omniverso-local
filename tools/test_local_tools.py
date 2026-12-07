import unittest, sqlite3
from local_tools import run
class Tools(unittest.TestCase):
 def test_calc(self): self.assertEqual(run({'mode':'calculator','source':'120+180+75+90+35'})['text'],'500')
 def test_symbolic(self): self.assertEqual(run({'mode':'symbolic','source':'integrate(x**2,(x,0,2))'})['text'],'8/3')
 def test_python(self): self.assertEqual(run({'mode':'python','source':'a=sum(range(1,11))\nprint(a)'})['text'],'55')
 def test_sql(self): self.assertEqual(run({'mode':'sql','source':'CREATE TABLE t(x); INSERT INTO t VALUES(2),(3); SELECT sum(x) FROM t;'})['tables'][0]['rows'],[(5,)])
 def test_restricted(self):
  for mode,source in [('python','import os'),('symbolic','simplify("x")'),('sql',"ATTACH DATABASE 'x.db' AS x;")]:
   with self.assertRaises((ValueError,sqlite3.DatabaseError)): run({'mode':mode,'source':source})
 def test_extended(self):
  cases={'Function("y")(x)':'y(x)','dsolve(Eq(diff(y(x),x),-0.1*(y(x)-25)),y(x),ics={y(0):80})':'Eq(y(x), 25.0 + 55.0*exp(-0.1*x))','Matrix([[1,2],[3,4]]).det()':'-2','det(Matrix([[1,2],[3,4]]))':'-2','Matrix([[1,2],[3,4]]).inv()':'Matrix([[-2, 1], [3/2, -1/2]])','Matrix([[1,2],[3,4]]).T':'Matrix([[1, 3], [2, 4]])','integrate(1/(x**2-1),x)':'log(x - 1)/2 - log(x + 1)/2','solve(Eq(x**2-5*x+6,0),x)':'[2, 3]'}
  for source,expected in cases.items():
   with self.subTest(source=source): self.assertEqual(run({'mode':'symbolic','source':source})['text'],expected)
 def test_extended_restrictions(self):
  for source in ['Matrix([[1]]).__class__','Matrix([[1]]).evalf()','Function("__bad")(x)','__import__("os")','dsolve(y(x),evil=1)','(sqrt(4))(x)']:
   with self.subTest(source=source), self.assertRaises(ValueError): run({'mode':'symbolic','source':source})
 def test_loops(self):
  self.assertEqual(run({'mode':'python','source':'suma=0\nfor i in range(1,101):\n suma += i\nprint(suma)'})['text'],'5050')
  self.assertEqual(run({'mode':'python','source':'s=0\nfor i in range(10):\n if i%2==0:\n  s+=i\nprint(s)'})['text'],'20')
 def test_loop_limits(self):
  for source in ['while 1: pass','for i in range(100):\n for j in range(101):\n  x=1','for i in range(2):\n import os','sum=2']:
   with self.subTest(source=source),self.assertRaises(ValueError): run({'mode':'python','source':source})
 def test_loop_control(self):
  self.assertEqual(run({'mode':'python','source':'s=0\nfor i in range(10):\n if i==5:\n  break\n if i%2==0:\n  continue\n s+=i\nprint(s)'})['text'],'4')
  self.assertEqual(run({'mode':'python','source':'s=0\nfor i in range(3):\n for j in range(4):\n  if j==2:\n   break\n  s+=1\nprint(s)'})['text'],'6')
  for source in ['break','continue','if 0:\n break']:
   with self.assertRaises(ValueError): run({'mode':'python','source':source})
 def test_unicode_pipe(self):
  import subprocess,sys,json,pathlib
  req={'mode':'python','source':'print("números, Bogotá, ñ, €")'}
  p=subprocess.run([sys.executable,'-I','-X','utf8',str(pathlib.Path(__file__).with_name('local_tools.py'))],input=json.dumps(req,ensure_ascii=False).encode('utf8'),capture_output=True,check=True)
  self.assertEqual(json.loads(p.stdout)['text'],'números, Bogotá, ñ, €')
if __name__=='__main__': unittest.main()
