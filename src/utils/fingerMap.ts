// Mapping of keys to fingers for highlight purposes
// Left: pinky, ring, middle, index. Right: index, middle, ring, pinky.
export type Finger =
  | 'LPinky'
  | 'LRing'
  | 'LMiddle'
  | 'LIndex'
  | 'Thumb'
  | 'RIndex'
  | 'RMiddle'
  | 'RRing'
  | 'RPinky';

export type KeyboardLayout = 'QWERTY' | 'QWERTZ';

export const fingerMap: Record<string, Finger> = {
  // Left hand
  '`': 'LPinky', '1': 'LPinky', 'q': 'LPinky', 'a': 'LPinky', 'z': 'LPinky',
  '2': 'LRing', 'w': 'LRing', 's': 'LRing', 'x': 'LRing',
  '3': 'LMiddle', 'e': 'LMiddle', 'd': 'LMiddle', 'c': 'LMiddle',
  '4': 'LIndex', '5': 'LIndex', 'r': 'LIndex', 't': 'LIndex', 'f': 'LIndex', 'g': 'LIndex', 'v': 'LIndex', 'b': 'LIndex',

  // Right hand
  '6': 'RIndex', '7': 'RIndex', 'y': 'RIndex', 'u': 'RIndex', 'h': 'RIndex', 'j': 'RIndex', 'n': 'RIndex', 'm': 'RIndex',
  '8': 'RMiddle', 'i': 'RMiddle', 'k': 'RMiddle', ',': 'RMiddle',
  '9': 'RRing', 'o': 'RRing', 'l': 'RRing', '.': 'RRing',
  '0': 'RPinky', '-': 'RPinky', '=': 'RPinky', 'p': 'RPinky', '[': 'RPinky', ']': 'RPinky', ';': 'RPinky', '\'': 'RPinky', '/': 'RPinky',
  '\\': 'RPinky',

  // Space & Shift
  ' ': 'Thumb',
  'ShiftLeft': 'LPinky',
  'ShiftRight': 'RPinky',
};

export const fingerMapQWERTZ: Record<string, Finger> = {
  // Left hand
  '^': 'LPinky', '1': 'LPinky', 'q': 'LPinky', 'a': 'LPinky', 'y': 'LPinky', '<': 'LPinky',
  '2': 'LRing', 'w': 'LRing', 's': 'LRing', 'x': 'LRing',
  '3': 'LMiddle', 'e': 'LMiddle', 'd': 'LMiddle', 'c': 'LMiddle',
  '4': 'LIndex', '5': 'LIndex', 'r': 'LIndex', 't': 'LIndex', 'f': 'LIndex', 'g': 'LIndex', 'v': 'LIndex', 'b': 'LIndex',

  // Right hand
  '6': 'RIndex', '7': 'RIndex', 'z': 'RIndex', 'u': 'RIndex', 'h': 'RIndex', 'j': 'RIndex', 'n': 'RIndex', 'm': 'RIndex',
  '8': 'RMiddle', 'i': 'RMiddle', 'k': 'RMiddle', ',': 'RMiddle',
  '9': 'RRing', 'o': 'RRing', 'l': 'RRing', '.': 'RRing',
  '0': 'RPinky', 'ß': 'RPinky', '´': 'RPinky', 'p': 'RPinky', 'ü': 'RPinky', '+': 'RPinky', 'ö': 'RPinky', 'ä': 'RPinky', '#': 'RPinky', '-': 'RPinky',

  // Space & Shift
  ' ': 'Thumb',
  'ShiftLeft': 'LPinky',
  'ShiftRight': 'RPinky',
};

export const getFingerFor = (key: string, layout: KeyboardLayout = 'QWERTZ'): Finger | undefined => {
  // Handle Shift keys explicitly
  if (key === 'ShiftLeft') return 'LPinky';
  if (key === 'ShiftRight') return 'RPinky';

  const normalized = key.toLowerCase();
  const map = layout === 'QWERTZ' ? fingerMapQWERTZ : fingerMap;
  return map[normalized] || map[key];
};

export const isUpperCase = (char: string): boolean => {
  return char !== char.toLowerCase();
};

export const requiresShift = (char: string): boolean => {
  // Simple check for uppercase or special chars that need shift
  // This is a basic implementation. For full support, we'd need a map of shifted keys.
  // For now, let's assume if it's upper case it needs shift.
  // Special chars like '!', '?' etc are not fully mapped here yet for shift detection without a "shifted map".
  // But for letters it works.
  return isUpperCase(char) && char.toUpperCase() !== char.toLowerCase();
};

export const getShiftFinger = (targetKey: string, layout: KeyboardLayout = 'QWERTZ'): Finger | undefined => {
  const finger = getFingerFor(targetKey, layout);
  if (!finger) return undefined;

  // If target is typed with Left hand, use Right Shift (RPinky)
  if (finger.startsWith('L')) return 'RPinky';
  // If target is typed with Right hand, use Left Shift (LPinky)
  if (finger.startsWith('R')) return 'LPinky';
  
  return undefined; // Thumb (space) doesn't need shift usually
};

export const fingerColors: Record<Finger, string> = {
  LPinky: 'bg-rose-500/70',
  LRing: 'bg-orange-400/70',
  LMiddle: 'bg-amber-400/70',
  LIndex: 'bg-lime-400/70',
  Thumb: 'bg-cyan-400/70',
  RIndex: 'bg-emerald-400/70',
  RMiddle: 'bg-sky-400/70',
  RRing: 'bg-blue-500/70',
  RPinky: 'bg-indigo-500/70',
};
