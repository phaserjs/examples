import Boot from './Boot.js';
import Preloader from './Preloader.js';
import MainMenu from './MainMenu.js';
import MainGame from './Game.js';

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 640,
    backgroundColor: '#f8ebd0',
    parent: 'phaser-example',
    loader: {
        baseURL: new URL('./', window.location.href).href
    },
    physics: {
        default: 'matter',
        matter: {
            gravity: { y: 1.35 },
            debug: false
        }
    },
    scene: [ Boot, Preloader, MainMenu, MainGame ]
};

const game = new Phaser.Game(config);
