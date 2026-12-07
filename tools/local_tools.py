"""Restricted local evaluator. Never executes arbitrary Python source."""
import ast, json, math, operator, sqlite3, sys

def run(req):
    mode=req['mode']; source=req['source']
    if len(source)>12000: raise ValueError('Entrada demasiado larga')
    if mode=='sql':
        db=sqlite3.connect(':memory:'); db.enable_load_extension(False)
        denied={getattr(sqlite3,n) for n in ('SQLITE_ATTACH','SQLITE_DETACH','SQLITE_PRAGMA','SQLITE_CREATE_VTABLE','SQLITE_DROP_VTABLE')}
        db.set_authorizer(lambda a,b,c,d,e: sqlite3.SQLITE_DENY if a in denied or (a==sqlite3.SQLITE_FUNCTION and str(c).lower() not in {'sum','avg','min','max','count','round','abs','length','lower','upper','coalesce','total','typeof','substr'}) else sqlite3.SQLITE_OK)
        db.setlimit(sqlite3.SQLITE_LIMIT_LENGTH, 1000000)
        db.setlimit(sqlite3.SQLITE_LIMIT_SQL_LENGTH, 20000)
        results=[]; buf=''
        for ch in source+'\n;':
            buf+=ch
            if ch==';' and sqlite3.complete_statement(buf):
                if buf.strip(' ;\n\r\t'):
                    cur=db.execute(buf)
                    if cur.description:
                        rows=cur.fetchmany(501); results.append({'headers':[c[0] for c in cur.description],'rows':rows[:500],'truncated':len(rows)>500})
                buf=''
        return {'tables':results,'text':'SQL ejecutado en una base temporal en memoria.'}
    symbolic=mode=='symbolic'
    if symbolic:
        import sympy as s
        env={k:getattr(s,k) for k in ['sqrt','sin','cos','tan','exp','log','diff','integrate','limit','solve','simplify','Matrix','Rational','Eq','pi','E','oo','dsolve','det','factor','expand','apart','together','cancel','linsolve','summation','series','laplace_transform','inverse_laplace_transform','fourier_transform','inverse_fourier_transform','checkodesol']}
        env.update({k:s.Symbol(k) for k in ['x','y','z','t','a','b','c','k','n','i','w']})
        # y remains a symbol unless called explicitly
        def matrix(rows):
            if not isinstance(rows,list) or not rows or len(rows)>20 or any(not isinstance(r,list) or not r or len(r)>20 for r in rows): raise ValueError('Matriz: máximo 20 por 20')
            return s.Matrix(rows)
        env['Matrix']=matrix
    else:
        env={k:getattr(math,k) for k in ['sqrt','sin','cos','tan','log','exp','pi','e','floor','ceil']}
        env.update({'sum':sum,'min':min,'max':max,'abs':abs,'round':round,'len':len,'range':lambda *a: range(*a) if len(range(*a))<=10000 else (_ for _ in ()).throw(ValueError('Rango excesivo'))})
    allowed_calls={k:v for k,v in env.items() if callable(v)}; output=[]
    ops={ast.Add:operator.add,ast.Sub:operator.sub,ast.Mult:operator.mul,ast.Div:operator.truediv,ast.Mod:operator.mod,ast.Pow:operator.pow,ast.FloorDiv:operator.floordiv}
    tree=ast.parse(source,mode='exec' if mode=='python' else 'eval')
    if sum(1 for _ in ast.walk(tree))>1500: raise ValueError('Expresión demasiado compleja')
    steps=0
    def tick():
        nonlocal steps
        steps+=1
        if steps>100000: raise ValueError('Límite de operaciones excedido')
    def ev(n):
        tick()
        if mode=='python' and isinstance(n,ast.Compare):
            comparisons={ast.Eq:operator.eq,ast.NotEq:operator.ne,ast.Lt:operator.lt,ast.LtE:operator.le,ast.Gt:operator.gt,ast.GtE:operator.ge}
            a=ev(n.left)
            for op,bnode in zip(n.ops,n.comparators):
                if type(op) not in comparisons: raise ValueError('Comparación no autorizada')
                b=ev(bnode)
                if not comparisons[type(op)](a,b): return False
                a=b
            return True
        if mode=='python' and isinstance(n,ast.UnaryOp) and isinstance(n.op,ast.Not): return not ev(n.operand)
        if mode=='python' and isinstance(n,ast.BoolOp):
            return all(ev(v) for v in n.values) if isinstance(n.op,ast.And) else any(ev(v) for v in n.values)
        if isinstance(n,ast.Constant) and type(n.value) in (int,float,str):
            if symbolic and isinstance(n.value,str): raise ValueError('Texto no admitido en matemática simbólica')
            if isinstance(n.value,int) and abs(n.value)>10**12: raise ValueError('Número demasiado grande')
            return s.Integer(n.value) if symbolic and type(n.value)==int else n.value
        if isinstance(n,ast.Name) and n.id in env and not callable(env[n.id]): return env[n.id]
        if isinstance(n,(ast.List,ast.Tuple)): return [ev(v) for v in n.elts]
        if isinstance(n,ast.UnaryOp) and isinstance(n.op,(ast.UAdd,ast.USub)): return ev(n.operand)*(-1 if isinstance(n.op,ast.USub) else 1)
        if isinstance(n,ast.BinOp) and type(n.op) in ops:
            a,b=ev(n.left),ev(n.right)
            if isinstance(a,(str,list,range)) or isinstance(b,(str,list,range)): raise ValueError('Operación no numérica')
            if isinstance(n.op,ast.Pow) and (not symbolic or getattr(b,'is_number',False)) and abs(float(b))>100: raise ValueError('Exponente excesivo')
            v=ops[type(n.op)](a,b)
            if isinstance(v,int) and v.bit_length()>4096: raise ValueError('Resultado excesivo')
            return v
        if symbolic and isinstance(n,ast.Dict):
            if len(n.keys)>20 or any(k is None for k in n.keys): raise ValueError('Diccionario no admitido')
            return {ev(k):ev(v) for k,v in zip(n.keys,n.values)}
        if symbolic and isinstance(n,ast.Attribute):
            if n.attr=='T':
                obj=ev(n.value)
                if isinstance(obj,s.MatrixBase): return obj.T
            raise ValueError('Atributo no autorizado: '+n.attr)
        if isinstance(n,ast.Call):
            if symbolic and isinstance(n.func,ast.Name) and n.func.id=='Function':
                if n.keywords or len(n.args)!=1 or not isinstance(n.args[0],ast.Constant) or not isinstance(n.args[0].value,str) or not n.args[0].value.isidentifier() or len(n.args[0].value)>32 or n.args[0].value.startswith('_'): raise ValueError('Nombre de función simbólica inválido')
                return s.Function(n.args[0].value)
            if symbolic and isinstance(n.func,ast.Attribute):
                methods={'det','inv','transpose','rank','eigenvals','eigenvects','rref','trace'}
                if n.func.attr not in methods or n.args or n.keywords: raise ValueError('Método de matriz no autorizado: '+n.func.attr)
                obj=ev(n.func.value)
                if not isinstance(obj,s.MatrixBase): raise ValueError('Se requiere una matriz')
                return getattr(obj,n.func.attr)()
            if symbolic and isinstance(n.func,ast.Call):
                fn=ev(n.func)
                if isinstance(fn,s.core.function.UndefinedFunction) and not n.keywords: return fn(*[ev(a) for a in n.args])
                raise ValueError('Llamada anidada no autorizada')
            if symbolic and isinstance(n.func,ast.Name) and n.func.id=='y' and not n.keywords: return s.Function('y')(*[ev(a) for a in n.args])
            if isinstance(n.func,ast.Name) and n.func.id in allowed_calls:
                permitted={'ics'} if symbolic and n.func.id=='dsolve' else set()
                if any(k.arg not in permitted for k in n.keywords): raise ValueError('Argumento nombrado no autorizado')
                return allowed_calls[n.func.id](*[ev(a) for a in n.args],**{k.arg:ev(k.value) for k in n.keywords})
            raise ValueError('Función no autorizada: '+ast.unparse(n.func)[:100])
        raise ValueError('Expresión no admitida: '+type(n).__name__)
    if mode=='python':
        # Validate loop control even in unreachable branches.
        def validate(body, depth=0):
            for node in body:
                if isinstance(node,(ast.Break,ast.Continue)) and not depth: raise ValueError('Control fuera de un bucle')
                if isinstance(node,ast.For): validate(node.body,depth+1); validate(node.orelse,depth)
                elif isinstance(node,ast.If): validate(node.body,depth); validate(node.orelse,depth)
        validate(tree.body)
        class BreakLoop(Exception): pass
        class ContinueLoop(Exception): pass
        iterations=0; output_size=0
        def store(name,value):
            if name.startswith('_') or name in allowed_calls or name=='print': raise ValueError('Nombre reservado: '+name)
            if isinstance(value,int) and value.bit_length()>4096: raise ValueError('Resultado excesivo')
            env[name]=value
        def emit(text):
            nonlocal output_size
            output_size+=len(text)+1
            if output_size>64000: raise ValueError('Salida excesiva')
            output.append(text)
        def block(body):
            nonlocal iterations
            for n in body:
                tick()
                if isinstance(n,ast.Assign) and len(n.targets)==1 and isinstance(n.targets[0],ast.Name): store(n.targets[0].id,ev(n.value))
                elif isinstance(n,ast.AugAssign) and isinstance(n.target,ast.Name) and type(n.op) in ops:
                    store(n.target.id,ev(ast.BinOp(left=ast.Name(id=n.target.id),op=n.op,right=n.value)))
                elif isinstance(n,ast.If): block(n.body if ev(n.test) else n.orelse)
                elif isinstance(n,ast.For) and isinstance(n.target,ast.Name) and not n.orelse:
                    values=ev(n.iter)
                    if not isinstance(values,(range,list)): raise ValueError('For requiere range o lista')
                    for v in values:
                        iterations+=1
                        if iterations>10000: raise ValueError('Límite de 10000 iteraciones excedido')
                        store(n.target.id,v)
                        try: block(n.body)
                        except BreakLoop: break
                        except ContinueLoop: continue
                elif isinstance(n,ast.Break): raise BreakLoop()
                elif isinstance(n,ast.Continue): raise ContinueLoop()
                elif isinstance(n,ast.Expr) and isinstance(n.value,ast.Call) and isinstance(n.value.func,ast.Name) and n.value.func.id=='print' and not n.value.keywords: emit(' '.join(str(ev(a)) for a in n.value.args))
                elif isinstance(n,ast.Expr): emit(str(ev(n.value)))
                else: raise ValueError('Instrucción no autorizada: '+type(n).__name__+'; use asignaciones, print, if, break, continue y for limitado; sin imports, archivos ni while')
        block(tree.body)
        return {'text':'\n'.join(output) or 'Programa terminado sin salida.'}
    value=ev(tree.body)
    return {'text':str(value),**({'latex':s.latex(value)} if symbolic else {})}
if __name__=='__main__':
    try:
        req=json.loads(sys.stdin.buffer.read(80000).decode("utf-8")); result=run(req); print(json.dumps(result,ensure_ascii=True,default=str))
    except Exception as e: print(json.dumps({'error':str(e)},ensure_ascii=True))
