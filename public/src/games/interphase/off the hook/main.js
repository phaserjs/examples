import Preloader from './Preloader.js';
import MainMenu from './MainMenu.js';
import Game from './Game.js';

//  Off the Hook, from Interphase 1 (2015) by Richard Davey and Ilija Melentijevic, ported to Phaser 4

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#000000',
    parent: 'phaser-example',
    pixelArt: true,
    loader: {
        baseURL: new URL('./', window.location.href).href
    },
    physics: {
        default: 'arcade'
    },
    scene: [ Preloader, MainMenu, Game ]
};

const game = new Phaser.Game(config);
