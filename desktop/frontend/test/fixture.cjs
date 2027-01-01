// Synthetic Wails bridge, injected into the page. No network, user
// configuration or real workspace. Shared by the smoke test and drive.cjs.
function fixture() {
  const names = ['Pair Sum','Distinct Values','The Last Train','Grid Paths','Shortest Route','Boundary Points','Road Construction','Lattice Walk','Prefix Queries','Range Updates','Colored Tiles'];
  const problems = Array.from({length:10000},(_,i) => {
    const cses = i % 5 === 2;
    return {
      id:cses ? 'cses:' + (1068+i) : (1400 + i) + 'A', source:cses ? 'cses' : 'cf',
      name:names[i%names.length],status:['unsolved','solved','attempted'][i%3],
      tags:[['implementation','math'],['sorting','data structures'],['Graph Algorithms'],['dp','graphs'],['shortest paths']][i%5],
      rating:cses ? 0 : 800 + (i%10)*100,
      url:cses ? 'https://cses.fi/problemset/task/' + (1068+i) + '/' : 'https://codeforces.com/problemset/problem/' + (1400+i) + '/A'
    };
  });
  // The same archive in the packed form `catalog` returns.
  const tags = [...new Set(problems.flatMap(p => p.tags))];
  const code = {unsolved:0,attempted:1,solved:2};
  const now = 1767225600, day = 86400;
  const pack = p => [p.id,p.source,p.name,p.rating,p.tags.map(t => tags.indexOf(t)),code[p.status],10000 - parseInt(p.id.replace(/\D/g,'')) % 9000,''];
  let handle = 'fixture';
  let cases = [{name:'sample-1',custom:false,input:'4 8\n2 7 5 1\n',expected:'2 4\n'},{name:'custom-1',custom:true,input:'4 5\n2 7 5 3\n',expected:'1 4\n'}];
  const ok = result => ({schema_version:1,ok:true,result});
  const fail = message => ({schema_version:1,ok:false,error:{message,code:'fixture'}});
  window.calls = [];
  let cancel, pending, redo = [];
  let source = '#include <iostream>\n\nint main() {\n    int n, x;\n    std::cin >> n >> x;\n    return 0;\n}\n';
  let revision = '1'.repeat(64);
  window.runtime = {
    ClipboardSetText:text => { window.copied = text; return true; },
    EventsOn:(name, fn) => { if (name === 'verd:closing') window.closeWindow = fn; else window.deliver = value => { pending = value; fn(); }; },
    EventsEmit:(...e) => (window.emitted ||= []).push(e),
    Quit:() => window.quits = (window.quits || 0) + 1
  };
  window.go = {main:{App:{
    Cancel:() => { cancel(fail('Run cancelled.')); return true; },
    Request:async (action,args) => {
      window.calls.push([action,args]);
      const get = name => args.includes(name) ? args[args.indexOf(name)+1] : '';
      switch (action) {
        case 'languageTools': {
          if (!args.length) return ok({node:true,version:'1.2.3',cpp:'System',python:window.testTool || 'System'});
          window.testTool = args[1] === 'pyright' ? 'Pyright 1.2.3' : 'System';
          return ok({changed:true});
        }
        case 'preferences': {
          const preferences = JSON.parse(sessionStorage.getItem('fixture.prefs'));
          return ok({exists:Boolean(preferences),preferences});
        }
        case 'savePreferences':sessionStorage.setItem('fixture.prefs',args[0]);return ok({});
        case 'stats':return ok({total:123,codeforces:94,cses:29,handle:'fixture',ratings:[{label:'<1200',count:12}],problems:[problems[0]]});
        case 'export':return ok({path:'/tmp/chart.' + args[0],format:args[0],total:123});
        case 'doctor':return ok({workspace:'/tmp/verd',lang:'cpp',languages:['cpp','python'],checks:[{level:'ok',name:'Compiler',detail:'g++'}]});
        case 'list': {
          const q = get('--query').toLowerCase();
          const source = get('--source'), status = get('--status'), max = +get('--max-rating');
          if (q === 'slow') await new Promise(resolve => {
            window.reply = resolve;
            document.body.dataset.slow = 'true';
          });
          const data = problems.filter(p => (!q || p.name.toLowerCase().includes(q)) && (!source || source === p.source) &&
            (!status || status === p.status) && (!max || (p.rating && p.rating <= max)));
          const start = +get('--offset');
          return ok({problems:data.slice(start,start + +get('--limit')),total:data.length});
        }
        case 'catalog':
          if (window.emptyArchive) return ok({revision:'0',tags:[],rows:[]});
          return ok({revision:'1',tags,rows:problems.map(pack)});
        case 'insights': {
          if (window.noHistory) return ok({handle:'',rating:0,max_rating:0,rank:'unrated',streak:0,max_streak:0,solved:0,attempted:0,submissions:0,ac_rate:0,
            history:[],days:{},by_rating:[],verdicts:{},tags:[],strengths:[],weaknesses:[],band:[800,1200],unsolved:[],synced_at:0});
          const days = {};
          for (let i = 0; i < 365; i++) {
            const n = [0,2,1,0,3,0,1,4,0,0,2,6][(i * 7 + i % 5) % 12];
            if (n && (i < 6 || i % 9)) days[new Date(Date.now() - i * day * 1000).toLocaleDateString('sv')] = n;
          }
          return ok({handle,rating:1342,max_rating:1391,rank:'pupil',streak:5,max_streak:19,solved:187,attempted:23,submissions:412,ac_rate:0.51,
            history:[612,804,911,1042,1120,1098,1187,1231,1204,1290,1391,1342].map((rating,i,all) => ({contest:1700+i*11,rating,delta:rating-(all[i-1] || 0),at:now-(12-i)*20*day})),
            days,by_rating:[[800,71],[900,33],[1000,27],[1100,19],[1200,16],[1300,11],[1400,6],[1500,3],[1700,1]].map(([rating,count]) => ({rating,count})),
            verdicts:{OK:210,WRONG_ANSWER:131,TIME_LIMIT_EXCEEDED:38,RUNTIME_ERROR:21,COMPILATION_ERROR:12},
            tags:[['implementation',82,0.41,0.71],['math',64,0.33,0.62],['greedy',51,0.29,0.55],['sortings',30,0.27,0.66],['strings',28,0.24,0.6],['brute force',25,0.2,0.58],['data structures',14,0.09,0.4],['dp',9,0.05,0.31],['graphs',6,0.04,0.33]]
              .map(([tag,solved,coverage,first_try]) => ({tag,solved,in_band:200,solved_in_band:Math.round(coverage*200),coverage,first_try})),
            strengths:['implementation','math','greedy'],weaknesses:['graphs','dp','data structures'],band:[1142,1642],
            unsolved:[0,1,2].map(i => ({id:problems[i*5+13].id,name:problems[i*5+13].name,url:problems[i*5+13].url,attempts:i+2,last:now-i*3*day})),synced_at:now-3600});
        }
        case 'cases': {
          const [op,path,name,input,expected] = args;
          if (op === 'delete') cases = cases.filter(c => c.name !== name || !c.custom);
          let saved = name;
          if (op === 'save') {
            saved ||= 'custom-' + (1 + Math.max(0,...cases.filter(c => c.custom).map(c => +c.name.slice(7))));
            const old = cases.find(c => c.name === saved);
            if (old) Object.assign(old,{input,expected}); else cases.push({name:saved,custom:true,input,expected});
          }
          return ok({name:saved,tests:structuredClone(cases)});
        }
        case 'snippets':return ok({lang:args[0],snippets:[{name:'bfs',description:'shortest path',code:'void bfs() {\n}\n'},{name:'dsu',description:'',code:'struct DSU {};\n'}]});
        case 'template':return ok({lang:'cpp',changed:true});
        case 'big':return ok(window.toggles?.big || {status:'unclear',name:'',n:0,time_ms:0,limit_ms:0});
        case 'editorial':
          if (args[0].startsWith('cses:')) return ok({status:'unsupported',parts:[]});
          return ok(window.editorial || {status:'ok',url:'https://codeforces.com/blog/entry/7',parts:[
            {title:'Hint 1',hint:true,rich:[{kind:'p',children:[{kind:'text',text:'Look at the pairs.'}]}]},
            {title:'Solution',hint:false,rich:[{kind:'p',children:[{kind:'text',text:'Sum the best pairs.'}]}]}]});
        case 'folder':return ok({path:'/work'});
        case 'stress': {
          const dir = args[1].replace(/[^/]*$/,'');
          if (args[0] === 'files') return ok({files:[{kind:'brute',path:dir + 'brute.cpp',untouched:true},{kind:'gen',path:dir + 'gen.cpp',untouched:true}]});
          return ok(window.stressResult || {kind:'mismatch',iterations:14,time_ms:320,seed:14,input:'2 3\n1 2\n',expected:'1 2\n',actual:'2 2\n',detail:'',truncated:false});
        }
        case 'mark': {
          const p = problems.find(p => p.id === args[0]);
          p.status = args[1] === 'solved' ? 'solved' : 'unsolved';
          return ok({id:p.id,status:p.status});
        }
        case 'account':handle = args[0];return ok({handle});
        case 'syncHistory':return ok({handle,submissions:12,rating:1342});
        case 'diagram': {
          if(args[0]!=='a'.repeat(64)) return fail('Missing diagram');
          const canvas=document.createElement('canvas');
          canvas.width=1000;canvas.height=194;
          const c=canvas.getContext('2d');
          c.fillStyle='#fff';c.fillRect(0,0,1000,194);
          c.strokeStyle='#2563eb';c.lineWidth=4;c.beginPath();
          c.moveTo(384,95);c.lineTo(384,41);c.lineTo(820,41);c.lineTo(820,95);c.stroke();
          c.font='600 32px sans-serif';c.textAlign='center';c.textBaseline='middle';
          for(const [i,n] of [2,7,5,1].entries()){
            const x=166+i*218;
            c.fillStyle=i%2?'#215eba':'#ecf0f6';c.beginPath();c.roundRect(x-88,78,176,92,15);c.fill();
            c.fillStyle=i%2?'white':'#334155';c.fillText(n,x,125);
          }
          return ok({png:canvas.toDataURL().split(',')[1]});
        }
        case 'problem': {
          const p = problems.find(p => p.url === args[0] || p.id === args[0]);
          const statement = 'You are given a sequence of integers and a target sum. Find two distinct positions whose values add up to the target.\n\nIf several pairs work, return any one of them.\nInput\nThe first line contains two integers n and x (1 ≤ n ≤ 2·10⁵). The next line contains n integers.\nOutput\nPrint the two positions, or IMPOSSIBLE if there is no such pair.';
          if (!p && args[0] !== '0First') return fail('Problem unavailable');
          const text = text => ({kind:'text',text});
          const tag = (kind,...children) => ({kind,children});
          const rich = p?.id === '1400A' ? [
            tag('p',text('Find '),tag('strong',text('two distinct positions')),text(' in the array whose values add up to the target $$$x$$$. If several pairs work, print '),tag('em',text('any one')),text(' of them.')),
            tag('p',text('$$$$$$a_i + a_j = x, \\qquad 1 \\le i < j \\le n$$$$$$')),
            {kind:'img',diagram:'a'.repeat(64),text:'Pair sum example'},
            tag('h3',text('Input')),
            tag('p',text('The first line contains two integers $$$n$$$ and $$$x$$$. The next line contains $$$n$$$ integers.')),
            tag('h3',text('Output')),
            tag('p',text('Print the two positions, or '),tag('code',text('IMPOSSIBLE')),text(' if there is no such pair.')),
            tag('h3',text('Constraints')),
            tag('ul',tag('li',text('$$$1 \\le n \\le 2 \\cdot 10^5$$$')),tag('li',text('$$$1 \\le x, a_i \\le 10^9$$$'))),
            tag('table',tag('tbody',tag('tr',tag('th',text('Position')),tag('th',text('Value'))),
              tag('tr',tag('td',text('2')),tag('td',text('7'))),tag('tr',tag('td',text('4')),tag('td',text('1')))))
          ] : undefined;
          return ok({...(p || {id:'0First',name:'First lesson'}),statement,rich,time_limit_ms:1000,memory_limit_mb:256,
            samples:[{input:'4 8\n2 7 5 1\n',output:'2 4\n'}]});
        }
        case 'edit':return ok({path:'/tmp/verd/1400/A/main.cpp'});
        case 'read':
          source = sessionStorage.getItem('fixture.source') ?? source;
          return ok({path:args[0],revision,source});
        case 'save':
          if (args[1] !== revision) return fail('File changed.');
          source = args[2]; revision = '2'.repeat(64);
          return ok({path:args[0],revision,source});
        case 'autoMode':
          if (args[0]) window.auto = args[0] === 'on';
          window.posts = args[0] ? args[0] === 'direct' : window.posts;
          return ok({auto:!!window.auto,paired:!window.unpaired,direct:!!window.posts});
        case 'autoSubmit':window.judging = ['Your browser has the Solution and is submitting it.','Testing on test 3']; return ok({url:args[1]});
        case 'submitStatus': { const text = window.judging.shift(); return ok(text ? {text,done:false,verdict:''} : {text:'Accepted',done:true,verdict:'OK'}); }
        case 'submitPage':return ok({url:args[0]});
        case 'open':return ok({path:args[0]});
        case 'test': {
          if (window.block) return new Promise(resolve => cancel = resolve);
          return ok({verdict:'WA',passed:1,total:2,tests:[
            {name:'Sample 1',verdict:'AC',time_ms:2,memory_mb:1.2},
            {name:'Custom 1',verdict:'WA',input:'4 5\n2 7 5 3',expected:'1 4',actual:window.hostile ? '<img src=x onerror=alert(1)>' : '2 3',detail:'Expected 1 at token 1',time_ms:3,memory_mb:1.2}
          ]});
        }
        case 'workspace':return ok({workspace:'/tmp/next'});
        case 'handoff': { const p = pending; pending = null; return ok(p || {id:''}); }
        case 'pair':return ok({key:'fixture-secret',base:27184,port:27185});
        case 'enableBrowser':return ok({base:27184,port:27185});
        case 'login':return ok({saved:'the keyring'});
        case 'contests': {
          const start = Date.now() / 1000;
          const all = [{id:2101,name:'Round Ahead (Div. 2)',phase:'upcoming',start:start + 7200,duration:7200,solved:0,problems:0},
            {id:1905,name:'Pinely <b>Round</b> 3',phase:'past',start:start - 9e6,duration:10800,solved:2,problems:6},
            {id:1900,name:'Codeforces Round 911',phase:'past',start:start - 2e7,duration:7200,solved:0,problems:5}];
          const q = get('--query').toLowerCase(), list = all.filter(c => c.phase === get('--when') && c.name.toLowerCase().includes(q));
          return ok({total:list.length,contests:list});
        }
        case 'contest': case 'round': {
          const t = Math.floor(Date.now() / 1000);
          const made = (id,i,round) => ({...problems.find(p => p.id === id),label:String.fromCharCode(65 + i),status:'unsolved',result:'',wrong:0,runs:0,passed:0,...(!round && {tags:[],rating:0})});
          if (args[0] === 'start' && action === 'contest') {
            if (window.session) return fail('End it first.');
            window.session = {active:true,mode:args[2] ? 'practice' : 'virtual',contest:+args[1],name:'Codeforces Round 911',start:t,end:args[2] ? 0 : t + 7200,score:'solved 0/3  penalty 0',problems:['1400A','1401A','1403A'].map((id,i) => made(id,i))};
          } else if (args[0] === 'start') {
            const ids = args.slice(1,args.indexOf('--minutes'));
            window.session = {active:true,mode:'round',name:get('--name'),start:+get('--start'),end:+get('--start') + 60 * get('--minutes'),problems:ids.map((id,i) => made(id,i,true))};
          } else if (args[0] === 'pass') {
            const p = window.session?.problems.find(p => p.id === args[1]);
            if (p) p.passed = args[2] ? 0 : t;
          } else if (args[0] === 'end') {
            if (!window.session) return fail('No contest or round is running.');
            window.session = undefined;
            return ok({active:false,report:'/tmp/verd/1900/report.md'});
          }
          return ok(window.session ? {...window.session,now:t} : {active:false});
        }
        case 'redo':
          if (args[0] === 'add') redo = [{id:'1400A',path:args[1],due:2000000000}];
          if (args[0] === 'done') redo = [];
          return ok({items:redo});
        case 'replay':return ok({items:[]});
        default:throw Error('Unexpected request: ' + action);
      }
    }
  }}};
}
module.exports = {fixture};
