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

module.exports = {
  packs: {
    everyday: { label: 'Everyday', words: everyday },
    winter: { label: 'Winter holidays', words: winter },
  },
};
