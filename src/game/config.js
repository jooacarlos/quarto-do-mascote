import Phaser from 'phaser'
import BedroomScene from './scenes/BedroomScene.js'
import DuckScene from './scenes/DuckScene.js'
import TravelScene from './scenes/TravelScene.js'
import StreetScene from './scenes/StreetScene.js'
import BusScene from './scenes/BusScene.js'
import CeasaFacadeScene from './scenes/CeasaFacadeScene.js'
import CeasaScene from './scenes/CeasaScene.js'
import MuseumFacadeScene from './scenes/MuseumFacadeScene.js'
import MuseumScene from './scenes/MuseumScene.js'
import HistoryBoardScene from './scenes/HistoryBoardScene.js'
import MuseumGalleryScene from './scenes/MuseumGalleryScene.js'
import SchoolScene from './scenes/SchoolScene.js'
import SchoolVoteScene from './scenes/SchoolVoteScene.js'
import StoryStreetScene from './scenes/StoryStreetScene.js'
import StoryBusScene from './scenes/StoryBusScene.js'
import HouseExteriorScene from './scenes/HouseExteriorScene.js'
import HouseInteriorScene from './scenes/HouseInteriorScene.js'
import SquareScene from './scenes/SquareScene.js'
import OcaExteriorScene from './scenes/OcaExteriorScene.js'
import OcaRitualScene from './scenes/OcaRitualScene.js'
import { GAME_HEIGHT, GAME_WIDTH } from './constants.js'

export function createGame(parent) {
  return new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
    backgroundColor: '#140d19',
    banner: false,
    render: {
      antialias: true,
      powerPreference: 'high-performance'
    },
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: GAME_WIDTH,
      height: GAME_HEIGHT
    },
    scene: [
      BedroomScene,
      DuckScene,
      TravelScene,
      StreetScene,
      BusScene,
      CeasaFacadeScene,
      CeasaScene,
      MuseumFacadeScene,
      MuseumScene,
      HistoryBoardScene,
      MuseumGalleryScene,
      SchoolScene,
      SchoolVoteScene,
      StoryStreetScene,
      StoryBusScene,
      HouseExteriorScene,
      HouseInteriorScene,
      SquareScene,
      OcaExteriorScene,
      OcaRitualScene
    ]
  })
}
