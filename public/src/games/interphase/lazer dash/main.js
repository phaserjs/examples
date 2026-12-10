import Preloader from './Preloader.js';
import MainMenu from './MainMenu.js';
import Game from './Game.js';

//  Interphase 1: Lazer Dash. Art by Ilija Melentijevic, code by Richard Davey.

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#000000',
    parent: 'phaser-example',
    roundPixels: true,
    physics: {
        default: 'arcade',
        arcade: {
            debug: false
        }
    },
    loader: {
        baseURL: new URL('./', window.location.href).href
    },
    scene: [ Preloader, MainMenu, Game ]
};

const game = new Phaser.Game(config);
