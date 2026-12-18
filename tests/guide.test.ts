import assert from 'node:assert/strict'
import {test} from 'node:test'
import {findTopic,topics} from '../src/guideTopics.ts'
import type {GuideContext} from '../src/guideTopics.ts'
import {createRoom,view} from '../src/game.ts'

const questions:Record<string,string>={
  next:'What should I do next?',start:'How can I create a session?',join:'How do I join?',invite:'Can I invite my teammates?',
  vote:'Can I change my vote?',points:'What does the coffee cup mean?',reveal:'Why is Reveal cards disabled?',
  save:'How do I save the final estimate?',results:'Can we vote again?',quick:'Can we vote without a Jira ticket?',
  issues:'How do I add an issue?',comments:'Where do I post comments?',ahead:'Can we vote ahead?',import:'Can I paste a list of issues?',
  jira:'How do I sync to Jira?',roles:'What can a moderator do?',timer:'How do I pause the timer?',deck:'Can I change the deck?',
  privacy:'Can other people inspect votes?',history:'How do I export results?',theme:'Where can I change the theme?',
  market:'Are these market prices real?',profile:'How do I change my avatar?',unavailable:'Our room is full',connection:'How can I reconnect?',leave:'How do I leave?'
}
test('guide routes feature questions and offers a fallback for unrelated text',()=>{
  for(const [id,query] of Object.entries(questions))assert.equal(findTopic(query),id,query)
  assert.equal(findTopic('what is the weather tomorrow'),undefined)
  for(const [id,topic] of Object.entries(topics))assert.equal(findTopic(topic.title),id)
})
test('guide adapts guidance and shortcuts to room rules and roles',()=>{
  const raw=createRoom('room','host',{name:'Host',avatar:0},'Team',[])
  raw.players.push({id:'peer',name:'Guest',avatar:1,moderator:true},{id:'watch',name:'Observer',avatar:2,observer:true})
  raw.votes.host='5'
  raw.rules.strict=true
  const context:GuideContext={room:view(raw,'peer'),demo:false,gate:'open',offline:false,screen:''}
  assert.match(topics.roles.answer(context).text,/You are a moderator/)
  assert.match(topics.reveal.answer(context).text,/waiting for 1 voter/)
  raw.rules.inspectSizes=false
  raw.revealed=true
  context.room=view(raw,'watch')
  assert.equal(topics.results.answer(context).destination,'results')
  assert.equal(topics.issues.answer(context).destination,undefined)
  assert.match(topics.privacy.answer(context).text,/disabled/)
  assert.match(topics.next.answer({...context,offline:true}).text,/reconnect/)
})
