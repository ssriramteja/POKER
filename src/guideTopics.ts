import {isModerator, type View} from './game'

export type GuideContext = {
  room: View | null
  demo: boolean
  offline: boolean
  gate: 'open' | 'loading' | 'join' | 'closed'
  screen: string
}
type Answer = {text:string; destination?:string; action?:string}
type Topic = {
  title:string
  search:string
  answer:(context:GuideContext)=>Answer
}
const reply=(text:string,destination?:string,action?:string):Answer=>({text,destination,action})
const admin=(room:View|null)=>!!room && isModerator(room)
const watching=(room:View|null)=>room?.players.find(player=>player.id===room.me)?.observer
const host=(room:View|null)=>!!room && room.host===room.me

function vote({room}:GuideContext) {
  if(watching(room)) return reply('You are observing this round. You can follow the discussion and see results after reveal. Ask the host to change your role to Voter in Players if you want to estimate.','players','View players')
  if(room?.revealed) return reply('The cards are already face up. A host or moderator can choose Vote again to reopen voting.','results','View results')
  return reply('Pick the card that reflects the effort you expect. Your checkmark confirms the vote. Pick another card to change it, or pick the same card again to withdraw it. Single-character card labels also work as keyboard shortcuts.')
}
function reveal({room}:GuideContext) {
  if(room?.revealed) return reply('The cards are face up. Open View results to see the distribution and discuss why estimates differ.','results','View results')
  if(!admin(room)) return reply('The host or a moderator can reveal the cards. You can see who has voted in Players.','players','View players')
  const count=Object.keys(room!.votes).length
  const pending=room!.players.filter(p=>!p.observer && !room!.votes[p.id]).length
  if(!count) return reply('Reveal cards becomes available after the first vote. Ask a voter to choose a card.')
  if(room!.rules.strict && pending) return reply('This session requires every voter before reveal. Still waiting for '+pending+' '+(pending===1?'voter.':'voters.')+' Open Players to check who is ready.','players','View players')
  return reply('Select Reveal cards in the middle of the table, then View results. Discuss the high and low estimates before saving a final value.')
}
function next(c:GuideContext):Answer {
  if(c.offline) return topics.connection.answer(c)
  if(c.gate==='join') return topics.join.answer(c)
  if(c.gate==='closed') return topics.unavailable.answer(c)
  if(c.gate==='loading') return reply('Your session is opening. Keep this tab open while POKER retrieves the current round.')
  if(c.screen && screenTopics[c.screen.split('/')[0]]) return topics[screenTopics[c.screen.split('/')[0]]].answer(c)
  if(!c.room) return topics.join.answer(c)
  if(c.room.revealed) return topics.save.answer(c)
  if(watching(c.room) || !c.room.votes[c.room.me]) return vote(c)
  return reveal(c)
}
export const topics:Record<string,Topic>={
  next:{title:'What should I do next?',search:'help|hello|hi|next step|what now|what do i do|how do i use|whats next|how does this work|how to use|get started|how to play|guide me|next',answer:next},
  start:{title:'Start a team session',search:'create|create a session|start a session|start a game|start session|new room|new session|demo|bots|simulated|real people',answer:c=>reply((c.demo?'The demo has simulated teammates. ':'')+'Choose New session, enter a display name, choose an avatar and name the session. You can copy the current issues. Create the session, then invite your team.','new','Open new session form')},
  join:{title:'Join from an invitation',search:'join|invitation|enter room|join code',answer:()=>reply('Open the invite link from your team, enter your display name, choose an avatar and select Join session. Use the same browser and room link to return as the same player.')},
  invite:{title:'Invite teammates',search:'invite|share|copy link|send link|teammates',answer:c=>reply(c.demo?'Choose Invite players, fill in the session form and select Create invite link. Copy the link from the shared session and send it to your team.':'Open Invite players and choose Copy link. If copying fails, select the link and copy it manually. A locked room must be unlocked by its host before new players can join.','invite','Open invitations')},
  vote:{title:'Cast or change a vote',search:'vote|voting|cast my vote|change my vote|how do i vote|withdraw|voted|ballot|pick|keyboard|shortcut|change my card|cannot vote|cant vote|choose a card',answer:vote},
  points:{title:'Understand the cards',search:'points|sizes|coffee|cup|break|what do the cards mean|uncertain estimate|unsure|uncertain|question mark|story points|fibonacci meaning',answer:()=>reply('Agree on a reference task and use the cards to compare relative effort, complexity and uncertainty. On decks that include them, ? means unsure and the cup requests a break. Teams can also use sizes or days.')},
  reveal:{title:'Reveal the cards',search:'reveal|reveal cards|reveal votes|flip|face up|disabled reveal|greyed out|waiting for votes|strict|automatic reveal',answer:reveal},
  save:{title:'Save the final estimate',search:'save|save estimate|save the estimate|save the result|final estimate|finish round|next round|next issue|advance',answer:({room})=>reply(!admin(room)?'After reveal, discuss the estimates. The host or a moderator enters the agreed value and chooses Save estimate.':(room?.revealed?'The round is revealed. ':'Reveal the cards first. ')+'Enter the agreed value in Final estimate and select Save estimate. A quick round gets a numbered history entry. Use Next issue or Next round to continue. Automatic advance can move you on after saving.')},
  results:{title:'Review results or vote again',search:'results|average|median|consensus|revote|repeat|vote again|reset round|disagree',answer:({room})=>reply('After reveal, View results groups voters by card. The average uses numeric votes. Compare different assumptions, agree on an estimate, or ask the moderator to select Vote again for a fresh ballot.',room?.revealed?'results':undefined,'View results')},
  quick:{title:'Vote without an issue',search:'quick|without jira|without a jira|no jira|without a ticket|without an issue|no issue|skip issue|blank|optional',answer:()=>reply('A new empty session opens a quick round immediately. Pick a card. To return to quick voting from an active issue, a moderator opens the session menu and chooses Start quick round. You can save the estimate without entering issue details.','session','Open session menu')},
  issues:{title:'Add or organize issues',search:'issue|issues|ticket|tickets|backlog|summary|description|reorder|delete issue|remove issue|edit issue|show issues|add issue|queue',answer:({room})=>reply('Open Show issues if the sidebar is hidden. Hosts and moderators can add an issue with all fields optional. Use its details menu to edit, reorder, remove it or bring it to the table.',admin(room)?'add':undefined,'Open add issue form')},
  comments:{title:'Discuss an issue',search:'comments|comment|post|discuss|message team',answer:({room})=>reply('Open an issue’s details menu, type in Add comment, then choose Post. The comment belongs to that issue and is visible to the room.',room?.active?'issue/'+room.active:undefined,'Open current issue')},
  ahead:{title:'Vote on an upcoming issue',search:'ahead|async|asynchronous|upcoming|future issue',answer:({room})=>reply((room?.rules.async?'Voting ahead is enabled. ':'The host can enable Allow voting ahead on other issues in Session settings. ')+'Voters can then open an upcoming issue’s details and choose a card before it reaches the table.','settings','View session settings')},
  import:{title:'Import a list of issues',search:'import|paste|bulk|list of issues|duplicates',answer:({room})=>reply('A host or moderator opens Import in the Issues panel. Paste one issue per line, using a title, Jira key or Jira Cloud link with an optional summary. Remove duplicate keys, then choose Import issues.',admin(room)?'import':undefined,'Open import form')},
  jira:{title:'Connect or sync Jira',search:'jira|jira connection|connect jira|sync to jira|oauth|disconnect|sync|atlassian|fetch summaries',answer:({room})=>reply('Manual issues work without a Jira connection. If your deployment offers Connect Jira Cloud under Import, authorize a site to fetch summaries. To write back a numeric estimate, save it for a linked issue, choose Sync to Jira and confirm the update. Check your Jira permissions if the update fails.',admin(room)?'import':undefined,'Open Jira and import options')},
  roles:{title:'Host, moderator and observer roles',search:'role|moderators|moderator|host|observers|observer|spectator|remove player|permissions|voter role',answer:({room})=>reply((watching(room)?'You are observing. ':host(room)?'You are the host. ':admin(room)?'You are a moderator. ':'')+'Voters estimate. Observers follow the round. Moderators manage issues, the timer, reveals and estimates. The host also controls session settings, roles and removal in Players.','players','View players')},
  timer:{title:'Use the shared timer',search:'timer|countdown|pause|seconds|time limit|clock',answer:()=>reply('Click the clock to see the duration. A host or moderator can select a duration and reset it, then use the play or pause control. Everyone sees the same timer. Voting stays open at zero.','timer','Open timer settings')},
  deck:{title:'Configure decks and rules',search:'deck|custom|t-shirt|powers|fibonacci|rules|session settings|rename session|automatic advance|auto reveal',answer:()=>reply('The host opens Session settings to rename the room, choose a preset deck or enter 2–15 unique custom cards of up to 8 characters each. Changing decks clears current and ahead votes while preserving saved estimates. The same form controls automatic reveal, strict voting and auto-advance.','settings','View session settings')},
  privacy:{title:'Understand vote visibility',search:'inspect|privacy|private|secret|who can see|see my vote|see my card|who voted what|hide votes|hidden|before reveal|visible|see votes',answer:({room})=>reply('At the table, card faces stay hidden until reveal. '+(room?(room.rules.inspectSizes?'Inspection is enabled here. Participants can read active names and sizes in the page’s #vote-sizes list.':'Inspection is disabled here. Other unrevealed choices are masked.'):'The host controls whether active names and sizes are available through page inspection.')+' The host can change this in Session settings.','settings','View session settings')},
  history:{title:'Find history or export CSV',search:'history|references|export|csv|export results|export estimates|download estimates|download|past|previous estimate',answer:()=>reply('Open History & references from the session menu or the Issues panel. Search saved estimates by key, title or estimate. Export CSV downloads the issue queue with its estimates and links.','history','Open history')},
  theme:{title:'Switch themes and animations',search:'theme|classic|exchange blue|appearance|style|animation|felt|pattern|color|motion',answer:()=>reply('Click the palette beside the timer, then choose Classic or Exchange Blue under App theme. You can also change the felt, card backs, card shape and animations. Your browser remembers your choices and your current vote stays in place.','style','Open table style')},
  market:{title:'Read the US market strip',search:'market|chart|stock|index|russell|live prices|workspace|datascope|candles',answer:()=>reply('Exchange Blue shows sample levels for the Russell 1000 and Russell 2000. Select an index and switch between line and candlestick charts. LSEG Workspace and DataScope Select show product information. The displayed index values are static examples.','style','Open table style')},
  profile:{title:'Change name or avatar',search:'avatar|profile|portrait|my name|display name|animal',answer:()=>reply('Select your avatar in the top bar. Enter your display name, pick an animal and choose Save profile. Your teammates see the updated profile.','profile','Open profile')},
  unavailable:{title:'Trouble joining a room',search:'locked|unlock|locked room|room is full|expired|unavailable|room expired|full|invalid|cant join|cannot join|removed|capacity',answer:()=>reply('Check that you opened the complete room link. For a locked room, ask the host to unlock it in Session settings. Rooms hold up to 16 participants. For an expired or unavailable room, ask the host for a fresh session link.')},
  connection:{title:'Reconnect or retry',search:'offline|reconnect|network|stale|round changed|reload|connection|out of sync',answer:()=>reply('Keep the room tab open while it reconnects. Check your connection, then reopen the same link in the same browser. If the round changed, check the current issue before trying the action again.')},
  leave:{title:'Leave or return later',search:'leave|exit|transfer|return later|close tab|rejoin',answer:()=>reply('To return later, close the tab and reopen the same link in the same browser. Choosing Leave session removes your votes. If the host leaves, the next participant becomes host. An empty room closes.','session','Open session menu')},
}
const screenTopics:Record<string,string>={style:'theme',settings:'deck',history:'history',timer:'timer',issue:'issues',add:'issues',import:'import',sync:'jira',new:'start',invite:'invite',profile:'profile',players:'roles',leave:'leave',results:'results',session:'start'}
const normalize=(text:string)=>text.toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9]+/g,' ').trim()
export function findTopic(query:string):string|undefined {
  const input=' '+normalize(query)+' '
  let best:string|undefined, highest=0
  for(const [id,topic] of Object.entries(topics)){
    if(normalize(topic.title)===input.trim()) return id
    for(const term of topic.search.split('|')){
      const phrase=normalize(term)
      const score=phrase.length+8*phrase.split(' ').length
      if(input.includes(' '+phrase+' ') && score>highest){best=id;highest=score}
    }
  }
  return best
}
