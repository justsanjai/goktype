/** Lowercase practice words, weighted towards words developers type every day. */
export const WORD_POOL: string[] = [
  // Home row only
  'add ask all fall flask lad dad salad hash flag gas half hall shall glass slash dash flash sad fad gala lash',
  // Programming vocabulary
  'abort access agent alias alert align apply array assert assign async await backend background base batch binary',
  'bind bit block boolean branch break browser bubble buffer bug build byte cache call callback cancel case cast catch',
  'char check child class clean click client clone close cloud cluster code collect column command comment commit',
  'compare compile component compute config connect console const container content context continue convert cookie',
  'copy core count crash create cron current cursor custom daemon data database date debug decode default delete',
  'deploy depth derive design detail device diff digest directory disk docker document domain done double download',
  'driver dump duplicate edge edit element else empty enable encode end endpoint engine enum env error escape event',
  'example exception execute exit expect export extend external factory fail false feature fetch field file filter',
  'final find fix flat float flow flush focus folder font for fork form format frame framework frontend function',
  'gateway generate generic get git global graph grid group guard handle handler hash head header heap height hidden',
  'hook host hover html icon identity if image import include index info inherit init inline input insert inspect',
  'install instance integer interface internal interval invoke issue item iterate job join json kernel key keyword',
  'label lambda language latency layer layout lazy leak left length level library limit line link lint list listen',
  'literal load local lock log logic login loop machine main map margin mask match matrix memory merge message method',
  'metric middleware migrate minify mock mode model module monitor mount mutex name native nested network node null',
  'number object offset open operator optimize option order origin output overflow override package padding page panic',
  'param parent parse patch path pattern pause payload pipe pipeline pixel plugin pointer policy poll pool port print',
  'priority private process profile program promise prompt property protocol proxy public pull push python quantity',
  'query queue quick quit quota quote race random range react read record recursive redirect reduce refactor refresh',
  'regex region registry release reload remote remove rename render repeat replace reply report request require reset',
  'resize resolve resource response rest restore result retry return reuse review revert right role rollback root route',
  'router row rule run runtime safe sample save scale schema scope script scroll search secret select self send sequence',
  'serial server service session set setup shell sign signal size skip slice socket sort source spawn split squash stack',
  'stage state static status stop store stream string struct style submit subnet subscribe success super suite switch',
  'sync syntax system table tag target task template tensor terminal test text theme then thread throw ticket time token',
  'tool trace traffic transform tree trigger trim true trust try tuple type undefined union unique unit unzip update',
  'upgrade upload url use user utility valid value variable vector verify version view virtual visible void volume wait',
  'watch web webhook weight while widget width window wire word worker wrap write yield zero zip zone zoom',
  // Extra practice for rare letters
  'box exact exit extra fix hex index max mix next proxy regex six text axis buzz dozen fizz fuzzy hazard lazy maze',
  'quartz quiet quest require equal unique sequence squeeze zen jazz judge jump just project inject subject major',
]
  .join(' ')
  .split(' ')
  .filter((w, i, all) => all.indexOf(w) === i);

/** Keywords and built-ins that turn up on almost every line of code. */
export const CODE_WORDS: string[] = [
  'const let var function return if else for while do switch case break continue default import export from as async await',
  'class extends super static new this try catch finally throw null undefined true false typeof instanceof in of void',
  'public private protected interface type enum implements readonly abstract def self lambda elif pass raise with yield',
  'global not and or is except print range len str int float bool list dict set tuple func struct map chan defer package',
  'error string number boolean object array promise require module console log push pop shift slice splice filter reduce',
  'find sort join split length index key value item data user name id url path file line code test build run start stop',
  'get set add remove update create delete fetch load save send read write open close parse render query select insert',
  'where order group by limit table column git commit branch merge rebase pull clone checkout stash status diff npm node',
  'docker server client request response status header body token config env port host route state props ref hook effect',
]
  .join(' ')
  .split(' ')
  .filter((w, i, all) => all.indexOf(w) === i);

/** Everyday English words. A few hundred of these make up most of what anyone types. */
export const COMMON_WORDS: string[] = [
  'the be to of and a in that have it for not on with he as you do at this but his by from they we say her she or an',
  'will my one all would there their what so up out if about who get which go me when make can like time no just him',
  'know take people into year your good some could them see other than then now look only come its over think also back',
  'after use two how our work first well way even new want because any these give day most us is are was were been has',
  'had did said each many more such where why very here must need still while again both between last long great little',
  'own old right small large next early high few same able another every found those through life keep never begin might',
  'until always often together both side without second later idea enough watch really almost let above sometimes soon list',
  'being leave question complete knew since ever usually easy order sure become across during short better best however low',
  'whole measure remember early wait step several hold against true hundred slowly plan notice',
]
  .join(' ')
  .split(' ')
  .filter((w, i, all) => all.indexOf(w) === i);

/** Plain sentences for speed practice and the one-minute check. */
export const SENTENCES: string[] = [
  'Read the error message first, then look at the line it names.',
  'The smallest change that works is often the best one to ship.',
  'Write the test before you forget what the code should do.',
  'A good name saves the next person ten minutes of reading.',
  'We moved the slow query out of the loop and the page got faster.',
  'Commit your work, take a short break, and come back with fresh eyes.',
  'The server was fine, but the cache was holding an old copy.',
  'Ask for help early, and share what you have tried so far.',
  'Most bugs hide in the code that everyone thought was simple.',
  'She opened the log, found the first failure, and fixed it in an hour.',
  'Keep each function short enough to see on one screen.',
  'They merged the branch on Monday and had it in production by lunch.',
  'Delete the code you no longer need, because history will keep it.',
  'The function returns early when the input is empty or null.',
  'Small commits are easier to review, test and roll back.',
  'Check the types, run the build, and read your own changes once more.',
  'He wrote a long comment to explain what a better name would have said.',
  'The user does not care how clever it is, only that it works.',
  'The request timed out because the client never closed the connection.',
  'Good tools stay out of your way and let you think about the problem.',
  'Start with the data types, since the rest of the code will follow from them.',
  'It took all morning to find the bug and one minute to fix it.',
  'Make it work, make it clear, and only then make it fast.',
  'You will read this file many more times than you will write it.',
  'The component renders twice because its state is set inside the effect.',
  'Leave the code a little better than it was when you found it.',
  'If you copy the same block three times, turn it into a function.',
  'Log the value before and after the call to see where it changes.',
  'Look at the next word while your fingers finish the one before it.',
  'Light, even keystrokes will carry you further than sudden bursts of speed.',
  'Add an index to that column and the query will stop scanning the table.',
  'Some days you write a hundred lines, and some days you remove them.',
];
