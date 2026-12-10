import Preloader from './Preloader.js';
import MainMenu from './MainMenu.js';
import Game from './Game.js';

//  Interphase 1: 10 Second Clicker. Art by Ilija Melentijevic, code by Richard Davey.
//  The background is a fragment shader, which needs WebGL.

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#000000',
    parent: 'phaser-example',
    pixelArt: true,
    loader: {
        baseURL: new URL('./', window.location.href).href
    },
    scene: [ Preloader, MainMenu, Game ]
};

const game = new Phaser.Game(config);
