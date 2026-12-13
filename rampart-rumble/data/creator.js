/* Rampart Rumble — Knight Creator data: option lists, dye palette, archetype presets.
   Cosmetic shapes are all free at creation; power comes from swords, charms, spells and levels.
   The Clucker Cap is a secret found in Cinder Vale (unlock flag 'clucker'). */
'use strict';

RR.DATA = RR.DATA || {};
RR.DATA.creator = {
  dyes: [
    { id: 'red', name: 'Royal Red', col: '#d6383a' }, { id: 'blue', name: 'Hearth Blue', col: '#3a55c9' },
    { id: 'gold', name: 'Sun Gold', col: '#f5c531' }, { id: 'teal', name: 'River Teal', col: '#24ab9c' },
    { id: 'orange', name: 'Ember Orange', col: '#f08a24' }, { id: 'green', name: 'Meadow Green', col: '#5cb83a' },
    { id: 'purple', name: 'Plum Purple', col: '#8a4fd1' }, { id: 'pink', name: 'Rose Pink', col: '#ec6fa8' },
    { id: 'sky', name: 'Sky Blue', col: '#3d9be0' }, { id: 'brown', name: 'Bark Brown', col: '#8c5530' },
    { id: 'charcoal', name: 'Charcoal', col: '#4a4652' }, { id: 'cream', name: 'Cream', col: '#eeeae2' },
    { id: 'mint', name: 'Mint', col: '#8fe0b0' }, { id: 'wine', name: 'Wine', col: '#6b2f5c' },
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
  weights: { light: 'Light armour', medium: 'Medium armour', heavy: 'Heavy armour, clanks as you walk' },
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
      look: { helmet: 'bucket', armor: 'squire', shield: 'kite', cape: 'short', plume: 'tall', dyes: { primary: '#d6383a', secondary: '#3a55c9', trim: '#f5c531' }, emblem: 'chevron' },
    },
    {
      id: 'bruiser', name: 'Bruiser', blurb: 'A greatsword on the shoulder. Slow swings, huge hits.', sword: 'plank',
      stats: { str: 5, def: 3, agi: 1, ember: 0, frost: 0, storm: 0, thorn: 1, umbra: 0 },
      look: { helmet: 'burgonet', armor: 'bulwark', shield: 'door', cape: 'tattered', plume: 'brush', dyes: { primary: '#24ab9c', secondary: '#f08a24', trim: '#eeeae2' }, emblem: 'tower' },
    },
    {
      id: 'duelist', name: 'Duelist', blurb: 'Rapier and buckler. Quick feet, quicker point.', sword: 'needlenose',
      stats: { str: 2, def: 1, agi: 5, ember: 0, frost: 0, storm: 1, thorn: 0, umbra: 0 },
      look: { helmet: 'kettle', armor: 'jerkin', shield: 'buckler', cape: 'scarf', plume: 'quills', dyes: { primary: '#8a4fd1', secondary: '#ec6fa8', trim: '#8fe0b0' }, emblem: 'star' },
    },
    {
      id: 'hedgemage', name: 'Hedge Mage', blurb: 'Spells fly from the blade tip. Starts with two schools.', sword: 'reliable',
      stats: { str: 2, def: 2, agi: 2, ember: 0, frost: 2, storm: 0, thorn: 0, umbra: 1 },
      look: { helmet: 'snout', armor: 'squire', shield: 'buckler', cape: 'scarf', plume: 'none', dyes: { primary: '#3d9be0', secondary: '#eeeae2', trim: '#f5c531' }, emblem: 'moon' },
    },
  ],
};
