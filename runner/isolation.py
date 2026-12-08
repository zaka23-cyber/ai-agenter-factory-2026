"""Projektkopi, lukket agentcontainer og en separat testcontainer uden credentials."""
import json
import os
from pathlib import Path
import re
import shutil
import stat
import subprocess
import time

IMAGE="factory-codex:0.174.0-alpha.17"
NETWORK="factory-agents-internal"
PROJECT="ai-agenter-factory-2026"


def command(args,cwd=None):
    return subprocess.check_output(args,cwd=cwd,text=True,stderr=subprocess.PIPE,timeout=30).strip()


def is_test(path):
    return bool(re.search(r"(^|/)(tests?/|test_[^/]+\.py$)|\.(test|spec)\.[^/]+$",path))


def flagged_files(changed,existing):
    return sorted(p for p in changed if p.startswith('.github/') or (p in existing and is_test(p)))


def copy_workspace(source,target):
    """Git-filer uden hjemmemappe, git-common-dir, ignored driftstilstand eller symlinks."""
    target.mkdir(mode=0o700,parents=True,exist_ok=False)
    names=subprocess.check_output(['git','ls-files','-co','--exclude-standard','-z'],cwd=source).decode().split('\0')
    for name in sorted(set(filter(None,names))):
        path=Path(name)
        if path.is_absolute() or '..' in path.parts or '.local' in path.parts or path.name.startswith('.env'):
            raise ValueError('Privat eller ugyldig filsti i projektkopi.')
        original=source/path
        if original.is_symlink():
            raise ValueError('Symlink i projektet kræver manuel gennemgang.')
        if not original.exists():continue  # En tidligere spørgsmålsrunde kan have slettet en fil.
        if not original.is_file():raise ValueError('Kun almindelige projektfiler understøttes.')
        dest=target/path;dest.parent.mkdir(parents=True,exist_ok=True)
        shutil.copy2(original,dest)
    command(['git','init','-q'],target)
    command(['git','add','--all'],target)
    command(['git','-c','user.name=Factory snapshot','-c','user.email=factory@example.invalid','commit','-qm','Isolated baseline'],target)
    return command(['git','rev-parse','HEAD'],target)


def base_args(name,workspace,network):
    return ['docker','run','--rm','--interactive','--name',name,'--label','factory.project='+PROJECT,
            '--network',network,'--read-only','--cap-drop=ALL','--security-opt=no-new-privileges',
            '--pids-limit','192','--memory','1g','--cpus','2','--user',f'{os.getuid()}:{os.getgid()}',
            '--tmpfs','/tmp:rw,nosuid,size=256m,mode=1777','-e','HOME=/tmp/agent-home',
            '-e','HTTP_PROXY=','-e','HTTPS_PROXY=','-e','ALL_PROXY=','-e','http_proxy=','-e','https_proxy=','-e','all_proxy=',
            '--mount',f'type=bind,source={workspace},target=/workspace']


def cleanup_container(folder):
    marker=folder/'active-container.json'
    if marker.exists():
        name=json.loads(marker.read_text())['name']
        if not re.fullmatch(r'factory-(agent|test)-[0-9a-f-]{36}(?:-[0-9]+)?',name):
            raise ValueError('Ukendt containernavn; stoppes ikke.')
        subprocess.run(['docker','rm','-f',name],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,timeout=20)
        marker.unlink(missing_ok=True)


def container_process(args,worktree,job_folder,log_folder,deadline,execute,prompt=None):
    name=args[args.index('--name')+1]
    (job_folder/'active-container.json').write_text(json.dumps({'name':name}))
    try:
        remaining=deadline-time.monotonic()
        if remaining<=0:raise subprocess.TimeoutExpired('container-job',1800)
        return execute(args,worktree,log_folder,remaining,prompt)
    finally:
        cleanup_container(job_folder)


def regular_output(path):
    if not stat.S_ISREG(path.lstat().st_mode) or path.stat().st_size>5_000_000:
        raise ValueError('Ugyldig eller for stor resultatfil fra containeren.')
    return path.read_text()


def run_agent(root,worktree,folder,job,deadline,prompt,execute):
    workspace=folder/'workspace';control=folder/'control';output=folder/'container-output'
    baseline=copy_workspace(worktree,workspace)
    control.mkdir(mode=0o700);output.mkdir(mode=0o700)
    (control/'baseline').write_text(baseline)
    shutil.copyfile(root/'config/agent-result.schema.json',control/'schema.json')
    args=base_args('factory-agent-'+job['job_id'],workspace,NETWORK)
    args+=['--dns','127.0.0.1','--mount',f'type=bind,source={control},target=/control,readonly',
           '--mount',f'type=bind,source={output},target=/output',IMAGE]
    code=container_process(args,worktree,folder,folder,deadline,execute,prompt)
    if code:raise ValueError('Den isolerede kodeagent afsluttede med fejl. Se privat log.')
    result=json.loads(regular_output(output/'result.json'))
    patch=regular_output(output/'change.patch')
    if patch:
        subprocess.run(['git','apply','--binary','--allow-empty','-'],cwd=worktree,input=patch,text=True,
                       stdout=subprocess.PIPE,stderr=subprocess.PIPE,check=True,timeout=30)
    (folder/'result.json').write_text(json.dumps(result,ensure_ascii=False))
    return result,workspace


def verify(worktree,workspace,folder,job,deadline,execute,checks):
    outcomes=[]
    for index,check in enumerate(checks):
        log=folder/'checks'/str(index);log.mkdir(parents=True,mode=0o700)
        relative=Path(check['cwd'])
        if relative.is_absolute() or '..' in relative.parts or not (workspace/relative).is_dir():
            raise ValueError('Ugyldig testmappe i den betroede runner-konfiguration.')
        args=base_args(f"factory-test-{job['job_id']}-{index}",workspace,'none')
        args+=['--workdir','/workspace/'+str(relative),'--entrypoint',check['argv'][0],IMAGE,*check['argv'][1:]]
        code=container_process(args,worktree,folder,log,deadline,execute)
        text=(log/'stdout.txt').read_text()+'\n'+(log/'stderr.txt').read_text()
        match=re.search(r'# tests (\d+)|Ran (\d+) tests?',text)
        count=int(next(s for s in match.groups() if s is not None)) if match else None
        outcome={'name':check['name'],'exit_code':code,'test_count':count}
        if check.get('require_tests') and not count:outcome['exit_code']=1
        outcomes.append(outcome)
        if outcome['exit_code']!=0:break
    return outcomes
