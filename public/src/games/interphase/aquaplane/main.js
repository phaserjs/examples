import Preloader from './Preloader.js';
import MainMenu from './MainMenu.js';
import Game from './Game.js';

//  Aquaplane, from Interphase 1 (2015) by Richard Davey and Ilija Melentijevic, ported to Phaser 4.
//  Steer the boat with the cursor keys and keep your water skier away from everything in the sea.

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#1a4fa0',
    parent: 'phaser-example',
    pixelArt: true,
    loader: {
        baseURL: new URL('./', window.location.href).href
    },
    scene: [ Preloader, MainMenu, Game ]
};

const game = new Phaser.Game(config);
