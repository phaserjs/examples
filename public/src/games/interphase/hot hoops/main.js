import Preloader from './Preloader.js';
import MainMenu from './MainMenu.js';
import Game from './Game.js';

//  Hot Hoops, from Interphase 1 (2015) by Richard Davey and Ilija Melentijevic, ported to Phaser 4.
//  Click the players to shoot. Net 10 balls before the Earth is destroyed!

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#100438',
    parent: 'phaser-example',
    pixelArt: true,
    loader: {
        baseURL: new URL('./', window.location.href).href
    },
    scene: [ Preloader, MainMenu, Game ]
};

const game = new Phaser.Game(config);
