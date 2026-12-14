"""Isolated SQLite contract model, not a production adapter to the JavaScript IIE."""
import datetime, hashlib, json, multiprocessing as mp, os, pathlib, sqlite3, sys, tempfile, time

def db(path):
    c=sqlite3.connect(path,timeout=5,isolation_level=None)
    c.execute('PRAGMA synchronous=FULL')
    return c

def seed(path):
    c=db(path)
    c.execute('PRAGMA journal_mode=WAL')
    c.executescript('''
        CREATE TABLE target(id TEXT PRIMARY KEY, generation INTEGER, body TEXT);
        INSERT INTO target VALUES ('local-demo',1,'initial');
        CREATE TABLE permits(id TEXT PRIMARY KEY, target_id TEXT, generation INTEGER);
        INSERT INTO permits VALUES ('permit-1','local-demo',1),('permit-2','local-demo',1);
        CREATE TABLE effects(permit_id TEXT PRIMARY KEY, target_id TEXT, oldgen INTEGER, newgen INTEGER);
    ''')
    c.close()

def attempt(path,p,hold=0,failpoint=False,owned_event=None):
    before=time.monotonic_ns()
    with db(path) as c:
        c.execute('BEGIN IMMEDIATE')
        if owned_event:owned_event.set()
        if hold: time.sleep(hold)
        if c.execute('SELECT 1 FROM effects WHERE permit_id=?',(p,)).fetchone():
            c.execute('ROLLBACK'); return {'state':'REPLAY','wait_plus_check_ms':(time.monotonic_ns()-before)/1e6}
        permit=c.execute('SELECT target_id,generation FROM permits WHERE id=?',(p,)).fetchone()
        if not permit:
            c.execute('ROLLBACK');return {'state':'UNKNOWN'}
        rid,expected=permit
        n=c.execute('UPDATE target SET generation=generation+1,body=? WHERE id=? AND generation=?',('fixture-'+p,rid,expected)).rowcount
        if n!=1:
            c.execute('ROLLBACK');return {'state':'CAS_MISMATCH','wait_plus_check_ms':(time.monotonic_ns()-before)/1e6}
        c.execute('INSERT INTO effects VALUES (?,?,?,?)',(p,rid,expected,expected+1))
        if failpoint: os._exit(24)
        c.execute('COMMIT')
        return {'state':'SIMULATED_COMMITTED','wait_plus_check_ms':(time.monotonic_ns()-before)/1e6}

def state(path):
    with db(path) as c:
        return {'target':c.execute('SELECT * FROM target').fetchall(),'effects':c.execute('SELECT * FROM effects').fetchall(),'check':c.execute('PRAGMA quick_check').fetchone()[0]}

def worker(path,p,ev,out,first):
    if not first: 
        if not ev.wait(4): raise RuntimeError('transaction-start event missing')
    try:
        out.put(attempt(path,p,.08 if first else 0,owned_event=ev if first else None))
    except Exception as e: 
        out.put({'state':'ERROR','error':str(e)})

def run_parallel(temp,scenario,second,expected):
    path=os.path.join(temp,scenario+'.sqlite')
    seed(path);ctx=mp.get_context('spawn');ev=ctx.Event();out=ctx.Queue()
    a=ctx.Process(target=worker,args=(path,'permit-1',ev,out,True))
    b=ctx.Process(target=worker,args=(path,second,ev,out,False))
    a.start();b.start()
    for p in [a,b]:p.join(8)
    if any(p.is_alive() for p in (a,b)):
        for p in a,b:
            if p.is_alive(): p.kill();p.join()
        return {'case':scenario,'pass':False,'reason':'test timeout'}
    results=[out.get(timeout=1),out.get(timeout=1)]
    got=state(path)
    ok=sorted(r['state'] for r in results)==sorted(expected) and len(got['effects'])==1 and got['target'][0][1]==2 and got['check']=='ok'
    return {'case':scenario,'pass':ok,'results':results,'database':got,'exit_codes':[a.exitcode,b.exitcode]}

def work():
    with tempfile.TemporaryDirectory(prefix='iie-stage9-isolated-') as temp:
        existing=[run_parallel(temp,'same-permit-two-processes','permit-1',['REPLAY','SIMULATED_COMMITTED']),
            run_parallel(temp,'different-permits-same-generation','permit-2',['CAS_MISMATCH','SIMULATED_COMMITTED'])]
        path=os.path.join(temp,'crash-before-commit.sqlite')
        seed(path)
        child=mp.get_context('spawn').Process(target=attempt,args=(path,'permit-1',0,True))
        child.start();child.join(8)
        if child.is_alive(): child.kill();child.join()
        rolled=state(path)
        retry=attempt(path,'permit-1')
        after=state(path)
        valid= child.exitcode==24 and rolled['target'][0][1]==1 and rolled['effects']==[] and retry['state']=='SIMULATED_COMMITTED' and len(after['effects'])==1 and after['check']=='ok'
        existing.append({'case':'synthetic-process-exit-before-commit-then-retry','pass':valid,'exit_code':child.exitcode,'after_exit':rolled,'retry':retry,'after_retry':after})
    info={'utc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'sqlite':sqlite3.sqlite_version,'python':sys.version,'scope':'local temporary SQLite WAL + synchronous FULL; two local processes. Not an IIE adapter, EAM, browser storage, real network, power-loss test, or production guarantee.','probe_sha256':hashlib.sha256(pathlib.Path(__file__).read_bytes()).hexdigest(),'cases':existing}
    print(json.dumps({'passed':sum(x['pass'] for x in existing),'total':len(existing),'sqlite':info['sqlite']}))
    pathlib.Path(sys.argv[1] if len(sys.argv)>1 else 'SQLite-CAS-RAW.json').write_text(json.dumps(info,indent=2)+'\n')
    if not all(x['pass'] for x in existing):raise SystemExit(1)

if __name__=='__main__':work()
