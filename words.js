'use strict';
// Word packs. Add your own words to any list, or add a new pack and it shows up in the host menu.
const list = (s) => [...new Set(s.trim().split(/\s+/))].map((w) => w.replace(/_/g, ' ').toUpperCase());

const everyday = list(`
anchor apron attic avocado badge bagel balcony balloon banjo barrel basement battery beard beehive bicycle
blanket blender blizzard bolt bonfire boot bracket branch brick bridge broom bubble bucket buffet bulb bumper
bunker button cabin cactus cable camel canal candle canoe canvas captain caravan carnival carpet castle cement
chalk channel charger cheese chimney chisel choir circuit clay cliff cloak clover coach cocoon coin collar comet
compass copper cork corner costume cottage cradle crane crayon crown crumb cushion cymbal dairy dam dent desert
dice diner dinosaur dock dough dragon drain drawer dream drill drum dune echo elbow elevator engine envelope
eraser faucet feather fence ferry fiddle filter flannel flash flood flute foam forge fossil fountain frame freckle
freezer frost funnel fuse galaxy garage garlic gear giant ginger glacier glove glue goat gravel gravy grill guitar
hammer hammock handle harbour harvest hatch hedge helmet hinge hive hood hook horizon hurdle igloo ink island
ivory jacket jar jelly jewel jigsaw jungle kettle keyboard kite kitten knot ladder lantern lasso laundry lava leaf
lemon lens lever library lizard lobster locker lounge magnet mailbox mango mansion maple marathon marble mask
meadow medal melon meteor microwave mirror mitten moss motor moustache mud mule museum mushroom napkin needle nest
noodle notebook oar oasis onion orbit orchard outlet oven owl oyster paddle paint pancake parachute parade parrot
passport patch path pebble pedal pelican pepper perfume piano pickle pillow pirate planet plaster plug pocket
polish popcorn porch portrait potato powder prune puddle pulley pumpkin puppet puzzle quarry quilt raccoon racket
radar radio raft rainbow ramp recipe ribbon riddle robot rocket roof rope rug saddle safari salad sandal satellite
sausage scarf scooter screw sculpture shadow shampoo shelf shield shovel shower signal silk siren skeleton sketch
sled sleeve slipper smoke snail soap socket sofa spark sponge spoon squash stable stadium stamp statue steam stool
storm straw submarine suitcase summit sundae surf swamp sweater swing syrup tablet tailor tattoo teapot telescope
tent thimble throne thunder ticket tile toast tornado tower tractor trail treasure trophy trumpet tunnel turtle
twig umbrella uniform vacuum valley vault velvet volcano waffle wagon wallet walnut wave wax whisker whistle wig
willow windmill wizard wool wrench wrinkle yacht yarn yogurt zipper
`);

const winter = list(`
angel antler bauble bell blizzard bow box candle cane carol chestnut chimney cider clementine cocoa cookie cracker
cranberry crowd December drift drummer eggnog elf family feast fireplace flurry frost fruitcake garland gift
gingerbread glitter goose gravy hockey holly hot_tub ice icicle igloo ivy jingle jolly lights list log mall mistletoe
mitten nap naughty needle nice North nutcracker ornament oven parade party penguin pie pine plow pudding pyjamas
receipt reindeer ribbon ring rink sack salt scarf shovel skate ski slush snowball snowman sprout squeak star stocking
stuffing sugar sweater tape tinsel toboggan toque toy train tree turkey wish workshop wrap wreath
`);

const scifi = list(`
airlock alien android antenna asteroid astronaut atom beacon beam black_hole blaster bunker capsule circuit clone cockpit colony comet
command console core cosmos crater cryosleep cyborg data deck dimension disk dock drone eclipse energy engine escape_pod experiment explorer
flux force_field freeze fuel fusion future galaxy gateway glitch gravity hatch helmet hologram hull hyperspace implant invasion jetpack
laboratory laser launch lunar machine magnet mainframe meteor microchip mission module moon mothership mutant nebula neutron nova orbit
oxygen paradox parallel particle phaser pilot planet plasma portal power probe program prototype quantum radar radiation ray reactor
robot rocket rover satellite scanner screen sensor shield shuttle signal simulation solar space spacesuit specimen spectrum star station
supernova system tablet telescope teleport time_machine tractor transmission turbo universe vacuum visor vortex warp weapon wire wormhole zero
`);
const horror = list(`
abandoned altar asylum attic axe basement bat bite blade blood bones bride cabin cage candle casket cat cellar cemetery chainsaw chains
claw clown cobweb coffin corn corpse coven creak crow crypt cult curse dagger darkness demon doll door dread dungeon eclipse exorcist
eye fang fear fog footsteps full_moon gargoyle ghost ghoul grave hallway hatchet haunted heart hockey_mask hook host howl insect island
jaw key knife lantern lullaby maniac mansion mask maze midnight mirror monster mortuary mummy nightmare nun organ ouija owl parasite
phantom phone photograph pit poison possessed potion priest prom puppet rat raven ritual scarecrow scratch scream seance shadow shovel silence
skeleton skull slime spider spirit stairs stalker static storm survivor swamp tentacle tomb torch trapdoor twins undead vampire victim wax
well werewolf whisper witch woods zombie
`);
const outdoors = list(`
acorn antler axe backpack bait bank bark beach bear beaver berry binoculars birch bird blanket boot boulder branch breeze bridge brook bug
bush cabin camp campfire canoe canteen canyon cave cedar cliff climb cloud compass cooler coyote creek current deer ditch dock dune eagle
elk feather fern fish flashlight flint fog forest fox frog frost glacier gorge granite grass gravel grizzly grove guide hammock harness hatchet
hawk hike hill hook horizon kayak kindling knot lake lantern leaf ledge log loon map maple marsh match meadow moose mosquito moss mountain mud
mushroom net nest oak oar owl paddle park path peak pebble pine pole pond portage puddle rabbit raccoon rain ranger rapids ridge river rock
rod rope sap shade shelter shore skunk sleeping_bag snake spring squirrel stick stream summit sunrise swamp tarp tent thorn tick trail
tree trout valley view waterfall whistle wild wolf wood
`);
const films = list(`
action actor agent animation applause audience audition award backdrop balcony beat boom box_office camera cameo cartoon cast casting celebrity
chase cinema classic cliffhanger climax close_up comedy costume crane credits crew critic crowd cue curtain cut dailies dialogue director
documentary double drama dressing_room dub dubbing edit effects ending epic extra fade festival film flashback flop focus frame genre
glamour green_screen gaffer grip hero heist hit horror icon improv intermission interview hair lead lens lighting limousine line location
makeup marquee matinee mic montage musical mystery narrator nominee noir opening pan paparazzi part pitch plot popcorn poster premiere
prequel producer projector prop rating red_carpet reel rehearsal remake reshoot reveal review romance scene score screen screenplay script
seat sequel sequence set shot showtime sidekick silent slapstick slate soundtrack spoiler spotlight stage star statue studio stunt subtitle
suspense take thriller ticket title trailer trilogy twist usher villain wardrobe western wrap zoom
`);
const movies = list(`
airplane alien aliens amadeus arrival avatar babe bambi barbie big braveheart brazil bridesmaids cabaret carrie cars casablanca casino chicago
chinatown clue clueless coco cocktail contact crash deadpool deliverance dracula drive dune dunkirk elf encanto enchanted fargo flashdance
footloose frozen gandhi ghost gladiator godzilla goldfinger goodfellas gravity grease gremlins groundhog_day halloween heat hercules her hitch
hook hugo inception interstellar it jaws joker juno jumanji king_kong labyrinth lincoln logan mad_max magnolia mash memento
milk minions misery moana moneyball moonlight moonstruck mulan network nope notorious office_space oldboy oliver oppenheimer parasite philadelphia
platoon pinocchio predator psycho rain_man ratatouille rebecca robocop rocky saw scarface scream selma serpico seven shaft shane shrek signs
skyfall speed spartacus spotlight superbad tangled taken tarzan ted tenet titanic tootsie top_gun traffic training_day tremors troy twilight twister
unforgiven up vertigo wall_street whiplash wicked witness zodiac zoolander
`);
const songs = list(`
africa angels angie bad beat_it believe ben billie_jean blackbird bohemian_rhapsody boulevard breathe buddy_holly butter california candy
chandelier cheerleader circles clocks closer cocaine cold_heart crazy creep cruel_summer dancing_queen delilah diamonds disturbia downtown
dreams dynamite eleanor_rigby emotions espresso fallin faith fame fever firework flowers fireflies free_bird galileo ghostbusters gold_digger
good_vibrations grenade halo hallelujah happy havana hello heroes hey_jude holiday hot_stuff hotel_california hurt imagine informer iris ironic
jolene jump kiss kokomo layla lola lose_yourself lovefool macarena mandy maria material_girl money mony_mony motownphilly mr_brightside numb
paradise people perfect physical piano_man poker_face pompeii proud_mary purple_rain radioactive respect rehab roar rocket_man roses rosanna
roxanne royals sandstorm sara satisfaction shallow shout smooth sorry starman starships stay stronger sugar superstition superstar
sweet_caroline take_five tequila thriller thunder thunderstruck titanium torn toxic truth_hurts umbrella valerie vienna vogue volare wannabe
waterfalls waterloo wonderwall yellow yesterday zombie
`);
const music = list(`
accordion album alto amplifier anthem arena band banjo bar baritone bass beat bell blues bow brass bridge cable cassette cello chart choir
chord chorus clarinet classical club compact_disc composer concert conductor country cowbell cymbal dance decibel disco drop drum duet echo
electric encore ensemble fan feedback festival fiddle flat flute folk funk gig gong groove guitar harmonica harmony harp headphones hit horn
hum hymn improvise jam jazz jingle jukebox karaoke key keyboard lullaby lyric major mandolin march mash_up measure melody metal metronome
microphone minor mix mosh note opera orchestra organ percussion piano pick pitch playlist pop producer punk quartet radio rap record reggae
rehearsal remix rest rhythm riff rock roadie roll sample saxophone scale scratch sharp shuffle singer single slide solo soprano soul sound_check
speaker staff stage string studio swing symphony synthesizer tambourine tempo tenor tour track triangle trombone trumpet tuba tune turntable
ukulele verse vinyl violin vocals volume waltz whistle xylophone
`);
const sports = list(`
ace anchor archer arena assist athlete backhand ball balance base basket bat belt bench bicycle blitz block boxing breakaway bullpen bunt
captain champion cheer clock club coach corner court crease cricket crossbar curling dash defence diamond dive draft draw dribble dugout dunk
fan fastball fencing field finish_line foul fumble gloves goal goalie gold golf guard gym gymnast half_time hat_trick header helmet hockey home_run
hoop horn huddle hurdle ice infield javelin jersey jockey judo jump kick knockout lacrosse lane lap league locker marathon mascot medal
midfield mitt net offside olympics overtime paddle pass penalty pin pitcher playoff podium pole puck punt putt quarterback racket rally record
rebound referee relay ride ring rink rookie rope rowing rugby saddle save score scoreboard scout scrum season serve shot shutout ski skate
slapshot slide slam_dunk soccer spike sprint squash stadium steal stick strike sumo surf sweat swim tackle tailgate team tennis tie timeout
touchdown track trainer trophy tryout umpire uniform varsity volley wave weight whistle wing wrestling yellow_card zamboni
`);
const food = list(`
almond apple apron avocado bacon bagel bake bakery banana barbecue basil batter bean beet biscuit blender boil bowl bread breakfast broccoli
brownie buffet bun burger butter cake candy caramel carrot cashew celery cereal cheese chef cherry chili chips chocolate chopsticks cinnamon
coconut coffee cookie corn crab cream crepe crouton crumb cucumber cupcake curry custard dessert dill diner donut dough dressing dumpling
egg eggplant fig fish flour fondue fork freezer fries frosting fudge garlic ginger grape gravy grill gum ham honey hot_dog hummus ice_cream
jam jelly juice kebab kernel ketchup kettle kiwi knife lasagna leftovers lemon lettuce lime lobster lollipop macaroni mango maple_syrup
marshmallow mayo meatball melon menu milk mint muffin mushroom mustard nacho napkin noodle nugget nut oatmeal olive omelette onion orange
oven oyster pancake papaya pasta pastry peach peanut pear peas pepper pickle pie pineapple pizza plate popcorn popsicle pork potato poutine
pretzel pudding pumpkin radish raisin ramen raspberry recipe rice salad salmon salsa salt sandwich sauce sausage shrimp skillet smoothie soup
spaghetti spice spinach spoon steak stew stir_fry strawberry sugar sushi syrup taco tea toast tofu tomato truffle turkey vanilla vinegar waffle
walnut whisk wrap yogurt yolk
`);
const travel = list(`
adventure airport aisle altitude ambassador anchor ancient backpack baggage balcony bargain bazaar beach bed boarding_pass border bridge
brochure bus cabin camel canal capital captain carnival carry_on cash castle cathedral check_in city coast compass concierge conveyor country
cruise culture currency customs deck delay departure desert detour elevator embassy excursion exit ferry flight fountain gate glacier globe
gondola guidebook harbour highway hike hostel hotel island itinerary jet_lag jungle journey kilometre landing landmark language layover lobby
luggage map market mile monument motel mountain museum oasis ocean palace palm park passport peninsula photo phrasebook pier pilgrim pilot
platform plaza pool port porter postcard pyramid queue rail resort reservation river road_trip ruins runway safari sail sandal scooter seat
shuttle sightseeing skyline snorkel souvenir stamp station subway suitcase suite summit sunburn sunset sunscreen taxi temple terminal ticket
timetable tip tollbooth tour tourist tower train translator trip tropical turbulence vacation village vineyard visa voyage wallet window zoo
`);
const animals = list(`
alligator ant antelope ape armadillo badger bat bear beaver bee beetle bison boar buffalo bull bunny butterfly buzzard camel canary caterpillar
cat cheetah chicken chimp chipmunk cobra cockroach cow coyote crab crane cricket crocodile crow cub deer dog dolphin donkey dove dragonfly duck
eagle eel elephant falcon ferret fin flamingo flea fly fox frog gazelle gecko giraffe goat goldfish goose gorilla grasshopper hamster hawk
hedgehog hen heron herd hippo hoof horn hornet horse hyena iguana jackal jaguar jellyfish kangaroo kitten koala ladybug lamb leopard lion lizard
llama lobster lynx mammoth mole mongoose monkey moose mosquito moth mouse mule newt octopus orca ostrich otter owl ox oyster panda panther parrot
paw peacock pelican penguin pig pigeon piranha platypus pony poodle porcupine puffin puppy python quail rabbit raccoon ram rat raven rhino
rooster salamander salmon scorpion seal shark sheep skunk sloth slug snail snake sparrow spider squid squirrel starfish stingray stork swan tail
tiger toad tortoise toucan trunk turkey turtle vulture walrus wasp weasel whale wing wolf wombat woodpecker worm yak zebra
`);
const fantasy = list(`
alchemist amulet archer armour arrow bard battle beast blacksmith bow bridge broomstick castle cauldron cave centaur chalice champion charm
cloak crown crystal curse cyclops dagger dark_lord destiny dragon dungeon dwarf elf emperor empire enchantment fairy fire_breath flame forest
fortress gargoyle gem genie giant goblin gold golem griffin guild hammer healer helm herald hero horn horse illusion immortal invisible ivory
jester jewel joust key king kingdom knight labyrinth lance legend lute mage magic mermaid merchant minotaur mirror moat monk mount myth oath
ogre oracle orb outlaw page parchment peasant phoenix pixie poison portal potion prince princess prophecy quest queen quiver ranger realm relic
riddle ring robe rogue rune saddle scale scroll sceptre sea_serpent shadow shield siege sorcerer spear spell sphinx spirit squire staff steed
stone sword talisman tapestry tavern thief throne titan tomb tournament tower treasure troll tunic unicorn valley vault wand warlock warrior
wing wisdom witch wizard wolf wyvern
`);
const school = list(`
absent alarm algebra alphabet answer apple art assembly atlas backpack band bell bench biology blackboard book borrow bully bus cafeteria
calculator calendar campus chalk chapter cheat chemistry choir class classroom clock club coach compass computer copy crayon crush dance
degree desk detention diagram dictionary diploma dodgeball drama equation eraser essay exam excuse experiment fail field_trip fire_drill folder
formula fraction friend geography geometry glitter globe glue grade graduation grammar gym hallway history homework janitor kindergarten lab
language late lecture lesson library locker lunch lunch_box map marker math microscope mitten nap notebook nurse outline paper passing pencil
periodic_table permission physics planner playground poem portfolio presentation principal prom project projector pupil question quiz recess
report ruler scholarship science scissors semester sharpener snack snow_day spelling stapler student study substitute swing table tag teacher
team test textbook theory timetable triangle trombone tutor uniform university volcano whiteboard yearbook
`);
const office = list(`
agenda airport application approval backup badge bandwidth bathroom battery binder birthday bluetooth board bonus boss boundary break_room
broadcast browser budget bug burnout button cable calendar camera casual_friday chair chart chat client cloud coffee code commute conference
contract cookie copier cubicle cursor dashboard database deadline deck delete desk desktop download draft elevator email emoji escape excel
expense feedback file filter firewall folder forward glitch hacker handshake headset home_office icon inbox intern interview invoice jam
keyboard ladder lanyard laptop launch lawyer link login lunch mail manager marker meeting memo menu merger microphone microwave monday monitor
mouse mute network notebook office online overtime password patch pen phone pie_chart pitch pixel platform policy portal poster presentation
printer promotion proposal queue quota raise receipt remote report resume retirement robot router schedule screen script search server shortcut
shredder signature spam spreadsheet stapler startup status sticky_note stream suit sync synergy tab tablet tag target task team template thread
tie training trash umbrella update upload user vacation video_call virus voicemail wallet webcam whiteboard window wireless zoom
`);
const nineties = list(`
answering_machine antenna arcade backstreet bandana beanie beeper boombox boy_band butterfly_clip camcorder cargo_pants cartridge cassette
cd_player chain_letter chat_room choker cordless corduroy crimped crop_top cyber denim dial_up disc disposable_camera dot_com dvd earring encyclopedia
fanny_pack fax flannel flip_phone floppy_disk friendship_bracelet frosted_tips game_over gel girl_power glow_stick grunge gummy hacky_sack hologram
hoodie infomercial inline_skates internet jean_jacket joystick landline laser lava_lamp locker lunch_box mall mixtape modem moon_boots mousepad
mullet music_video neon overalls pager pen_pal pixel plaid platform_shoes pogs pop prank_call punch rave remote rental rewind ringtone roller_rink
saturday scrunchie sitcom skateboard slam slap_bracelet sleepover slime sneaker snowboard sticker sunglasses surf swatch tamagotchi tape teen_idol
temporary_tattoo tie_dye toy tracksuit trading_card troll_doll turntable turtleneck typewriter vcr vhs video_store virtual_pet walkman web wind_chime
windbreaker yearbook yo-yo
`);
const canada = list(`
acadia aurora avalanche bacon bannock barn beaver bilingual birch blizzard block_heater border bush_plane cabin calgary canoe caribou centennial
chinook cottage crokinole curling dinosaur dock dollar double_double edmonton elk sled_dog falls ferry flag fur garburator geese glacier gold_rush
goose grizzly halifax highway hockey husky ice iceberg igloo inlet inukshuk island ketchup_chips kilometre lacrosse lake lighthouse lobster log
loon loonie lumberjack magnetic_hill maple mitten montreal moose mosquito mountie muskoka nanaimo newfoundland north northern_lights oil ontario
ottawa oysters parka parliament pickerel plaid polar_bear pond portage potato poutine prairie provinces puck puffin quebec queue railway red
rink rockies salmon shovel ski_hill skate snowbird snowmobile snowshoe snowsuit sorry stampede sugar_shack syrup tail thanksgiving tide timber
toboggan toonie toque toronto totem trapper trout tundra two-four vancouver victoria viking wheat whale whistler winnipeg winter
wolf yukon zamboni
`);
const house = list(`
air_conditioner alarm apron attic bathtub batteries bed bleach blinds blanket bookcase box broom bucket bulb cabinet candle carpet ceiling chair
chandelier chimney closet coaster coat_rack compost couch counter crib cupboard curtain cushion dishwasher door doorbell doormat drain drawer
driveway dryer dust duvet extension_cord fan faucet fence fireplace flashlight floor flower_pot freezer fridge furnace fuse garage garbage garden
gate glue gutter hallway hammer hamper hanger hinge hose iron junk_drawer kettle key kitchen ladder lamp laundry lawn light_switch lint lock
mailbox mattress microwave mirror mop mug nail nightstand oven paint pantry patio pillow pipe plant plate plug plunger porch quilt radiator rake
recliner recycling remote roof rug sandpaper saw screen screwdriver shampoo shed sheet shelf shower shutters sink slipper soap socket sofa sponge
stairs stapler stool stove tap television thermostat tiles toaster toilet toolbox toothbrush towel toy_box vacuum vase wallpaper wardrobe washer
wrench
`);
const history = list(`
abbey ambush amphora ancestor archaeologist armada armour artifact axe bandit banner barbarian baron bastion battle bayonet brigade bronze
bust caravan carriage cartographer catacomb catapult cathedral cavalry charter chariot chisel coin colosseum column compass conquest coronation
corset court crown crusade crypt czar dagger discovery drawbridge duel duke dynasty emperor empire excavation explorer expedition fleet
forum fortress fossil gladiator gold guillotine guild gunpowder helmet hieroglyph horseshoe industry invention iron jester jousting kingdom knight
lantern legion loom manor manuscript marble medal mill minstrel moat monarch monk monument mosaic mummy musket navy noble oracle outlaw papyrus
parchment peasant pharaoh pilgrim pirate plague plough portrait printing_press prophet pyramid quill raid railway rebellion relic republic revolt
ruins sail samurai scribe scroll senate settler shield shipwreck shogun silk siege spear spice steam_engine sundial sword tapestry telegraph
temple throne toga tomb torch trade treaty trench tribe triumph tunic tyrant vault viking villa wagon windmill
`);
const spy = list(`
accomplice agent alias alibi alley ambush assassin badge bait balaclava bank blackmail blueprint boss briefcase bribe bug burglar camera cartel
case cash cipher clue code cold_case con confession courier courtroom cover crime criminal crowbar cuffs dead_drop decoy detective diamond
diplomat disguise dossier double_agent drill embassy escape evidence explosive exit fake fence file fingerprint footprint forgery fugitive gadget
gang getaway glasses gloves guard hacker handler heist hideout hostage hustle informant ink inspector interrogation jail jewel joker judge jury
keyhole kingpin ladder laser lawyer lead lipstick lock magnifying_glass manhunt mask mastermind microfilm mission mole motive mugshot murder newspaper
night_vision operative parachute parole passport password patrol pickpocket plot poison police prison private_eye ransom raven red_herring
robbery rookie sabotage safe scar secret shadow sheriff signal siren sketch smuggler sniper spy stakeout stolen suspect tail target
thief tip traitor trap trench_coat tunnel undercover van vault verdict villain warrant watch wig wire witness
`);
const wedding = list(`
aisle anniversary bachelor balloon band bar bouquet bow_tie boutonniere bow bride bridesmaid brunch buffet cake camera candle card carriage
cathedral centrepiece ceremony champagne chapel chaperone cocktail confetti cousin crasher crown cry dance_floor date dessert diamond dip disc_jockey
dove dress elope engagement family feast favour first_dance flower_girl forever garter gift glitter gown groom guest heart heels helicopter
hangover honeymoon host invitation jitters kiss knot lace limousine list love magician makeup marriage microphone mother_in_law music napkin
officiant open_bar orchid organ outfit park party perfume photo_booth photographer piñata pillow planner plus_one priest proposal prenup promise
punch rain receipt reception registry ribbon rice ring romance rose satin seating_chart shower silk slow_dance soulmate speech streamer suit
surprise sweetheart table tears tent tiara toast train tradition tuxedo uncle usher veil venue vow waltz white wine witness
`);
const kids = list(`
airplane alphabet ant apple baby backpack ball balloon banana bath bear bed bee bike bird blocks boat book boots bubble bug bunny bus butterfly
cake candle candy car castle cat chair cheese chicken clock cloud clown cookie cow crayon crown cup dance dinosaur doctor dog doll donut door
dragon dress drum duck ear egg elephant fairy farm feather fire_truck fish flower fox frog game ghost giraffe glasses goat hat heart hide horse
house ice_cream jam jelly juice jump kangaroo key king kite kitten ladybug leaf lemon lion lunch magic mermaid milk mittens monkey moon mouse mud
music nap nest nose orange owl paint pajamas pancake panda park party penguin pig pillow pirate pizza pony popcorn prince princess puddle puppet
puppy puzzle queen rabbit rain rainbow robot rocket sandbox scooter shark sheep shoe slide smile snail snow snowman soap sock spider spoon star
sticker sun superhero swing teddy_bear tent tiger toast tooth toy train treasure tree turtle umbrella unicorn wagon whale wheel wizard zebra zoo
`);
const dark = list(`
affair banana bartender bath bed bedpost bikini birthday_suit blindfold blonde blow bondage booty booze boxers bra briefs bubble_bath buns
burlesque bush bust cherry cleavage climax cocktail commando corset cougar couch crabs crack crotch cucumber cuddle cuffs daddy date dominatrix
douche drunk eggplant ex explosion facial fantasy feather fetish finger flash fling flirt foreplay french_kiss fur g-string gag girdle handcuffs
hangover hard hickey honeymoon hooker horny hot_tub hump ice jugs junk kinky kiss knickers knockers lap_dance latex leather leopard_print lick
lingerie lips lotion love_handles lube martini massage mattress melons milf moan mooning motel mouth naked naughty nipple nude nuts one_night_stand
oil package panties peach peep pickle pickup_line pillow pinch pipe pole poker porn protection pucker quickie rack rear robe roleplay rope rubber
safe_word sausage screw seduce sext shaft shower silk skinny_dip snake spank speedo spoon squeeze stiletto stockings strap strip stripper stroke stud
sugar_daddy sweat swinger tan_line tease tequila thighs thong threesome tickle tight tongue toy trojan truth turn_on twerk underwear undress
vibrator virgin walk_of_shame wax wet whip whipped_cream wiener wild wine wink zipper
`);

// id: [name in the menu, words]. The order here is the order in the menu.
const themes = {
  everyday: ['General', everyday], movies: ['Movie titles', movies], films: ['On the film set', films], songs: ['Song titles', songs], music: ['Music', music],
  sports: ['Sports', sports], scifi: ['Sci-fi', scifi], horror: ['Horror', horror], fantasy: ['Fantasy', fantasy], spy: ['Spies and crime', spy],
  outdoors: ['Outdoors', outdoors], animals: ['Animals', animals], food: ['Food', food], travel: ['Travel', travel], history: ['History', history],
  nineties: ['90s kid', nineties], canada: ['Canada', canada], office: ['Office and tech', office], school: ['School', school], house: ['Around the house', house],
  wedding: ['Weddings', wedding], winter: ['Winter holidays', winter], kids: ['Little kids', kids], dark: ['After dark (18+)', dark],
};
module.exports = { packs: Object.fromEntries(Object.entries(themes).map(([id, [label, words]]) => [id, { label, words }])) };
