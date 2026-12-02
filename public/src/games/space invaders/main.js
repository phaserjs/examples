import Boot from './Boot.js';
import Preloader from './Preloader.js';
import MainMenu from './MainMenu.js';
import MainGame from './Game.js';

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    pixelArt: true,
    backgroundColor: '#050510',
    parent: 'phaser-example',
    loader: {
        baseURL: new URL('./', window.location.href).href
    },
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: 0 },
            debug: false
        }
    },
    scene: [ Boot, Preloader, MainMenu, MainGame ]
};

const game = new Phaser.Game(config);
