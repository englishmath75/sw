import {readFile,appendFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
const release=JSON.parse(await readFile('release-source.json','utf8'));
if(release.repository!=='englishmath75/pico-lab-classroom'||!/^[a-f0-9]{40}$/.test(release.source_sha))throw Error('Explicit SW source pin required');
if(!['integrated','baseline'].includes(release.mode)||release.rules_approved!==true)throw Error('Release approval record is missing');
const run=JSON.parse(execFileSync('gh',['api','repos/'+release.repository+'/actions/runs/'+release.validation_run],{encoding:'utf8'}));
const validations={'.github/workflows/sw-v2-validation.yml':'work/sw-v2-unified-20261106','.github/workflows/sw-integrated-validation.yml':'work/sw-integrated-20261107','.github/workflows/sw-membership-validation.yml':'work/sw-membership-codes-20261109'};
validations['.github/workflows/sw-library-validation.yml']='work/sw-library-resume-20261109';
validations['.github/workflows/sw-pandas-intro-validation.yml']='work/pandas-first-lesson-20261111';
validations['.github/workflows/sw-webapp-validation.yml']='work/sw-webapp-studio-20261207';
const libraryFix=run.path==='.github/workflows/sw-library-validation.yml';
if(validations[run.path]!==run.head_branch||run.conclusion!=='success')throw Error('Pinned source lacks successful SW validation');
if(libraryFix||['.github/workflows/sw-integrated-validation.yml','.github/workflows/sw-membership-validation.yml'].includes(run.path)){
 if(release.rules_approval_status!=='APPROVED_BY_USER_AND_APPLIED'||!/^release-approval-[\w-]+\.json$/.test(release.rules_approval_record||''))throw Error('Integrated rules application record required');
 const proof=JSON.parse(await readFile(release.rules_approval_record,'utf8'));
 if(proof.project!=='englishmath-python-classroom'||proof.applied!==true||proof.rules_sha256!==release.rules_sha256||!/^([a-f0-9]{40})$/.test(proof.source_sha||'')||!proof.applied_at)throw Error('Rules application evidence is missing or invalid');
 if(run.path==='.github/workflows/sw-membership-validation.yml'&&proof.source_sha!==release.source_sha)throw Error('Membership release requires approval for this exact source SHA');
 if(proof.source_sha!==release.source_sha){
  // A previously applied rules receipt remains valid only for a strictly verified
  // descendant that changes these UI/test/docs paths, never Firebase security rules.
  const compare=JSON.parse(execFileSync('gh',['api','repos/'+release.repository+'/compare/'+proof.source_sha+'...'+release.source_sha],{encoding:'utf8'}));
  const allowed=libraryFix?new Set(['sw/src/registry.js','sw/tests/store.test.mjs','sw/tests/library-browser.mjs','.github/workflows/sw-library-validation.yml']):new Set(['sw/src/app.js','sw/src/cloud.js','sw/src/styles.css','sw/shell.html','sw/tests/integration-accounts.mjs','sw/TEACHER_GUIDE.md']);
  if(compare.status!=='ahead'||!Array.isArray(compare.files)||compare.files.length===0||
     compare.files.some(f=>!allowed.has(f.filename)||!(libraryFix?['added','modified']:['modified']).includes(f.status))||
     compare.total_commits>30)throw Error('Pinned source changed files outside the approved UI-only release scope; new Firebase rules review required');
  console.log('Approved Firebase rules are unchanged; UI-only descendant verified against '+proof.source_sha);
 }
}
// Content-only first-lesson releases must descend from the already validated
// production version and may change only this finite lesson/navigation/test set.
if(run.path==='.github/workflows/sw-pandas-intro-validation.yml'){
 const baseline='552929759b2d10bed7e636b0b201c7764bbaf6c3';
 const prior=JSON.parse(execFileSync('gh',['api','repos/'+release.repository+'/actions/runs/42568813828'],{encoding:'utf8'}));
 if(prior.head_sha!==baseline||prior.conclusion!=='success'||prior.path!=='.github/workflows/sw-library-validation.yml')throw Error('Previously validated content baseline unavailable');
 if(release.mode!=='integrated'||release.rules_approval_status!=='APPROVED_BY_USER_AND_APPLIED'||release.rules_approval_record!=='release-approval-membership-20261109.json')throw Error('Existing applied rules receipt required');
 const proof=JSON.parse(await readFile(release.rules_approval_record,'utf8'));
 if(proof.project!=='englishmath-python-classroom'||proof.applied!==true||proof.rules_sha256!==release.rules_sha256||release.rules_sha256!=='3ee949532fb4fe7cb9b740dfd37b2a1dc696c6bb383e7adc9c9a280b8b72a6bf'||!proof.applied_at)throw Error('Existing rules evidence differs');
 const allowed=new Set(['sw/src/registry.js','sw/shell.html','sw/legacy-transform.mjs','.github/workflows/sw-pandas-intro-validation.yml','public/pandas-data-lab/pandas-intro.html','public/pandas-data-lab/pandas-intro.css','public/pandas-data-lab/pandas-intro.js','public/pandas-data-lab/pandas-intro-examples.json','scripts/pandas-intro/build.py','scripts/pandas-intro/verify.py','scripts/pandas-intro/browser.mjs']);
 const diff=JSON.parse(execFileSync('gh',['api','repos/'+release.repository+'/compare/'+baseline+'...'+release.source_sha],{encoding:'utf8'}));
 if(diff.status!=='ahead'||diff.total_commits>30||!diff.files?.length||diff.files.some(f=>!allowed.has(f.filename)||!['added','modified'].includes(f.status)))throw Error('Series lesson release changed files outside its reviewed content scope');
 console.log('Series lesson only: security rules and authentication source are unchanged from the validated production baseline');
}
// The studio uses Google/Firebase membership reads and a separate version store.
// Validate only the changes from the previously released course and preserve its rules receipt.
if(run.path==='.github/workflows/sw-webapp-validation.yml'){
 const baseline='746bdcb3f9b923ce0b50f895488f8317694003cb';
 const prior=JSON.parse(execFileSync('gh',['api','repos/'+release.repository+'/actions/runs/42941501112'],{encoding:'utf8'}));
 if(prior.head_sha!==baseline||prior.conclusion!=='success'||prior.path!=='.github/workflows/sw-pandas-intro-validation.yml')throw Error('Previous course validation is unavailable');
 if(release.mode!=='integrated'||release.rules_approval_status!=='APPROVED_BY_USER_AND_APPLIED'||release.rules_approval_record!=='release-approval-membership-20261109.json')throw Error('Existing applied school rules receipt required');
 const proof=JSON.parse(await readFile(release.rules_approval_record,'utf8'));
 if(proof.project!=='englishmath-python-classroom'||proof.applied!==true||!proof.applied_at||proof.rules_sha256!==release.rules_sha256||release.rules_sha256!=='3ee949532fb4fe7cb9b740dfd37b2a1dc696c6bb383e7adc9c9a280b8b72a6bf')throw Error('School security rules receipt differs');
 const files=new Set(['.github/workflows/sw-webapp-validation.yml','scripts/build-sw-site.mjs','sw/package.json','sw/package-lock.json','sw/shell.html','sw/src/app.js','sw/src/registry.js','sw/src/styles.css','sw/src/webapp/preview.js','sw/src/webapp/runtime.js','sw/src/webapp/studio.js','sw/tests/webapp-browser.mjs']);
 const diff=JSON.parse(execFileSync('gh',['api','repos/'+release.repository+'/compare/'+baseline+'...'+release.source_sha],{encoding:'utf8'}));
 if(diff.status!=='ahead'||!diff.files?.length||diff.total_commits>30||diff.files.some(f=>!files.has(f.filename)||!['added','modified'].includes(f.status)))throw Error('Studio source exceeds the verified classroom change set');
}
if(release.mode==='integrated'&&run.head_sha!==release.source_sha)throw Error('Validation SHA differs from source pin');
if(release.mode==='baseline'){
 if(release.source_sha!=='c38e7ce5e057b68898d086dde1caaaceae4f6d00'||release.baseline_publisher_sha!=='17162105ba32ac5075017115901800cb298068a0'||run.head_sha!==release.baseline_validation_source_sha)throw Error('Unknown rollback pair');
 const jobs=JSON.parse(execFileSync('gh',['api','repos/'+release.repository+'/actions/runs/'+release.validation_run+'/jobs'],{encoding:'utf8'}));
 if(!jobs.jobs.some(j=>j.name==='Rebuild preserved SW source/publisher pair'&&j.conclusion==='success'))throw Error('Rollback pair was not rebuilt successfully');
}
let current={};try{current=await (await fetch('https://sw.englishmath.kr/site-version.json',{signal:AbortSignal.timeout(20000),headers:{'Cache-Control':'no-cache'}})).json();}catch{}
const changed=process.env.EVENT_NAME!=='schedule'||current.source_sha!==release.source_sha||current.publisher_sha!==process.env.GITHUB_SHA;
await appendFile(process.env.GITHUB_OUTPUT,'source_sha='+release.source_sha+'\nchanged='+changed+'\n');
console.log(JSON.stringify({source_sha:release.source_sha,validation_run:release.validation_run,changed,policy:'Pinned release; never follow source main automatically'}));
