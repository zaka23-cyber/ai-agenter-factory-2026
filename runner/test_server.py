"""Kontraktprøver med en simuleret agent og GitHub. Tæller ikke som rigtige opgaver."""
import copy
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import threading
import time
import unittest
import urllib.error
import urllib.request
sys.path.insert(0,str(Path(__file__).parent))
from server import Runner, Rejected, JobTimeout, CodexBackend, make_server, validate_result, execute_process

def result(status='done'):
    return dict(status=status,summary='Lokal test',tests=['Fixture kontrolleret'],questions=['Hvilken farve?'] if status=='question' else [],files_changed=['app/demo.txt'])

class FakeBackend:
    owner='owner'
    def __init__(self):
        self.task=dict(number=7,state='open',user={'login':'owner'},labels=[{'name':'Approved'}])
        self.output=result();self.release=threading.Event();self.calls=0
    def issue(self,number):return copy.deepcopy(self.task)
    def run(self,job):
        self.calls+=1;self.release.wait(3)
        if isinstance(self.output,Exception):raise self.output
        return self.output
    def pull_request(self,job):
        if job['state']!='done':raise Rejected('Ikke done')
        return {'number':9,'url':'https://example.test/pull/9'}

class RunnerTests(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory();self.backend=FakeBackend()
        self.runner=Runner(self.backend,self.temp.name)
        self.server=make_server(self.runner,'test-token',('127.0.0.1',0))
        self.thread=threading.Thread(target=self.server.serve_forever,daemon=True);self.thread.start()
        self.url='http://127.0.0.1:'+str(self.server.server_address[1])
    def tearDown(self):
        self.backend.release.set();self.server.shutdown();self.thread.join();self.server.server_close();self.temp.cleanup()
    def call(self,path,body=None,token='test-token',origin=None):
        headers={'Authorization':'Bearer '+token,'Content-Type':'application/json'}
        if origin:headers['Origin']=origin
        request=urllib.request.Request(self.url+path,data=json.dumps(body).encode() if body is not None else None,headers=headers)
        try:
            with urllib.request.urlopen(request,timeout=2) as response:return response.status,json.load(response)
        except urllib.error.HTTPError as error:return error.code,json.load(error)
    def start_job(self):
        job=self.runner.reserve(7);self.backend.task['labels']=[{'name':'Building'}]
        return self.runner.start(job['job_id'])
    def finished(self):
        self.backend.release.set();limit=time.monotonic()+3
        while time.monotonic()<limit:
            jobs=self.runner.pending()
            if jobs:return jobs[0]
            time.sleep(.01)
        self.fail('Intet resultat')
    def test_auth_and_origin(self):
        self.assertEqual(self.call('/results',token='wrong')[0],401)
        self.assertEqual(self.call('/jobs',{'issue_number':7},origin='https://example.test')[0],403)
        self.assertEqual(self.call('/health',token='')[0],200)
    def test_input(self):
        for body in ({'issue_number':True},{'issue_number':0},{'issue_number':'7'},{'issue_number':7,'command':'x'}):self.assertEqual(self.call('/jobs',body)[0],400)
    def test_owner_state_and_pr(self):
        for delta in ({'user':{'login':'other'}},{'state':'closed'},{'pull_request':{}},{'labels':[{'name':'Ideas'}]}):
            original=copy.deepcopy(self.backend.task);self.backend.task.update(delta)
            self.assertEqual(self.call('/jobs',{'issue_number':7})[0],409);self.backend.task=original
    def test_concurrent_reservations(self):
        outcomes=[]
        def reserve():
            try:outcomes.append(self.runner.reserve(7)['state'])
            except Rejected:outcomes.append('busy')
        threads=[threading.Thread(target=reserve) for _ in range(8)]
        for t in threads:t.start()
        for t in threads:t.join()
        self.assertEqual(outcomes.count('reserved'),1);self.assertEqual(outcomes.count('busy'),7)
    def test_http_async_and_repeated_start(self):
        code,job=self.call('/jobs',{'issue_number':7});self.assertEqual(code,202)
        self.backend.task['labels']=[{'name':'Building'}];started=time.monotonic()
        self.assertEqual(self.call('/jobs/'+job['job_id']+'/start',{})[0],202)
        self.assertLess(time.monotonic()-started,.5)
        self.call('/jobs/'+job['job_id']+'/start',{});self.finished();self.assertEqual(self.backend.calls,1)
    def test_start_rechecks_building(self):
        job=self.runner.reserve(7)
        with self.assertRaises(Rejected):self.runner.start(job['job_id'])
        self.assertEqual(self.backend.calls,0)
    def test_done_waits_for_ack(self):
        self.start_job();job=self.finished()
        with self.assertRaises(Rejected):self.runner.reserve(7)
        self.assertEqual(self.call('/jobs/'+job['job_id']+'/pull-request',{})[1]['number'],9)
        self.assertEqual(self.call('/jobs/'+job['job_id']+'/ack',{})[0],200);self.assertEqual(self.runner.pending(),[])
    def test_question(self):
        self.backend.output=result('question');self.start_job();job=self.finished()
        self.assertEqual(job['result']['questions'],['Hvilken farve?'])
        self.assertEqual(self.call('/jobs/'+job['job_id']+'/pull-request',{})[0],409)
    def test_invalid_result(self):
        self.backend.output={'status':'done'};self.start_job();self.assertEqual(self.finished()['state'],'stuck')
    def test_failure_is_stuck_and_keeps_raw_error_private(self):
        self.backend.output=RuntimeError('PRIVATE_ERROR');self.start_job();job=self.finished()
        self.assertEqual(job['state'],'stuck');self.assertNotIn('PRIVATE_ERROR',json.dumps(job))
    def test_timeout_status(self):
        self.backend.output=JobTimeout('Jobfrist');self.start_job()
        self.assertIn('30 minutter',self.finished()['result']['summary'])
    def test_short_command_timeout_does_not_claim_thirty_minutes(self):
        self.backend.output=subprocess.TimeoutExpired('gh',30);self.start_job()
        job=self.finished()
        self.assertEqual(job['state'],'stuck')
        self.assertNotIn('30 minutter',job['result']['summary'])
    def test_job_deadline_blocks_new_commands(self):
        backend=object.__new__(CodexBackend);backend.root=Path(self.temp.name);backend.deadline=time.monotonic()-1
        with self.assertRaises(JobTimeout):backend.command(['must-not-run'])
    def test_worktree_must_belong_to_same_repository(self):
        folder=Path(self.temp.name);root=folder/'root';other=folder/'other'
        for path in [root,other]:
            path.mkdir()
            subprocess.run(['git','init','-q','--initial-branch=issue-7',str(path)],check=True)
            (path/'file.txt').write_text('test')
            subprocess.run(['git','add','file.txt'],cwd=path,check=True)
            subprocess.run(['git','-c','user.name=Test','-c','user.email=test@example.test','commit','-qm','Initial'],cwd=path,check=True)
        backend=object.__new__(CodexBackend);backend.root=root;backend.deadline=None
        with self.assertRaisesRegex(ValueError,'andet Git-repository'):backend.validate_worktree(other,'issue-7')
        worktree=folder/'valid-worktree'
        subprocess.run(['git','worktree','add','-qb','issue-8',str(worktree)],cwd=root,check=True)
        backend.validate_worktree(worktree,'issue-8')
    def test_reservation_expiry(self):
        job=self.runner.reserve(7);self.runner.jobs[job['job_id']]['reserved_epoch']-=121
        self.assertEqual(self.runner.pending()[0]['state'],'stuck')
    def test_restart(self):
        job=self.runner.reserve(7);recovered=Runner(self.backend,self.temp.name)
        self.assertEqual(recovered.pending()[0]['state'],'stuck');self.assertEqual(self.backend.calls,0)
        self.assertEqual(recovered.pending()[0]['job_id'],job['job_id'])
    def test_ack_requires_terminal_job(self):
        job=self.runner.reserve(7)
        with self.assertRaises(Rejected):self.runner.acknowledge(job['job_id'])
        self.assertEqual(self.call('/jobs/'+'0'*36+'/ack',{})[0],404)
    def test_question_requires_actual_question(self):
        bad=result('question');bad['questions']=[]
        with self.assertRaises(ValueError):validate_result(bad)
    def test_timeout_kills_process_tree(self):
        folder=Path(self.temp.name);child=folder/'child.pid'
        program="import subprocess,time; from pathlib import Path; p=subprocess.Popen(["+repr(sys.executable)+",'-c','import time; time.sleep(20)']); Path("+repr(str(child))+").write_text(str(p.pid)); time.sleep(20)"
        with self.assertRaises(subprocess.TimeoutExpired):execute_process([sys.executable,'-c',program],folder,folder,.4)
        state=subprocess.run(['ps','-p',child.read_text(),'-o','stat='],capture_output=True,text=True).stdout.strip()
        self.assertTrue(not state or state.startswith('Z'),state)

if __name__=='__main__':unittest.main(verbosity=2)
