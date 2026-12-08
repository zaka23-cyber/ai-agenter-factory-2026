"""Lokale kontroller af projektkopi, containerkontrakt og ændrede tests."""
import json
import os
from pathlib import Path
import subprocess
import tempfile
import unittest
import isolation


class IsolationTests(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory();self.root=Path(self.temp.name)
    def tearDown(self):self.temp.cleanup()
    def repo(self):
        path=self.root/'source';path.mkdir()
        subprocess.run(['git','init','-q',str(path)],check=True)
        (path/'.gitignore').write_text('.local/\n')
        (path/'app.mjs').write_text('export const answer=42;')
        subprocess.run(['git','add','.'],cwd=path,check=True)
        return path
    def test_snapshot_omits_private_state_and_git_remotes(self):
        source=self.repo();(source/'.local').mkdir();(source/'.local/token').write_text('PRIVATE')
        target=self.root/'copy';isolation.copy_workspace(source,target)
        self.assertTrue((target/'app.mjs').is_file());self.assertFalse((target/'.local').exists())
        self.assertEqual(isolation.command(['git','remote'],target),'')
    def test_symlink_cannot_escape_snapshot(self):
        source=self.repo();(source/'escape').symlink_to(self.root/'outside')
        with self.assertRaisesRegex(ValueError,'Symlink'):isolation.copy_workspace(source,self.root/'copy')
    def test_container_mounts_no_credentials_or_docker_socket(self):
        args=isolation.base_args('test',self.root/'copy',isolation.NETWORK)
        joined=' '.join(args)
        self.assertIn('--read-only',args);self.assertIn('--cap-drop=ALL',args)
        self.assertNotIn('auth.json',joined);self.assertNotIn('docker.sock',joined);self.assertNotIn('.ssh',joined)
        self.assertEqual(args[args.index('--network')+1],isolation.NETWORK)
    def test_existing_tests_and_github_are_flagged_but_new_tests_are_not(self):
        changed=['app/game.mjs','app/game.test.mjs','app/new.test.mjs','.github/workflows/test.yml']
        self.assertEqual(isolation.flagged_files(changed,{'app/game.test.mjs'}),['.github/workflows/test.yml','app/game.test.mjs'])
    def test_output_must_be_regular_file(self):
        target=self.root/'result.json';target.symlink_to(self.root/'elsewhere')
        with self.assertRaises(ValueError):isolation.regular_output(target)
    def test_plain_result_is_read_without_execution(self):
        target=self.root/'result.json';target.write_text('{"status":"done"}')
        self.assertEqual(json.loads(isolation.regular_output(target)),{'status':'done'})
    def test_cleanup_refuses_unrelated_container(self):
        (self.root/'active-container.json').write_text(json.dumps({'name':'n8n'}))
        with self.assertRaisesRegex(ValueError,'Ukendt'):isolation.cleanup_container(self.root)


if __name__=='__main__':unittest.main(verbosity=2)
