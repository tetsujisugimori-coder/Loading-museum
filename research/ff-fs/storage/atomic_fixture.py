"""Local-only SQLite CAS demonstration for synthetic memo. Not a production adapter."""
import hashlib
import json
import sqlite3
import tempfile
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from threading import Barrier

def canon(x):
    return json.dumps(x, ensure_ascii=False, allow_nan=False, sort_keys=True, separators=(',', ':'))

def digest(x):
    return hashlib.sha256(canon(x).encode()).hexdigest()

class Lab:
    def __init__(self, path):
        self.path = path
        with self.connect() as db:
            db.executescript("""
              PRAGMA journal_mode=WAL;
              CREATE TABLE IF NOT EXISTS target(id TEXT PRIMARY KEY, rev INTEGER NOT NULL, body TEXT NOT NULL);
              CREATE TABLE IF NOT EXISTS permit(id TEXT PRIMARY KEY, intent TEXT NOT NULL, proof TEXT NOT NULL, used INTEGER NOT NULL DEFAULT 0);
              CREATE TABLE IF NOT EXISTS receipt(id TEXT PRIMARY KEY, data TEXT NOT NULL);
              INSERT OR IGNORE INTO target VALUES ('dummy',1,'before');
            """)
    def connect(self):
        return sqlite3.connect(self.path,timeout=4)
    def read(self):
        with self.connect() as db:
            return db.execute("SELECT rev,body FROM target WHERE id='dummy'").fetchone()
    def select(self, id, proposed, now, ttl=100):
        rev, body = self.read()
        return dict(id=id,target='dummy',generation=rev,bodyDigest=digest(body),action='replace-test-record',destination='isolated-memory-example',args={'value':proposed},deadline=now+ttl)
    def approve(self,intent,confirmation):
        self._contract(intent)
        if confirmation!=digest(intent): raise ValueError('confirmation mismatch')
        with self.connect() as db:
            db.execute("INSERT INTO permit(id,intent,proof) VALUES (?,?,?)",(intent['id'],canon(intent),confirmation))
    @staticmethod
    def _contract(x):
        req={'id','target','generation','bodyDigest','action','destination','args','deadline'}
        if (type(x) is not dict or set(x)!=req or x['target']!='dummy' or x['action']!='replace-test-record'
            or x['destination']!='isolated-memory-example' or type(x['id']) is not str or not x['id']
            or type(x['generation']) is not int or type(x['deadline']) is not int
            or type(x['bodyDigest']) is not str or type(x['args']) is not dict
            or set(x['args'])!={'value'} or type(x['args']['value']) is not str):
            raise ValueError('unsupported test contract')
    def execute(self,intent,now,interrupt=False):
        self._contract(intent)
        if type(now) is not int: raise ValueError('invalid test clock')
        with self.connect() as db:
            # Check and change occur under the same writer transaction.
            db.execute('BEGIN IMMEDIATE')
            rec=db.execute('SELECT intent,proof,used FROM permit WHERE id=?',(intent['id'],)).fetchone()
            if not rec: return 'HOLD_UNPERMITTED'
            if rec[0]!=canon(intent) or rec[1]!=digest(intent): return 'HOLD_INTENT_MISMATCH'
            if rec[2]: return 'HOLD_REPLAY'
            if now>=intent['deadline']: return 'HOLD_EXPIRED'
            rev,body=db.execute('SELECT rev,body FROM target WHERE id=?',(intent['target'],)).fetchone()
            if rev!=intent['generation'] or digest(body)!=intent['bodyDigest']: return 'HOLD_STALE_TARGET'
            changed=db.execute('UPDATE target SET rev=rev+1,body=? WHERE id=? AND rev=? AND body=?',(intent['args']['value'],intent['target'],rev,body)).rowcount
            if changed!=1: return 'HOLD_CAS'
            if db.execute('UPDATE permit SET used=1 WHERE id=? AND used=0',(intent['id'],)).rowcount!=1: raise RuntimeError('permit invariant')
            if interrupt: raise RuntimeError('synthetic exception before commit')
            db.execute('INSERT INTO receipt VALUES (?,?)',(intent['id'],canon({'bound':digest(intent),'newVersion':rev+1})))
        return 'COMMIT_TEST_RECORD'

def main():
    trial=[]
    def check(name, expected, actual):
        trial.append(dict(test=name, expected=expected, actual=actual, pass_=expected==actual))
    with tempfile.TemporaryDirectory(prefix='loading-sqlite-cas-') as p:
        path=Path(p)/'synthetic.sqlite'
        lab=Lab(path)
        a=lab.select('a','candidate-A',10)
        b=lab.select('b','candidate-B',10)
        for i in (a,b):lab.approve(i,digest(i))
        barrier=Barrier(2)
        def run(i):
            barrier.wait()
            return lab.execute(i,11)
        with ThreadPoolExecutor(max_workers=2) as pool:
            outcomes=list(pool.map(run,[a,b]))
        winner=[a,b][outcomes.index('COMMIT_TEST_RECORD')]
        check('two real connections, same generation, only one commit', ['COMMIT_TEST_RECORD','HOLD_STALE_TARGET'],sorted(outcomes))
        check('reopen and replay same permission', 'HOLD_REPLAY', Lab(path).execute(winner,12))
        c=lab.select('c','candidate-C',20)
        lab.approve(c,digest(c))
        check('args changed', 'HOLD_INTENT_MISMATCH',lab.execute({**c,'args':{'value':'substituted'}},22))
        cprev=lab.read()
        try: lab.execute(c,22,interrupt=True)
        except RuntimeError: pass
        check('exception rollback leaves target and permit',list(cprev),list(Lab(path).read()))
        check('same permit after rolled-back transaction', 'COMMIT_TEST_RECORD',Lab(path).execute(c,23))
        d=lab.select('d','too late',30,ttl=5)
        lab.approve(d,digest(d))
        check('exclusive expiry boundary', 'HOLD_EXPIRED', lab.execute(d,35))
        e=lab.select('e','changed',40)
        lab.approve(e,digest(e))
        with lab.connect() as db:db.execute("UPDATE target SET body='changed with unchanged version' WHERE id='dummy'")
        check('same generation, different content', 'HOLD_STALE_TARGET',lab.execute(e,42))
        with lab.connect() as db: receipts=db.execute('SELECT count(*) FROM receipt').fetchone()[0]
        check('receipts correspond only to commits',2,receipts)
    print(json.dumps(dict(scope='Temporary SQLite, independent connections, one local DB, synthetic record; not EAM/product/network/crash durability',sqlite=sqlite3.sqlite_version,rows=trial),ensure_ascii=False,indent=2))
    if not all(x['pass_'] for x in trial):raise SystemExit(1)

if __name__=='__main__':main()
