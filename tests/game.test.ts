import test from 'node:test'
import assert from 'node:assert/strict'
import { createRoom, parseJira, remaining, results, update, view, type Room, type Action } from '../src/game'
import { tickets, writeEstimate } from '../api/jira'
function team() {
  const room = createRoom('test','a',{name:'Ada',avatar:0},'Estimation',[{title:'One'},{title:'Two'}])
  return update(room,'b',{type:'join',profile:{name:'Bo',avatar:1}},1)
}
const act=(r:Room, action:Action, who='a')=>update(r,who,action,r.round)

test('normal ballots stay masked and players can change or withdraw their own vote',()=>{
  let r = act(team(),{type:'vote',card:'3'},'b')
  assert.equal(view(r,'a').votes.b,'hidden')
  assert.equal(view(r,'b').votes.b,'3')
  r = act(r,{type:'vote',card:null},'b')
  assert.deepEqual(r.votes,{})
  r = act(r,{type:'vote',card:'5'},'b')
  assert.throws(()=>act(r,{type:'reveal'},'b'),/moderator/)
  assert.throws(()=>act(r,{type:'read'},'stranger'),/join/)
  r=act(r,{type:'reveal'})
  assert.equal(view(r,'a').votes.b,'5')
  assert.throws(()=>act(r,{type:'vote',card:'1'}),/revealed/)
  assert.equal(act(r,{type:'estimate',points:'5'}).issues[0].points,'5')
  r=act(r,{type:'reset'})
  assert.throws(()=>update(r,'a',{type:'vote',card:'1'},1),/changed/)
  assert.deepEqual(r.votes,{})
})

test('voting ahead preserves each issue and masks every hidden ballot',()=>{
  let r = team()
  const id = r.issues[1].id
  assert.throws(()=>act(r,{type:'ahead',id,card:'8'},'b'))
  r=act(r,{type:'rules',rules:{...r.rules,async:true},name:r.name})
  r=act(r,{type:'ahead',id,card:'8'},'b')
  assert.deepEqual(view(r,'a').saved[id].votes,{b:'hidden'})
  r=act(r,{type:'vote',card:'2'})
  r=act(r,{type:'select',id})
  assert.deepEqual(r.votes,{b:'8'})
  assert.deepEqual(view(r,'b').saved[r.issues[0].id].votes,{a:'hidden'})
  r=act(r,{type:'select',id:r.issues[0].id})
  assert.deepEqual(r.votes,{a:'2'})
})

test('room locks, roles, strict and automatic reveal, labels and advancing',()=>{
  let r = team()
  r=act(r,{type:'rules',rules:{...r.rules,cards:['S','M','L'],locked:true,strict:true,automatic:true,advance:true},name:r.name})
  assert.throws(()=>act(r,{type:'join',profile:{name:'C',avatar:3}},'c'),/locked/)
  assert.throws(()=>act(r,{type:'vote',card:'3'}),/deck/)
  r=act(r,{type:'vote',card:'S'})
  assert.throws(()=>act(r,{type:'reveal'}),/Everyone/)
  r=act(r,{type:'role',id:'b',role:'observer'})
  assert.equal(r.revealed,true)
  assert.throws(()=>act(r,{type:'vote',card:'S'},'b'),/Observers/)
  r=act(r,{type:'role',id:'b',role:'moderator'})
  r=act(r,{type:'estimate',points:'S'},'b')
  assert.equal(r.issues[0].points,'S')
  assert.equal(r.active,r.issues[1].id)
  assert.equal(r.revealed,false)
  assert.throws(()=>act(r,{type:'rules',rules:r.rules,name:'Changed'},'b'),/host/)
})
test('issue edits and discussions stay with the right issue, and imports are atomic',()=>{
  let r=team()
  const id=r.active
  r=act(r,{type:'comment',id,text:'Needs QA'},'b')
  r=act(r,{type:'edit',id,title:'Checkout',description:'New form'})
  r=act(r,{type:'move',id,delta:1})
  assert.equal(r.issues[1].comments[0].text,'Needs QA')
  assert.equal(r.active,id)
  assert.throws(()=>act(r,{type:'add',issues:[{title:'Good'},{title:'Bad',key:'TASK-1'}]}),/already/)
  assert.equal(r.issues.length,2)
  r=act(r,{type:'delete',id})
  assert.equal(r.active,r.issues[0].id)
  r=act(r,{type:'leave'})
  assert.equal(r.host,'b')
})
test('calculator and clock handle special cards, half-days and timeouts',()=>{
  assert.equal(results({a:'?',b:'coffee'}).mean,null)
  assert.equal(results({a:'½',b:'3',c:'?'}).mean,1.8)
  assert.equal(results({a:'M',b:'M'}).consensus,true)
  assert.equal(remaining({duration:30,remaining:30,ends:2000},4000),0)
})
test('Jira links are normalized and restricted to Jira Cloud',()=>{
  assert.equal(parseJira('https://acme.atlassian.net/browse/TEST-1?secret=1')?.url,'https://acme.atlassian.net/browse/TEST-1')
  assert.equal(parseJira('ww-11')?.key,'WW-11')
  assert.equal(parseJira('https://acme.atlassian.net.bad.org/browse/TEST-1'),undefined)
  assert.equal(parseJira('javascript:alert(1)'),undefined)
})
test('Jira read and explicit update use the connected site and editable numeric field',async t=>{
  const calls: {url:string;body:unknown}[]=[]
  t.mock.method(globalThis,'fetch',async (url:string,opts:RequestInit)=>{
    calls.push({url,body:opts.body})
    if (opts.method==='PUT') return new Response(null,{status:204})
    if (url.endsWith('editmeta')) return Response.json({fields:{customfield_123:{name:'Story point estimate',schema:{type:'number'},operations:['set']}}})
    return Response.json({key:'WEB-12',fields:{summary:'Checkout',issuetype:{name:'Bug'}}})
  })
  const site={id:'cloud',name:'Example',url:'https://example.atlassian.net',scopes:[]}
  const [issue]=await tickets('test',site,['WEB-12'])
  assert.equal(issue.kind,'bug')
  assert.equal(calls.length,1)
  await writeEstimate('test',site,issue.key!,8)
  assert.match(calls[2].url,/cloud\/rest\/api\/3\/issue\/WEB-12$/)
  assert.equal(calls[2].body,JSON.stringify({fields:{customfield_123:8}}))
})

test('quick rounds, optional issue fields and estimates work without a ticket',()=>{
  let room=createRoom('quick','a',{name:'Host',avatar:0},'Quick',[])
  room=act(room,{type:'vote',card:'0'})
  room=act(room,{type:'reveal'})
  room=act(room,{type:'estimate',points:'0'})
  assert.equal(room.issues[0].key,'ROUND-1')
  assert.equal(room.issues[0].points,'0')
  room=act(room,{type:'quick'})
  assert.equal(room.active,'')
  assert.equal(room.revealed,false)
  assert.deepEqual(room.votes,{})
  room=act(room,{type:'vote',card:'2'})
  room=act(room,{type:'add',issues:[{}, {key:'LINK-3'}, {title:' ',description:'  '}]})
  assert.equal(room.issues[1].title,'Untitled issue 2')
  assert.equal(room.issues[2].title,'LINK-3')
  assert.equal(room.votes.a,'2')
  assert.equal(room.active,room.issues[1].id)
  room=act(room,{type:'edit',id:room.active,title:''})
  assert.equal(room.issues[1].title,room.issues[1].key)
})

test('inspectable roster contains only active player sizes and honors the host setting',()=>{
  let r=act(team(),{type:'vote',card:'3'},'b')
  assert.deepEqual(view(r,'a').inspection,[{name:'Ada',size:null},{name:'Bo',size:'3'}])
  assert.equal(view(r,'guest').inspection,undefined)
  r=act(r,{type:'rules',rules:{...r.rules,inspectSizes:false},name:r.name})
  assert.equal(view(r,'a').inspection,undefined)
  assert.equal(view(r,'a').votes.b,'hidden')
})


test('all avatar IDs are accepted on create, join and profile updates',()=>{
  for(let id=0;id<24;id++){
    const room=createRoom('test','a',{name:'Host',avatar:id},'Sprint',[])
    const joined=act(room,{type:'join',profile:{name:'Guest',avatar:id}},'b')
    assert.equal(joined.players[1].avatar,id)
    const edited=act(team(),{type:'profile',profile:{name:'Ada',avatar:id}})
    assert.equal(edited.players[0].avatar,id)
  }
  for(const invalid of [-1,0.2,24,NaN]){
    assert.throws(()=>act(team(),{type:'profile',profile:{name:'Ada',avatar:invalid}}),/avatar/)
  }
})
