/* Rampart Rumble — Knight Creator data: option lists, dye palette, archetype presets.
   Cosmetic shapes are all free at creation; power comes from swords, charms, spells and levels.
   The Clucker Cap is a secret found in Cinder Vale (unlock flag 'clucker').
   Dye roles (Art Bible rev. 2): primary = helmet and cape, secondary = tunic,
   trim = emblem, buckle and plume. The palette is deliberately muted (earthy, a little dusty)
   so knights sit in the war-torn world instead of floating on top of it. */
'use strict';

RR.DATA = RR.DATA || {};
RR.DATA.creator = {
  dyes: [
    { id: 'red', name: 'Royal Red', col: '#c9372f' }, { id: 'blue', name: 'Hearth Blue', col: '#3d5fc0' },
    { id: 'gold', name: 'Sun Gold', col: '#e2b23a' }, { id: 'teal', name: 'River Teal', col: '#2a9d8f' },
    { id: 'orange', name: 'Ember Orange', col: '#d9792a' }, { id: 'green', name: 'Meadow Green', col: '#4f9e3a' },
    { id: 'purple', name: 'Plum Purple', col: '#7a4bbf' }, { id: 'pink', name: 'Rose Pink', col: '#cf6a8e' },
    { id: 'sky', name: 'Sky Blue', col: '#3d7fd0' }, { id: 'brown', name: 'Bark Brown', col: '#8c5530' },
    { id: 'rust', name: 'Rust', col: '#c4622d' }, { id: 'charcoal', name: 'Charcoal', col: '#4a4652' },
    { id: 'cream', name: 'Cream', col: '#e6dfcf' }, { id: 'frost', name: 'Frost', col: '#6f9fd0' },
    { id: 'mint', name: 'Mint', col: '#8fbf9a' }, { id: 'wine', name: 'Wine', col: '#6b2f5c' },
  ],
  eyes: [
    { id: 'determined', name: 'Determined' }, { id: 'cheerful', name: 'Cheerful' }, { id: 'grumpy', name: 'Grumpy' },
    { id: 'derpy', name: 'Derpy' }, { id: 'sleepy', name: 'Sleepy' },
  ],
  builds: [{ id: 'standard', name: 'Standard' }, { id: 'stocky', name: 'Stocky' }, { id: 'lanky', name: 'Lanky' }],
  emblems: {
    chevron: 'Chevron', star: 'Star', cross: 'Cross', moon: 'Moon', tower: 'Tower', crown: 'Crown', heart: 'Heart',
    fish: 'Fish', sun: 'Sun', acorn: 'Acorn',
  },
  weights: { light: 'Light armour', medium: 'Medium armour', heavy: 'Heavy armour' },
  classes: { broad: 'Broadsword', great: 'Greatsword', rapier: 'Rapier' },
  schools: { ember: 'Ember', frost: 'Frost', storm: 'Storm', thorn: 'Thorn', umbra: 'Umbra' },
  helmets: ['bucket', 'sallet', 'hornet', 'burgonet', 'snout', 'frog', 'crown', 'kettle', 'clucker'],
  armors: ['squire', 'jerkin', 'bulwark', 'cinderhide', 'rimecoat', 'thicket'],
  shields: ['kite', 'buckler', 'door'],
  capes: ['none', 'short', 'scarf', 'tattered'],
  plumes: ['none', 'tall', 'brush', 'quills'],
  secret: { clucker: { flag: 'clucker', hint: 'A secret of Cinder Vale' } },
  /* starting stats: STR (sword damage), DEF (damage taken, guard), AGI (speed, crit), schools */
  archetypes: [
    {
      id: 'squire', name: 'Squire', blurb: 'Sword and kite shield. Steady, sturdy, reliable.', sword: 'reliable',
      stats: { str: 3, def: 3, agi: 2, ember: 1, frost: 0, storm: 0, thorn: 0, umbra: 0 },
      look: { helmet: 'bucket', armor: 'squire', shield: 'kite', cape: 'short', plume: 'tall', dyes: { primary: '#c9372f', secondary: '#e6dfcf', trim: '#e2b23a' }, emblem: 'chevron', eyes: 'determined', build: 'standard', taunt: 'cheer' },
    },
    {
      id: 'bruiser', name: 'Bruiser', blurb: 'A greatsword on the shoulder. Slow swings, huge hits.', sword: 'plank',
      stats: { str: 5, def: 3, agi: 1, ember: 0, frost: 0, storm: 0, thorn: 1, umbra: 0 },
      look: { helmet: 'sallet', armor: 'bulwark', shield: 'door', cape: 'tattered', plume: 'brush', dyes: { primary: '#2a9d8f', secondary: '#c4622d', trim: '#e6dfcf' }, emblem: 'tower', eyes: 'grumpy', build: 'stocky', taunt: 'flex' },
    },
    {
      id: 'duelist', name: 'Duelist', blurb: 'Rapier and buckler. Quick feet, quicker point.', sword: 'needlenose',
      stats: { str: 2, def: 1, agi: 5, ember: 0, frost: 0, storm: 1, thorn: 0, umbra: 0 },
      look: { helmet: 'kettle', armor: 'rimecoat', shield: 'buckler', cape: 'scarf', plume: 'quills', dyes: { primary: '#7a4bbf', secondary: '#6f9fd0', trim: '#e6dfcf' }, emblem: 'star', eyes: 'cheerful', build: 'lanky', taunt: 'bow' },
    },
    {
      id: 'hedgemage', name: 'Hedge Mage', blurb: 'Spells fly from the blade tip. Starts with two schools.', sword: 'reliable',
      stats: { str: 2, def: 2, agi: 2, ember: 0, frost: 2, storm: 0, thorn: 0, umbra: 1 },
      look: { helmet: 'snout', armor: 'thicket', shield: 'buckler', cape: 'scarf', plume: 'none', dyes: { primary: '#4f9e3a', secondary: '#8c5530', trim: '#e2b23a' }, emblem: 'moon', eyes: 'sleepy', build: 'standard', taunt: 'jig' },
    },
  ],
};
