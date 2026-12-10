import Preloader from './Preloader.js';
import MainMenu from './MainMenu.js';
import MainGame from './Game.js';

//  8 Ball Pool, from Interphase 1 (2015), by Richard Davey and Ilija Melentijevic.
//  Ported from Phaser 2 and P2 Physics to Phaser 4 and Matter Physics.

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#001b07',
    parent: 'phaser-example',
    roundPixels: true,
    loader: {
        baseURL: new URL('./', window.location.href).href
    },
    scene: [ Preloader, MainMenu, MainGame ]
};

const game = new Phaser.Game(config);
