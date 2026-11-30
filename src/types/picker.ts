export type Game2DCategory = 'racing' | 'arcade' | 'survival' | 'adventure';

export type Game2DId =
  | 'duck-race'
  | 'f1-grand-prix'
  | 'sailboat-regatta'
  | 'space-rocket-race'
  | 'hurdle-sprint'
  | 'prize-wheel'
  | 'plinko-drop'
  | 'claw-machine'
  | 'lottery-cage'
  | 'slot-machine'
  | 'musical-chairs'
  | 'hot-potato-bomb'
  | 'meteor-dodge'
  | 'ice-floe-survival'
  | 'sumo-ring'
  | 'treasure-chests'
  | 'archery-bullseye'
  | 'frog-lilypad'
  | 'balloon-pop'
  | 'mystery-pinata';

export interface Game2DMeta {
  id: Game2DId;
  index: number;
  title: string;
  category: Game2DCategory;
  categoryLabel: string;
  suspenseDuration: string;
  shortDesc: string;
  accentColor: string;
}

export interface ClassRoster {
  id: string;
  name: string;
  students: string[];
  calledStudents: string[];
}

export interface PickedRecord {
  id: string;
  studentName: string;
  className: string;
  gameId: Game2DId;
  gameTitle: string;
  timestamp: string;
}

export interface CanvasEngineState {
  statusText: string;
  remainingText: string;
  winner: string | null;
  apparentPick?: string;
  isTwistMoment?: boolean;
}

export interface Game2DEngine {
  init: (
    students: string[],
    winnerIndex: number,
    width: number,
    height: number,
    twistEnabled?: boolean
  ) => void;
  update: (dt: number, elapsed: number, width: number, height: number, soundEnabled: boolean) => CanvasEngineState;
  draw: (ctx: CanvasRenderingContext2D, width: number, height: number, elapsed: number) => void;
}
