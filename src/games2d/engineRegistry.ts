import { Game2DEngine, Game2DId } from '../types/picker';
import {
  createDuckRaceEngine,
  createF1RaceEngine,
  createHurdleRaceEngine,
  createRocketRaceEngine,
  createSailboatRaceEngine,
} from './RacingGames2D';
import {
  createClawMachineEngine,
  createLotteryCageEngine,
  createPlinkoEngine,
  createPrizeWheelEngine,
  createSlotMachineEngine,
} from './ArcadeGames2D';
import {
  createHotPotatoEngine,
  createIceFloeEngine,
  createMeteorDodgeEngine,
  createMusicalChairsEngine,
  createSumoRingEngine,
} from './SurvivalGames2D';
import {
  createArcheryEngine,
  createBalloonPopEngine,
  createFrogLilypadEngine,
  createMysteryPinataEngine,
  createTreasureChestsEngine,
} from './AdventureGames2D';

export function createEngineById(id: Game2DId): Game2DEngine {
  switch (id) {
    case 'duck-race':
      return createDuckRaceEngine();
    case 'f1-grand-prix':
      return createF1RaceEngine();
    case 'sailboat-regatta':
      return createSailboatRaceEngine();
    case 'space-rocket-race':
      return createRocketRaceEngine();
    case 'hurdle-sprint':
      return createHurdleRaceEngine();
    case 'prize-wheel':
      return createPrizeWheelEngine();
    case 'plinko-drop':
      return createPlinkoEngine();
    case 'claw-machine':
      return createClawMachineEngine();
    case 'lottery-cage':
      return createLotteryCageEngine();
    case 'slot-machine':
      return createSlotMachineEngine();
    case 'musical-chairs':
      return createMusicalChairsEngine();
    case 'hot-potato-bomb':
      return createHotPotatoEngine();
    case 'meteor-dodge':
      return createMeteorDodgeEngine();
    case 'ice-floe-survival':
      return createIceFloeEngine();
    case 'sumo-ring':
      return createSumoRingEngine();
    case 'treasure-chests':
      return createTreasureChestsEngine();
    case 'archery-bullseye':
      return createArcheryEngine();
    case 'frog-lilypad':
      return createFrogLilypadEngine();
    case 'balloon-pop':
      return createBalloonPopEngine();
    case 'mystery-pinata':
      return createMysteryPinataEngine();
  }
}
