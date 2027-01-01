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
