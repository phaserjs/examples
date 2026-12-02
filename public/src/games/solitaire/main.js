import Boot from './Boot.js';
import Preloader from './Preloader.js';
import MainMenu from './MainMenu.js';
import MainGame from './Game.js';

const config = {
    type: Phaser.AUTO,
    width: 960,
    height: 680,
    backgroundColor: '#134e2a',
    parent: 'phaser-example',
    loader: {
        baseURL: new URL('./', window.location.href).href
    },
    scene: [ Boot, Preloader, MainMenu, MainGame ]
};

const game = new Phaser.Game(config);
