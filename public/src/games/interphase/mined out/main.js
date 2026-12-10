import Preloader from './Preloader.js';
import MainMenu from './MainMenu.js';
import Game from './Game.js';

//  Mined Out, from Interphase 1 (2015) by Richard Davey and Ilija Melentijevic,
//  a remake of Ian Andrews' 1983 ZX Spectrum game, ported to Phaser 4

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
    scene: [ Preloader, MainMenu, Game ]
};

const game = new Phaser.Game(config);
