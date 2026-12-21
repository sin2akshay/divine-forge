/** Folder icons: file names (without .png) in assets/folder-icons, with a label for tooltips. */
export const ITEM_ICONS = ['divine', 'exalt', 'chaos', 'regal', 'alchemy', 'transmute', 'augment', 'annul', 'chance', 'vaal', 'mirror', 'artificer', 'gemcutter', 'glassblower', 'wisdom', 'essence', 'rune', 'waystone', 'fracturing', 'hinekoras-lock', 'armourers-scrap', 'blacksmiths-whetstone', 'jewellers'] as const;
export const ASCENDANCY_ICONS = ['titan', 'warbringer', 'smith-of-kitava', 'infernalist', 'blood-mage', 'lich', 'deadeye', 'pathfinder', 'chronomancer', 'stormweaver', 'witch-hunter', 'gemling-legionnaire', 'tactician', 'invoker', 'acolyte-of-chayula', 'ritualist', 'amazon', 'abyssal-lich', 'disciple-of-varashta', 'oracle', 'shaman', 'martial-artist', 'spirit-walker', 'master-at-arms', 'knight', 'assassin', 'infiltrator'] as const;
export const CLASS_ICONS = ['warrior', 'mercenary', 'ranger', 'huntress', 'monk', 'witch', 'sorceress', 'druid'] as const;
export const ALL_ICONS: readonly string[] = [...ITEM_ICONS, ...CLASS_ICONS, ...ASCENDANCY_ICONS];

export const isFolderIcon = (id: unknown): id is string => typeof id === 'string' && ALL_ICONS.includes(id);

export const iconLabel = (id: string): string =>
  id.split('-').map((w) => (w === 'of' || w === 'at' ? w : w.charAt(0).toUpperCase() + w.slice(1))).join(' ');
